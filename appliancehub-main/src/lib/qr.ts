/**
 * QR code helpers.
 *
 * The link inside the QR is built from the site the dashboard is served on
 * (or NEXT_PUBLIC_APP_URL), so it always points somewhere a phone can open —
 * unlike the backend's APP_BASE_URL, which defaults to localhost.
 */

const QR_PROVIDER = "https://api.qrserver.com/v1/create-qr-code/";

export function publicAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

/** Public chatbot landing page a customer reaches by scanning. */
export function applianceChatUrl(applianceId: string): string {
  return `${publicAppOrigin()}/chat/${applianceId}`;
}

/** PNG of a QR code encoding `data`. 600px keeps it sharp when printed on a box. */
export function qrImageUrl(data: string, size = 600): string {
  const params = new URLSearchParams({ size: `${size}x${size}`, data, margin: "12" });
  return `${QR_PROVIDER}?${params.toString()}`;
}

/** True when the link only works on this computer (localhost / 127.0.0.1). */
export function isLocalOnlyUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}
