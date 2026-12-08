"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function Home() {
  const router = useRouter();
  // null until Firebase tells us who is logged in.
  const [user, setUser] = useState<User | null>(null);

  // Firebase restores a saved login when the page loads, then calls this.
  // Logged in: show the page. Not logged in (or just logged out): go to /login.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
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
