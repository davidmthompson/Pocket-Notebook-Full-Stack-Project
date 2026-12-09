"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

// Turns a Firebase error code into a message that is safe to show the user.
// Wrong email and wrong password share one message, so the page never reveals
// whether an account exists for an email.
function getErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "Wrong email or password.";
      case "auth/too-many-requests":
        return "Too many failed attempts. Try again later.";
      case "auth/network-request-failed":
        return "Network error. Check your connection.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/missing-password":
        return "Please enter your password.";
    }
  }
  return "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // true until Firebase has told us whether someone is already logged in.
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Firebase calls this when the page loads and whenever the user logs in or out.
  // If someone is logged in (already, or just now), send them to the main screen.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace("/");
      } else {
        setCheckingAuth(false);
      }
    });
    // Stop listening when the user leaves this page.
    return unsubscribe;
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Stop the browser's default form submit, which would reload the page.
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      // On success there's nothing else to do here: onAuthStateChanged above
      // fires and redirects. The button stays disabled until the page changes.
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  }

  // Show nothing while checking (and while redirecting a logged-in user),
  // so the login form never flashes for someone who is already logged in.
  if (checkingAuth) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <img src="/pocket-notebook-logo.svg" alt="Pocket Notebook Logo" className="h-10 w-10" />
            <span className="font-display text-2xl font-bold text-gray-900">Pocket Notebook</span>
          </div>

          <h1 className="mt-8 font-display text-4xl font-bold text-gray-900">Log in</h1>
          <p className="mt-2 text-lg text-gray-600">Your notes, on every device.</p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col">
            <label htmlFor="email" className="text-sm font-semibold text-gray-700">Email</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            <label htmlFor="password" className="mt-6 text-sm font-semibold text-gray-700">Password</label>
            {/* relative: lets the Show/Hide button be positioned inside the input */}
            <div className="relative mt-2">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={error !== ""}
                aria-describedby={error ? "login-error" : undefined}
                className={`w-full rounded-xl border px-4 py-3 pr-20 text-gray-900 focus:outline-none focus:ring-2 ${
                  error
                    ? "border-red-700 focus:ring-red-200"
                    : "border-gray-300 focus:border-indigo-700 focus:ring-indigo-200"
                }`}
              />
              {/* type="button" so clicking it doesn't submit the form */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-indigo-700 hover:text-indigo-800"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {/* role="alert" makes screen readers announce the message when it appears */}
            {error && (
              <p id="login-error" role="alert" className="mt-3 text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-8 rounded-xl bg-indigo-700 py-3 text-lg font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>
          <p className="mt-6 text-center text-gray-600">
            No account yet? <Link href="/register" className="text-indigo-700 underline hover:text-indigo-800">Create one</Link>
          </p>
        </div>
    </div>
  );
}
