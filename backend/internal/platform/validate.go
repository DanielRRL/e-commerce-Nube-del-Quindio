package platform

import (
	"fmt"
	"net/mail"
	"regexp"
	"strings"

	"github.com/google/uuid"
)

var slugPattern = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)

// ValidateString checks length after trimming spaces.
func ValidateString(value string, min, max int) error {
	length := len(strings.TrimSpace(value))
	if length < min || length > max {
		return fmt.Errorf("must have between %d and %d characters", min, max)
	}
	return nil
}

// ValidateEmail checks a basic RFC 5322 address.
func ValidateEmail(value string) error {
	parsed, err := mail.ParseAddress(value)
	if err != nil || parsed.Address != value {
		return fmt.Errorf("must be a valid email")
	}
	return nil
}

// ValidateUUID checks a UUID string.
func ValidateUUID(value string) error {
	if _, err := uuid.Parse(value); err != nil {
		return fmt.Errorf("must be a valid UUID")
	}
	return nil
}

// ValidateSlug checks a lowercase URL-safe slug.
func ValidateSlug(value string) error {
	if !slugPattern.MatchString(value) {
		return fmt.Errorf("must be a lowercase URL-safe slug")
	}
	return nil
}

// ValidateEnum checks that value is one of allowed.
func ValidateEnum(value string, allowed ...string) error {
	for _, candidate := range allowed {
		if value == candidate {
			return nil
		}
	}
	return fmt.Errorf("must be one of: %s", strings.Join(allowed, ", "))
}

// ValidateIntRange checks an inclusive integer range.
func ValidateIntRange(value, min, max int) error {
	if value < min || value > max {
		return fmt.Errorf("must be between %d and %d", min, max)
	}
	return nil
}

// NormalizePhoneCO accepts a Colombian mobile number in common formats and
// returns it as 57XXXXXXXXXX.
func NormalizePhoneCO(value string) (string, error) {
	digits := strings.Builder{}
	for _, r := range value {
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
		}
	}
	normalized := digits.String()
	switch {
	case len(normalized) == 10 && normalized[0] == '3':
		return "57" + normalized, nil
	case len(normalized) == 12 && strings.HasPrefix(normalized, "57"):
		return normalized, nil
	default:
		return "", fmt.Errorf("must be a Colombian mobile number")
	}
}
