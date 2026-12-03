import { captureAttribution, getAttribution } from "@/config/attribution";

// Anonymous page-view tracking for the traffic dashboard at /traffic. No cookies and no personal data:
// a random visitor id lives in localStorage, a session id in sessionStorage, and the backend never
// stores IP addresses.
const VISITOR_KEY = "entacrest_vid";
const SESSION_KEY = "entacrest_sid";
const REFERRER_SENT_KEY = "entacrest_ref_sent";
// VITE_BASE_URL may or may not end with a slash; join it safely.
const ENDPOINT = `${String(import.meta.env.VITE_BASE_URL || "").replace(/\/+$/, "")}/entacrest/analytics/pageview/`;

export const DASHBOARD_PATH = "/traffic";

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const storedId = (storage: Storage, key: string) => {
  let id = storage.getItem(key);
  if (!id) {
    id = newId();
    storage.setItem(key, id);
  }
  return id;
};

const shouldTrack = (path: string) =>
  // Local development and the dashboard itself don't count; neither do visitors who asked not to be tracked.
  !import.meta.env.DEV && path !== DASHBOARD_PATH && navigator.doNotTrack !== "1";

export const trackPageview = (path: string) => {
  if (!shouldTrack(path)) return;
  try {
    // Children's effects run before the App's, so make sure this visit's UTM tags are saved first.
    captureAttribution();
    // document.referrer keeps the external site for every in-app navigation, so send it once per session.
    const sendReferrer = !sessionStorage.getItem(REFERRER_SENT_KEY);
    sessionStorage.setItem(REFERRER_SENT_KEY, "1");

    const body = JSON.stringify({
      path,
      visitor_id: storedId(localStorage, VISITOR_KEY),
      session_id: storedId(sessionStorage, SESSION_KEY),
      referrer: sendReferrer ? document.referrer : "",
      ...getAttribution(),
    });
    // text/plain avoids a CORS preflight; keepalive lets the request finish if the visitor leaves.
    fetch(ENDPOINT, { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  } catch {
    // Storage can be blocked (private mode); tracking is best-effort and never breaks the page.
  }
};
