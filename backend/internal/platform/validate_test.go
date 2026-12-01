package platform

import "testing"

func TestValidateString(t *testing.T) {
	if err := ValidateString("  hola  ", 3, 10); err != nil {
		t.Fatalf("ValidateString() error = %v", err)
	}
	if err := ValidateString("  a  ", 3, 10); err == nil {
		t.Fatal("ValidateString() error = nil, want error")
	}
}

func TestValidateEmail(t *testing.T) {
	if err := ValidateEmail("admin@nubequindio.com"); err != nil {
		t.Fatalf("ValidateEmail() error = %v", err)
	}
	if err := ValidateEmail("admin"); err == nil {
		t.Fatal("ValidateEmail() error = nil, want error")
	}
}

func TestValidateSlug(t *testing.T) {
	for _, slug := range []string{"colchones", "bases-cama", "combo-doble-140"} {
		if err := ValidateSlug(slug); err != nil {
			t.Fatalf("ValidateSlug(%q) error = %v", slug, err)
		}
	}
	for _, slug := range []string{"Colchones", "bases_cama", "-colchones", "colchones-"} {
		if err := ValidateSlug(slug); err == nil {
			t.Fatalf("ValidateSlug(%q) error = nil, want error", slug)
		}
	}
}

func TestValidateUUID(t *testing.T) {
	if err := ValidateUUID("550e8400-e29b-41d4-a716-446655440000"); err != nil {
		t.Fatalf("ValidateUUID() error = %v", err)
	}
	if err := ValidateUUID("not-a-uuid"); err == nil {
		t.Fatal("ValidateUUID() error = nil, want error")
	}
}

func TestValidateEnum(t *testing.T) {
	if err := ValidateEnum("delivery", "delivery", "pickup"); err != nil {
		t.Fatalf("ValidateEnum() error = %v", err)
	}
	if err := ValidateEnum("other", "delivery", "pickup"); err == nil {
		t.Fatal("ValidateEnum() error = nil, want error")
	}
}

func TestNormalizePhoneCO(t *testing.T) {
	tests := map[string]string{
		"300 123 4567":     "573001234567",
		"+57 300 123 4567": "573001234567",
		"573001234567":     "573001234567",
	}
	for input, want := range tests {
		got, err := NormalizePhoneCO(input)
		if err != nil {
			t.Fatalf("NormalizePhoneCO(%q) error = %v", input, err)
		}
		if got != want {
			t.Fatalf("NormalizePhoneCO(%q) = %q, want %q", input, got, want)
		}
	}
	if _, err := NormalizePhoneCO("123"); err == nil {
		t.Fatal("NormalizePhoneCO() error = nil, want error")
	}
}
