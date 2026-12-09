import { Global, Module } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Injection token for the Firebase Admin Auth instance.
// Exported so the guard can use @Inject(FIREBASE_AUTH) without retyping the string.
export const FIREBASE_AUTH = 'FIREBASE_AUTH';

// @Global() makes FIREBASE_AUTH injectable everywhere once this module is
// imported in AppModule, without importing FirebaseModule in every other module.
@Global()
@Module({
  providers: [
    {
      provide: FIREBASE_AUTH,
      // useFactory runs once when the app starts; whatever it returns is what
      // gets injected wherever FIREBASE_AUTH is requested.
      useFactory: () => {
        // The key is read at runtime (not imported) so `npm run build` works in
        // CI, where serviceAccountKey.json doesn't exist because it is gitignored.
        // process.cwd() is notebook-nest/, because the npm scripts run from there.
        const keyPath = join(process.cwd(), 'serviceAccountKey.json');
        let fileContents: string;
        try {
          fileContents = readFileSync(keyPath, 'utf8');
        } catch {
          // Fail fast at startup with a clear message instead of a raw ENOENT error.
          throw new Error('serviceAccountKey.json not found in notebook-nest/');
        }
        const serviceAccount = JSON.parse(fileContents) as ServiceAccount;

        // Only initialize once: initializeApp() throws if the default app already exists.
        const app =
          getApps().length === 0
            ? initializeApp({ credential: cert(serviceAccount) })
            : getApp();

        return getAuth(app);
      },
    },
  ],
  exports: [FIREBASE_AUTH],
})
export class FirebaseModule {}
