"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import { createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

// Firebase's own minimum password length.
const MIN_PASSWORD_LENGTH = 6;

// Which input an error is about, so only that field gets the red border.
// Network, too-many-requests and unknown errors aren't about a field, so they mark none.
type ErrorField = "email" | "password" | null;

// Turns a Firebase error into a message that is safe to show the user, plus the
// field it belongs to. Each code is listed once, so message and field can't drift apart.
function getError(error: unknown): { message: string; field: ErrorField } {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return { message: "An account with this email already exists.", field: "email" };
      case "auth/invalid-email":
        return { message: "Please enter a valid email address.", field: "email" };
      case "auth/weak-password":
        return { message: "Password must be at least 6 characters.", field: "password" };
      case "auth/too-many-requests":
        return { message: "Too many attempts. Try again later.", field: null };
      case "auth/network-request-failed":
        return { message: "Network error. Check your connection.", field: null };
    }
  }
  return { message: "Something went wrong. Please try again.", field: null };
}

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<ErrorField>(null);
  // true while the sign-up request is running, so the button can't be clicked twice.
  const [loading, setLoading] = useState(false);
  // true until Firebase has told us whether someone is already logged in.
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Same as /login: a logged-in user (already, or just registered) goes to the main screen.
  // createUserWithEmailAndPassword logs the new user in, so this also handles the
  // redirect after a successful sign-up.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace("/");
      } else {
        setCheckingAuth(false);
      }
    });
    return unsubscribe;
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setErrorField(null);

    // Checked here before calling Firebase, so typos don't cost a network request.
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setErrorField("password");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError("Password must be at least 6 characters.");
      setErrorField("password");
      return;
    }

    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      // On success, onAuthStateChanged above redirects to "/".
      // loading stays true so the button stays disabled until the page changes.
    } catch (err) {
      const { message, field } = getError(err);
      setError(message);
      setErrorField(field);
      setLoading(false);
    }
  }

  if (checkingAuth) {
    return null;
  }

  const inputClass =
    "mt-2 rounded-xl border px-4 py-3 text-gray-900 focus:outline-none focus:ring-2";
  const normalBorder = "border-gray-300 focus:border-indigo-700 focus:ring-indigo-200";
  const errorBorder = "border-red-700 focus:ring-red-200";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <img src="/pocket-notebook-logo.svg" alt="Pocket Notebook Logo" className="h-10 w-10" />
            <span className="font-display text-2xl font-bold text-gray-900">Pocket Notebook</span>
          </div>

          <h1 className="mt-8 font-display text-4xl font-bold text-gray-900">Create account</h1>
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
              aria-invalid={errorField === "email"}
              aria-describedby={errorField === "email" ? "register-error" : undefined}
              className={`${inputClass} ${errorField === "email" ? errorBorder : normalBorder}`}
            />

            <label htmlFor="password" className="mt-6 text-sm font-semibold text-gray-700">Password</label>
            <input
              id="password"
              type="password"
              placeholder="At least 6 characters"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={errorField === "password"}
              aria-describedby={errorField === "password" ? "register-error" : undefined}
              className={`${inputClass} ${errorField === "password" ? errorBorder : normalBorder}`}
            />

            <label htmlFor="confirm-password" className="mt-6 text-sm font-semibold text-gray-700">
              Confirm password
            </label>
            <input
              id="confirm-password"
              type="password"
              placeholder="Enter your password again"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={errorField === "password"}
              aria-describedby={errorField === "password" ? "register-error" : undefined}
              className={`${inputClass} ${errorField === "password" ? errorBorder : normalBorder}`}
            />

            {/* role="alert" makes screen readers announce the message when it appears */}
            {error && (
              <p id="register-error" role="alert" className="mt-3 text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-8 rounded-xl bg-indigo-700 py-3 text-lg font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>
          <p className="mt-6 text-center text-gray-600">
            Already have an account?{" "}
            <Link href="/login" className="text-indigo-700 underline hover:text-indigo-800">Log in</Link>
          </p>
        </div>
    </div>
  );
}
