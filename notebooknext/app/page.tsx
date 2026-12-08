"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { fetchWithAuth } from "@/lib/api";

// The JSON the API's GET /authed endpoint returns.
type AuthedResponse = { uid: string; email?: string };

export default function Home() {
  const router = useRouter();
  // null until Firebase tells us who is logged in.
  const [user, setUser] = useState<User | null>(null);
  // Result of calling the protected /authed endpoint (temporary check for 2.5).
  const [apiResult, setApiResult] = useState<AuthedResponse | null>(null);
  const [apiError, setApiError] = useState("");

  // Calls the protected endpoint with the user's token to prove the API accepts it.
  async function checkApi() {
    try {
      const response = await fetchWithAuth("/authed");
      if (!response.ok) {
        setApiError(`API check failed (${response.status})`);
        return;
      }
      setApiResult(await response.json());
    } catch {
      // fetch() throws (instead of returning a status) when the API is down or CORS blocks it.
      setApiError("API check failed (could not reach the API)");
    }
  }

  // Firebase restores a saved login when the page loads, then calls this.
  // Logged in: show the page. Not logged in (or just logged out): go to /login.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        checkApi();
      } else {
        router.replace("/login");
      }
    });
    return unsubscribe;
  }, [router]);

  // Show nothing while checking, so a logged-out user never sees this page flash.
  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 sm:p-10">
        <div className="flex items-center gap-3">
          <img src="/pocket-notebook-logo.svg" alt="Pocket Notebook Logo" className="h-10 w-10" />
          <span className="font-display text-2xl font-bold text-gray-900">Pocket Notebook</span>
        </div>

        <p className="mt-8 text-gray-600">Logged in as</p>
        <p className="mt-1 text-lg font-semibold text-gray-900">{user.email}</p>

        {/* Temporary: shows what the API's /authed endpoint says about this user */}
        <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm">
          <p className="font-semibold text-gray-700">API check (/authed)</p>
          {apiResult && (
            <p className="mt-1 break-all text-green-700">
              ✓ Verified — uid: {apiResult.uid}, email: {apiResult.email}
            </p>
          )}
          {apiError && <p className="mt-1 text-red-700">{apiError}</p>}
          {!apiResult && !apiError && <p className="mt-1 text-gray-500">Checking…</p>}
        </div>

        {/* signOut triggers onAuthStateChanged above with no user, which redirects to /login */}
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="mt-8 w-full rounded-xl border border-gray-300 py-3 text-lg font-semibold text-gray-900 hover:bg-gray-50"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
