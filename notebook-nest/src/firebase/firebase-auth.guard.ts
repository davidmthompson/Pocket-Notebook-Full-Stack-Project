import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { Auth, type DecodedIdToken } from 'firebase-admin/auth';
import { FIREBASE_AUTH } from './firebase.module.js';

// The Express request, plus the `user` property this guard adds after verifying the token.
export type AuthedRequest = Request & { user: DecodedIdToken };

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  // @Inject(FIREBASE_AUTH) asks Nest for the Auth instance FirebaseModule created.
  constructor(@Inject(FIREBASE_AUTH) private readonly auth: Auth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();

    // Expected format: "Authorization: Bearer <Firebase ID Token>"
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException('Missing or malformed Authorization header');
    }

    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing or malformed Authorization header');
    }

    try {
      // Checks the token's signature, expiry and that it was issued for this
      // Firebase project. Throws if any check fails.
      request.user = await this.auth.verifyIdToken(token);
    } catch {
      // Throwing (instead of returning false, which gives 403) makes Nest answer 401.
      throw new UnauthorizedException('Invalid or expired token');
    }

    return true;
  }
}
