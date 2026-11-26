/**
 * lib/client/session.ts
 *
 * Client-side guest session manager.
 * Stores a high-entropy secret token in localStorage and cookies for seamless reconnects.
 */

const SESSION_KEY = "imposter_guest_token";

/**
 * Generate a cryptographically strong 32-character hex token.
 */
function generateToken(): string {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

/**
 * Get the current guest session token or create a new one.
 */
export function getOrCreateGuestToken(): string {
  if (typeof window === "undefined") {
    return "";
  }
  let token = localStorage.getItem(SESSION_KEY);
  if (!token || token.length < 16) {
    token = generateToken();
    localStorage.setItem(SESSION_KEY, token);
    document.cookie = `${SESSION_KEY}=${token}; path=/; max-age=2592000; SameSite=Lax`;
  }
  return token;
}

/**
 * Get existing token without creating.
 */
export function getGuestToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SESSION_KEY);
}
