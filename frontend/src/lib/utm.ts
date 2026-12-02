const UTM_KEY = "nq-utm";

export type StoredUtm = {
  source?: string;
  medium?: string;
  campaign?: string;
};

export function captureUtmFromLocation(): StoredUtm | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const captured: StoredUtm = {
    source: params.get("utm_source") || undefined,
    medium: params.get("utm_medium") || undefined,
    campaign: params.get("utm_campaign") || undefined,
  };

  if (!captured.source && !captured.medium && !captured.campaign) {
    return null;
  }

  try {
    window.sessionStorage.setItem(UTM_KEY, JSON.stringify(captured));
  } catch {
    // Ignore storage failures; attribution is optional.
  }
  return captured;
}

export function readStoredUtm(): StoredUtm {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.sessionStorage.getItem(UTM_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredUtm;
    return {
      source: parsed.source,
      medium: parsed.medium,
      campaign: parsed.campaign,
    };
  } catch {
    return {};
  }
}
