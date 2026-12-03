package platform

import (
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

// RateLimitRule describes one route-specific in-memory limit.
type RateLimitRule struct {
	Key    string
	Method string
	Path   string
	Prefix bool
	Max    int
	Window time.Duration
}

type rateEntry struct {
	attempts  []time.Time
	lastSeen  time.Time
	expiresAt time.Time
}

// RateLimiter is a small in-memory sliding-window limiter. It is safe for
// concurrent use and periodically removes stale keys.
type RateLimiter struct {
	mu          sync.Mutex
	entries     map[string]*rateEntry
	maxKeys     int
	lastCleanup time.Time
	now         func() time.Time
	cleanupEach time.Duration
}

func NewRateLimiter(maxKeys int) *RateLimiter {
	if maxKeys <= 0 {
		maxKeys = 10000
	}
	return &RateLimiter{
		entries:     make(map[string]*rateEntry),
		maxKeys:     maxKeys,
		now:         time.Now,
		cleanupEach: time.Minute,
	}
}

// Allow reports whether the key may perform another request within the
// window, and how long the caller should wait before retrying.
func (l *RateLimiter) Allow(key string, max int, window time.Duration) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.now()
	l.cleanupLocked(now)

	entry, ok := l.entries[key]
	if !ok {
		if len(l.entries) >= l.maxKeys {
			l.evictOldestLocked()
		}
		entry = &rateEntry{}
		l.entries[key] = entry
	}

	cutoff := now.Add(-window)
	kept := entry.attempts[:0]
	for _, attempt := range entry.attempts {
		if attempt.After(cutoff) {
			kept = append(kept, attempt)
		}
	}
	entry.attempts = kept
	entry.lastSeen = now
	entry.expiresAt = now.Add(window)

	if len(entry.attempts) >= max {
		retry := window - now.Sub(entry.attempts[0])
		if retry < time.Second {
			retry = time.Second
		}
		return false, retry
	}
	entry.attempts = append(entry.attempts, now)
	return true, 0
}

// Reset removes the attempts for a key, for example after a successful login.
func (l *RateLimiter) Reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.entries, key)
}

func (l *RateLimiter) cleanupLocked(now time.Time) {
	if !l.lastCleanup.IsZero() && now.Sub(l.lastCleanup) < l.cleanupEach {
		return
	}
	l.lastCleanup = now
	for key, entry := range l.entries {
		if !entry.expiresAt.IsZero() && now.After(entry.expiresAt) {
			delete(l.entries, key)
		}
	}
}

func (l *RateLimiter) evictOldestLocked() {
	var oldestKey string
	var oldest time.Time
	for key, entry := range l.entries {
		if oldestKey == "" || entry.lastSeen.Before(oldest) {
			oldestKey = key
			oldest = entry.lastSeen
		}
	}
	if oldestKey != "" {
		delete(l.entries, oldestKey)
	}
}

// ClientIP returns the client address, honoring X-Forwarded-For only when the
// application is configured behind a trusted reverse proxy.
func ClientIP(r *http.Request, trustProxy bool) string {
	if trustProxy {
		if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
			parts := strings.Split(forwarded, ",")
			for index := len(parts) - 1; index >= 0; index-- {
				candidate := strings.TrimSpace(parts[index])
				if net.ParseIP(candidate) != nil {
					return candidate
				}
			}
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// RateLimitMiddleware applies the first matching rule to each request.
func RateLimitMiddleware(limiter *RateLimiter, trustProxy bool, rules []RateLimitRule) Middleware {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			for _, rule := range rules {
				if rule.Method != "" && rule.Method != r.Method {
					continue
				}
				matches := rule.Path == r.URL.Path
				if rule.Prefix {
					matches = strings.HasPrefix(r.URL.Path, rule.Path)
				}
				if !matches {
					continue
				}

				key := rule.Key + "|" + ClientIP(r, trustProxy)
				ok, retry := limiter.Allow(key, rule.Max, rule.Window)
				if !ok {
					w.Header().Set("Retry-After", strconv.Itoa(int(retry.Seconds())+1))
					WriteError(w, r, http.StatusTooManyRequests, "RATE_LIMITED", "Demasiadas solicitudes. Intenta más tarde.", nil, nil)
					return
				}
				break
			}
			next.ServeHTTP(w, r)
		})
	}
}
