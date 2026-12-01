package platform

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
)

type contextKey string

const requestIDContextKey contextKey = "request_id"

type APIError struct {
	Code      string            `json:"code"`
	Message   string            `json:"message"`
	Fields    map[string]string `json:"fields,omitempty"`
	Details   any               `json:"details,omitempty"`
	RequestID string            `json:"request_id,omitempty"`
}

type errorEnvelope struct {
	Error APIError `json:"error"`
}

// RequestID returns the request ID stored in the context.
func RequestID(ctx context.Context) string {
	value, _ := ctx.Value(requestIDContextKey).(string)
	return value
}

// WriteJSON writes a JSON response.
func WriteJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

// WriteError writes the standard API error envelope.
func WriteError(w http.ResponseWriter, r *http.Request, status int, code, message string, fields map[string]string, details any) {
	WriteJSON(w, status, errorEnvelope{
		Error: APIError{
			Code:      code,
			Message:   message,
			Fields:    fields,
			Details:   details,
			RequestID: RequestID(r.Context()),
		},
	})
}

// DecodeJSON reads a single JSON object from the request body.
func DecodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		return err
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return errors.New("request body must contain a single JSON object")
	}
	return nil
}

// NotFoundHandler returns a JSON 404 response.
func NotFoundHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Recurso no encontrado.", nil, nil)
	}
}
