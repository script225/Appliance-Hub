/**
 * Browser push helpers. Push needs: a supported browser, HTTPS (or localhost),
 * the server's VAPID public key, and the user's permission. On iPhone/iPad it
 * only works after "Add to Home Screen" (iOS 16.4+).
 */
import { api } from "@/lib/api-client";

export type PushSupport = "supported" | "unsupported" | "ios_needs_install" | "denied";

export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported";
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone;
  if (ios && !standalone) return "ios_needs_install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "supported";
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Ask permission and return a PushSubscription JSON, or null with a reason. */
export async function subscribeToPush(): Promise<{ subscription: Record<string, any> | null; reason?: string }> {
  const support = pushSupport();
  if (support === "ios_needs_install") return { subscription: null, reason: "On iPhone, tap Share → Add to Home Screen, then open Scana from there to allow notifications." };
  if (support === "denied") return { subscription: null, reason: "Notifications are blocked for this site. Allow them in your browser settings." };
  if (support !== "supported") return { subscription: null, reason: "This browser doesn't support notifications." };

  const keyRes: any = await api.engagement.pushKey().catch(() => null);
  const publicKey = keyRes?.public_key ?? keyRes?.data?.public_key;
  if (!publicKey) return { subscription: null, reason: "Notifications aren't set up on the server yet." };

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { subscription: null, reason: "Notifications weren't allowed." };

  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
  return { subscription: sub.toJSON() as Record<string, any> };
}
