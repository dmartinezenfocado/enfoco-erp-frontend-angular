import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { guestGuard } from './guest.guard';
import { FirebaseService } from '../services/firebase.service';

describe('guestGuard', () => {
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
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('should allow unauthenticated users to visit auth pages', async () => {
    mockAuth.currentUser = null;

    const result = await runGuard();

    expect(result).toBe(true);
  });

  it('should redirect authenticated users away from auth pages to /', async () => {
    mockAuth.currentUser = { uid: 'user-123' };
    const router = TestBed.inject(Router);

    const result = await runGuard();

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });
});

