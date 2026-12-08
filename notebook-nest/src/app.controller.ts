import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AppService } from './app.service.js';
import {
  FirebaseAuthGuard,
  type AuthedRequest,
} from './firebase/firebase-auth.guard.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // Temporary protected endpoint to check that authentication works.
  // The guard runs first; this method only runs if the token was valid.
  @Get('authed')
  @UseGuards(FirebaseAuthGuard)
  getAuthed(@Req() req: AuthedRequest) {
    return { uid: req.user.uid, email: req.user.email };
  }
}
