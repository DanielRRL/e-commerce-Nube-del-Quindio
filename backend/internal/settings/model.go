package settings

import "errors"

var ErrNotFound = errors.New("settings: not found")

type Store struct {
	BusinessName          string `json:"business_name"`
	WhatsAppNumber        string `json:"whatsapp_number"`
	Phone                 string `json:"phone,omitempty"`
	Email                 string `json:"email,omitempty"`
	Address               string `json:"address,omitempty"`
	City                  string `json:"city"`
	Department            string `json:"department"`
	OpeningHours          string `json:"opening_hours,omitempty"`
	InstagramURL          string `json:"instagram_url,omitempty"`
	FacebookURL           string `json:"facebook_url,omitempty"`
	TikTokURL             string `json:"tiktok_url,omitempty"`
	MapsURL               string `json:"maps_url,omitempty"`
	Announcement          string `json:"announcement,omitempty"`
	HeroTitle             string `json:"hero_title,omitempty"`
	HeroSubtitle          string `json:"hero_subtitle,omitempty"`
	HeroCTALabel          string `json:"hero_cta_label,omitempty"`
	HeroCTAURL            string `json:"hero_cta_url,omitempty"`
	AcceptOrders          bool   `json:"accept_orders"`
	ClosedMessage         string `json:"closed_message,omitempty"`
	CashOnDeliveryEnabled bool   `json:"cash_on_delivery_enabled"`
	TransferEnabled       bool   `json:"transfer_enabled"`
}
