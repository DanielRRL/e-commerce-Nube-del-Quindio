package platform

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"golang.org/x/sync/singleflight"
)

const (
	defaultDriveThumbnailURL = "https://drive.google.com/thumbnail"
	maxMediaBytes            = 10 << 20
	maxMediaCacheBytes       = 2 << 30
	mediaCacheTTL            = 30 * 24 * time.Hour
	mediaPruneEvery          = time.Hour
)

var (
	driveFileIDPattern = regexp.MustCompile(`^[A-Za-z0-9_-]+$`)
	allowedMediaWidths = map[int]bool{600: true, 1200: true, 1600: true, 2000: true}
)

type MediaService struct {
	cacheDir      string
	driveBaseURL  string
	client        *http.Client
	group         singleflight.Group
	maxCacheBytes int64
	cacheTTL      time.Duration
	pruneMu       sync.Mutex
	lastPrune     time.Time
}

func NewMediaService(cacheDir string) *MediaService {
	return NewMediaServiceWithLimits(cacheDir, maxMediaCacheBytes, mediaCacheTTL)
}

func NewMediaServiceWithLimits(cacheDir string, maxCacheBytes int64, cacheTTL time.Duration) *MediaService {
	service := NewMediaServiceWithClient(cacheDir, defaultDriveThumbnailURL, &http.Client{
		Timeout: 10 * time.Second,
		CheckRedirect: func(request *http.Request, via []*http.Request) error {
			if len(via) >= 3 {
				return errors.New("too many redirects")
			}
			if request.URL.Scheme != "https" || !allowedMediaHost(request.URL.Hostname()) {
				return errors.New("media redirect host is not allowed")
			}
			return nil
		},
	})
	if maxCacheBytes > 0 {
		service.maxCacheBytes = maxCacheBytes
	}
	if cacheTTL > 0 {
		service.cacheTTL = cacheTTL
	}
	return service
}

func NewMediaServiceWithClient(cacheDir, driveBaseURL string, client *http.Client) *MediaService {
	return &MediaService{
		cacheDir:      cacheDir,
		driveBaseURL:  driveBaseURL,
		client:        client,
		maxCacheBytes: maxMediaCacheBytes,
		cacheTTL:      mediaCacheTTL,
	}
}

// NormalizeDriveURL extracts a Google Drive file ID from the common sharing
// URL formats.
func NormalizeDriveURL(raw string) (string, error) {
	parsed, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return "", fmt.Errorf("invalid drive url: %w", err)
	}
	host := strings.ToLower(parsed.Hostname())
	if host != "drive.google.com" && host != "docs.google.com" {
		return "", errors.New("only drive.google.com or docs.google.com URLs are allowed")
	}

	fileID := ""
	if strings.HasPrefix(parsed.Path, "/file/d/") {
		fileID = strings.Split(strings.TrimPrefix(parsed.Path, "/file/d/"), "/")[0]
	}
	if fileID == "" {
		fileID = parsed.Query().Get("id")
	}
	if !driveFileIDPattern.MatchString(fileID) {
		return "", errors.New("invalid Google Drive file id")
	}
	return fileID, nil
}

// MediaHandler serves cached Google Drive thumbnails.
func MediaHandler(service *MediaService, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		fileID := r.PathValue("file_id")
		if !driveFileIDPattern.MatchString(fileID) {
			WriteError(w, r, http.StatusBadRequest, "INVALID_MEDIA_ID", "ID de imagen inválido.", nil, nil)
			return
		}
		width, err := mediaWidth(r.URL.Query().Get("w"))
		if err != nil {
			WriteError(w, r, http.StatusBadRequest, "INVALID_MEDIA_WIDTH", "Tamaño de imagen inválido.", nil, nil)
			return
		}

		path, contentType, err := service.ensureCached(r.Context(), fileID, width)
		if err != nil {
			if logger != nil {
				logger.Error("media fetch failed", "request_id", RequestID(r.Context()), "file_id", fileID, "width", width, "error", err)
			}
			WriteError(w, r, http.StatusBadGateway, "MEDIA_UNAVAILABLE", "No se pudo obtener la imagen.", nil, nil)
			return
		}
		file, err := os.Open(path)
		if err != nil {
			WriteError(w, r, http.StatusInternalServerError, "MEDIA_READ_ERROR", "No se pudo leer la imagen.", nil, nil)
			return
		}
		defer file.Close()
		info, err := file.Stat()
		if err != nil {
			WriteError(w, r, http.StatusInternalServerError, "MEDIA_READ_ERROR", "No se pudo leer la imagen.", nil, nil)
			return
		}

		w.Header().Set("Content-Type", contentType)
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		http.ServeContent(w, r, fileID, info.ModTime(), file)
	}
}

// ValidateDriveURL normalizes the URL, fetches it and caches a 1600px copy.
func (s *MediaService) ValidateDriveURL(ctx context.Context, raw string) (string, string, string, error) {
	fileID, err := NormalizeDriveURL(raw)
	if err != nil {
		return "", "", "", err
	}
	_, contentType, err := s.ensureCached(ctx, fileID, 1600)
	if err != nil {
		return "", "", "", err
	}
	return fileID, "/media/drive/" + fileID + "?w=600", contentType, nil
}

// RefreshDrive removes all cached widths for a file.
func (s *MediaService) RefreshDrive(fileID string) error {
	if !driveFileIDPattern.MatchString(fileID) {
		return errors.New("invalid Google Drive file id")
	}
	dir := filepath.Join(s.cacheDir, "drive")
	for _, width := range []int{600, 1200, 1600, 2000} {
		for _, ext := range []string{".jpg", ".png", ".webp", ".gif"} {
			path := filepath.Join(dir, fmt.Sprintf("%s-%d%s", fileID, width, ext))
			if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
				return fmt.Errorf("remove media cache file: %w", err)
			}
		}
	}
	return nil
}

type mediaResult struct {
	path        string
	contentType string
}

func (s *MediaService) ensureCached(ctx context.Context, fileID string, width int) (string, string, error) {
	dir := filepath.Join(s.cacheDir, "drive")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", "", fmt.Errorf("create media cache dir: %w", err)
	}
	s.pruneIfDue(dir)
	if path, contentType, ok := findCached(dir, fileID, width); ok {
		touchFile(path)
		return path, contentType, nil
	}

	key := fileID + ":" + strconv.Itoa(width)
	value, err, _ := s.group.Do(key, func() (any, error) {
		if path, contentType, ok := findCached(dir, fileID, width); ok {
			touchFile(path)
			return mediaResult{path: path, contentType: contentType}, nil
		}
		path, contentType, err := s.fetchAndCache(ctx, dir, fileID, width)
		if err != nil {
			return nil, err
		}
		return mediaResult{path: path, contentType: contentType}, nil
	})
	if err != nil {
		return "", "", err
	}
	result, ok := value.(mediaResult)
	if !ok {
		return "", "", errors.New("invalid media cache result")
	}
	return result.path, result.contentType, nil
}

func allowedMediaHost(host string) bool {
	host = strings.ToLower(strings.TrimSuffix(host, "."))
	return host == "drive.google.com" ||
		host == "docs.google.com" ||
		strings.HasSuffix(host, ".googleusercontent.com")
}

func touchFile(path string) {
	now := time.Now()
	_ = os.Chtimes(path, now, now)
}

func (s *MediaService) pruneIfDue(dir string) {
	s.pruneMu.Lock()
	defer s.pruneMu.Unlock()
	now := time.Now()
	if !s.lastPrune.IsZero() && now.Sub(s.lastPrune) < mediaPruneEvery {
		return
	}
	s.lastPrune = now

	type cachedFile struct {
		path string
		mod  time.Time
		size int64
	}
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	files := make([]cachedFile, 0, len(entries))
	var total int64
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		info, err := entry.Info()
		if err != nil || !info.Mode().IsRegular() {
			continue
		}
		path := filepath.Join(dir, entry.Name())
		if strings.HasSuffix(entry.Name(), ".tmp") && now.Sub(info.ModTime()) > time.Hour {
			_ = os.Remove(path)
			continue
		}
		total += info.Size()
		files = append(files, cachedFile{path: path, mod: info.ModTime(), size: info.Size()})
	}
	sort.Slice(files, func(i, j int) bool { return files[i].mod.Before(files[j].mod) })
	for _, file := range files {
		if now.Sub(file.mod) > s.cacheTTL || total > s.maxCacheBytes {
			if err := os.Remove(file.path); err == nil {
				total -= file.size
			}
		}
	}
}

func (s *MediaService) fetchAndCache(ctx context.Context, dir, fileID string, width int) (string, string, error) {
	endpoint := fmt.Sprintf("%s?id=%s&sz=w%d", s.driveBaseURL, url.QueryEscape(fileID), width)
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return "", "", fmt.Errorf("create drive request: %w", err)
	}
	request.Header.Set("User-Agent", "Mozilla/5.0 (compatible; NubeQuindio/1.0)")
	response, err := s.client.Do(request)
	if err != nil {
		return "", "", fmt.Errorf("fetch drive image: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return "", "", fmt.Errorf("drive image status %d", response.StatusCode)
	}

	body, err := io.ReadAll(io.LimitReader(response.Body, maxMediaBytes+1))
	if err != nil {
		return "", "", fmt.Errorf("read drive image: %w", err)
	}
	if len(body) > maxMediaBytes {
		return "", "", errors.New("drive image exceeds size limit")
	}
	contentType := http.DetectContentType(body)
	if !strings.HasPrefix(contentType, "image/") {
		return "", "", fmt.Errorf("drive response is not an image: %s", contentType)
	}
	ext := mediaExtension(contentType)
	path := filepath.Join(dir, fmt.Sprintf("%s-%d%s", fileID, width, ext))

	tmp, err := os.CreateTemp(dir, fileID+"-*.tmp")
	if err != nil {
		return "", "", fmt.Errorf("create media temp file: %w", err)
	}
	tmpName := tmp.Name()
	defer os.Remove(tmpName)
	if _, err := tmp.Write(body); err != nil {
		tmp.Close()
		return "", "", fmt.Errorf("write media temp file: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return "", "", fmt.Errorf("close media temp file: %w", err)
	}
	if err := os.Rename(tmpName, path); err != nil {
		return "", "", fmt.Errorf("rename media cache file: %w", err)
	}
	return path, contentType, nil
}

func findCached(dir, fileID string, width int) (string, string, bool) {
	for _, ext := range []string{".jpg", ".png", ".webp", ".gif"} {
		path := filepath.Join(dir, fmt.Sprintf("%s-%d%s", fileID, width, ext))
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			return path, contentTypeForExtension(ext), true
		}
	}
	return "", "", false
}

func mediaWidth(raw string) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return 1600, nil
	}
	width, err := strconv.Atoi(raw)
	if err != nil || !allowedMediaWidths[width] {
		return 0, errors.New("width must be 600, 1200, 1600 or 2000")
	}
	return width, nil
}

func mediaExtension(contentType string) string {
	switch contentType {
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	default:
		return ".jpg"
	}
}

func contentTypeForExtension(ext string) string {
	switch ext {
	case ".png":
		return "image/png"
	case ".webp":
		return "image/webp"
	case ".gif":
		return "image/gif"
	default:
		return "image/jpeg"
	}
}
