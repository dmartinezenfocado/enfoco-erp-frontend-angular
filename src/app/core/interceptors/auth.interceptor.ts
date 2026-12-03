import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { signOut } from 'firebase/auth';
import { FirebaseService } from '../services/firebase.service';
import { environment } from '../../../environments/environment';

function isApiRequest(url: string): boolean {
  if (url.startsWith(environment.apiUrl)) {
    return true;
  }
  return url.startsWith('/api/') || url === '/api';
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Never leak Firebase ID tokens to third-party origins
  if (!isApiRequest(req.url)) {
    return next(req);
  }

  const firebase = inject(FirebaseService);
  const router = inject(Router);

  return from(firebase.auth.authStateReady()).pipe(
    switchMap(() => {
      const currentUser = firebase.auth.currentUser;
      const request$ = currentUser
        ? from(currentUser.getIdToken()).pipe(
            switchMap((token) =>
              next(
                req.clone({
                  setHeaders: {
                    Authorization: `Bearer ${token}`,
                  },
                }),
              ),
            ),
          )
        : next(req);

      return request$.pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            if (firebase.auth.currentUser) {
              void signOut(firebase.auth);
            }
            void router.navigate(['/login']);
          }
          return throwError(() => error);
        }),
      );
    }),
  );
};
