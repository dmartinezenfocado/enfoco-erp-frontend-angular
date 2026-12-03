import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FirebaseService } from '../services/firebase.service';

export const guestGuard: CanActivateFn = async () => {
  const firebase = inject(FirebaseService);
  const router = inject(Router);

  await firebase.auth.authStateReady();

  if (firebase.auth.currentUser) {
    return router.createUrlTree(['/']);
  }

  return true;
};

