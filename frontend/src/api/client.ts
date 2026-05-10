import type { BackendPredictRequest, BackendPredictResponse } from "./types";

function getBase(): string {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (raw != null && String(raw).trim() !== "") {
    return String(raw).replace(/\/$/, "");
  }
  // Dev: same-origin requests go through Vite proxy to the Go server (see vite.config.ts).
  if (import.meta.env.DEV) return "";
  return "";
}

/** True when the UI should show “live API” mode (dev proxy, explicit base URL, or prod same-origin /api). */
export function isApiConfigured(): boolean {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (raw != null && String(raw).trim() !== "") return true;
  if (import.meta.env.DEV) return true;
  // Production build uses relative `/api/predict` when no env is set (e.g. nginx proxies /api)
  return import.meta.env.PROD;
}

/**
 * POST JSON to `/api/predict` (same-origin + Vite proxy) or `{VITE_API_BASE_URL}/api/predict`.
 */
export async function fetchPrediction(
  body: BackendPredictRequest
): Promise<BackendPredictResponse | null> {
  const base = getBase().trim();
  // Empty base = relative URL (dev server / preview proxy, or production same-origin reverse proxy)
  const url = base ? `${base}/api/predict` : "/api/predict";

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as BackendPredictResponse;
    if (!data || typeof data !== "object") return null;
    if (typeof data.smiles !== "string" || !data.endpoints || typeof data.endpoints !== "object") {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}
