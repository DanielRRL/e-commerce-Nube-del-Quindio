package catalog

import "testing"

func TestImageURLsForDrive(t *testing.T) {
	urls := ImageURLsFor("drive", "https://drive.google.com/file/d/abc123/view", "abc123")
	if urls.URL != "/media/drive/abc123" {
		t.Fatalf("URL = %q", urls.URL)
	}
	if urls.URL600 != "/media/drive/abc123?w=600" {
		t.Fatalf("URL600 = %q", urls.URL600)
	}
	if urls.URL1200 != "/media/drive/abc123?w=1200" {
		t.Fatalf("URL1200 = %q", urls.URL1200)
	}
	if urls.URL1600 != "/media/drive/abc123?w=1600" {
		t.Fatalf("URL1600 = %q", urls.URL1600)
	}
}

func TestImageURLsForExternal(t *testing.T) {
	urls := ImageURLsFor("external", "https://cdn.example.com/image.jpg", "")
	if urls.URL != "https://cdn.example.com/image.jpg" {
		t.Fatalf("URL = %q", urls.URL)
	}
	if urls.URL600 != urls.URL || urls.URL1200 != urls.URL || urls.URL1600 != urls.URL {
		t.Fatalf("external URLs should be identical: %+v", urls)
	}
}
