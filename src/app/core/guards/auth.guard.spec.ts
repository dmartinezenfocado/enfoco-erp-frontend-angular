import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard } from './auth.guard';
import { FirebaseService } from '../services/firebase.service';

describe('authGuard', () => {
  let mockAuth: {
    currentUser: { uid: string } | null;
    authStateReady: jasmine.Spy<() => Promise<void>>;
  };

  beforeEach(() => {
    mockAuth = {
      currentUser: null,
      authStateReady: jasmine
        .createSpy('authStateReady')
        .and.returnValue(Promise.resolve()),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: FirebaseService,
          useValue: { auth: mockAuth },
        },
      ],
    });
  });

  const runGuard = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('should allow route activation when user is authenticated', async () => {
    mockAuth.currentUser = { uid: 'user-123' };

    const result = await runGuard();

    expect(mockAuth.authStateReady).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
  });

  it('should redirect to /login UrlTree when user is not authenticated', async () => {
    mockAuth.currentUser = null;
    const router = TestBed.inject(Router);

    const result = await runGuard();

    expect(mockAuth.authStateReady).toHaveBeenCalledTimes(1);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });
});

