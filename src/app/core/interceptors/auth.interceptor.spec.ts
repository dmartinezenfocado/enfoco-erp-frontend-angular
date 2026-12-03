import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { FirebaseService } from '../services/firebase.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let router: Router;
  let mockAuth: {
    currentUser: { getIdToken: jasmine.Spy<() => Promise<string>> } | null;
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
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: FirebaseService,
          useValue: { auth: mockAuth },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach Bearer ID token for API requests when authenticated', async () => {
    mockAuth.currentUser = {
      getIdToken: jasmine
        .createSpy('getIdToken')
        .and.returnValue(Promise.resolve('firebase-id-token-xyz')),
    };

    const responsePromise = firstValueFrom(http.get('/api/sales'));
    await Promise.resolve();
    await Promise.resolve();

    const req = httpTesting.expectOne('/api/sales');
    expect(req.request.headers.get('Authorization')).toBe(
      'Bearer firebase-id-token-xyz',
    );
    req.flush([]);

    await responsePromise;
  });

  it('should NEVER attach Firebase JWT to third-party origins', async () => {
    mockAuth.currentUser = {
      getIdToken: jasmine
        .createSpy('getIdToken')
        .and.returnValue(Promise.resolve('secret-firebase-token')),
    };

    const responsePromise = firstValueFrom(
      http.get('https://third-party.example.com/public'),
    );

    const req = httpTesting.expectOne(
      'https://third-party.example.com/public',
    );
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(mockAuth.currentUser.getIdToken).not.toHaveBeenCalled();
    req.flush({ ok: true });

    await responsePromise;
  });

  it('should not attach any Authorization header when unauthenticated', async () => {
    mockAuth.currentUser = null;

    const responsePromise = firstValueFrom(http.get('/api/status'));
    await Promise.resolve();

    const req = httpTesting.expectOne('/api/status');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ status: 'online' });

    await responsePromise;
  });

  it('should redirect to /login when API responds with 401 Unauthorized', async () => {
    const navigateSpy = spyOn(router, 'navigate').and.returnValue(
      Promise.resolve(true),
    );
    mockAuth.currentUser = null;

    const responsePromise = firstValueFrom(http.get('/api/sales')).catch(
      () => 'handled',
    );
    await Promise.resolve();

    const req = httpTesting.expectOne('/api/sales');
    req.flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await responsePromise;
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
