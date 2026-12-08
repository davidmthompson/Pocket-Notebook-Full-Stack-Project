import { auth } from "@/lib/firebase";

// Where the NestJS API runs, e.g. http://localhost:3001 (set in .env.local).
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// fetch() for protected API endpoints: adds the logged-in user's Firebase ID
// token as "Authorization: Bearer <token>", which FirebaseAuthGuard checks.
export async function fetchWithAuth(path: string, init: RequestInit = {}): Promise<Response> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Not logged in");
  }

  // Returns the current token, and gets a fresh one from Firebase automatically
  // if it has expired or is about to (tokens last 1 hour).
  const token = await user.getIdToken();

  // Keep any headers the caller passed in, and add Authorization.
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API_URL}${path}`, { ...init, headers });
}
