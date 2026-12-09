import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Values come from .env.local (not committed). See .env.example for the names.
// Each one must be written out in full as process.env.NEXT_PUBLIC_..., because
// Next.js replaces these exact expressions with the real values at build time.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Only initialize once: in development, hot reload runs this file again, and
// initializeApp() throws if the default app already exists.
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// The shared Auth instance the login page and API helper will use.
export const auth = getAuth(app);
