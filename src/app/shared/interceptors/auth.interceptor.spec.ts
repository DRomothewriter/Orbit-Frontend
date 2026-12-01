import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TokenService } from '../services/token.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let tokenServiceSpy: jasmine.SpyObj<TokenService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const setup = (routerUrl = '/home') => {
    tokenServiceSpy = jasmine.createSpyObj<TokenService>('TokenService', ['logout']);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigateByUrl'], { url: routerUrl });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: TokenService, useValue: tokenServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  };

  afterEach(() => {
    httpMock?.verify();
    sessionStorage.clear();
  });

  it('logs out and redirects to /login on 401 for protected endpoints', () => {
    setup('/home');
    sessionStorage.setItem('userStatus', 'online');

    http.get('/api/users/me').subscribe({
      next: () => fail('should have failed with 401'),
      error: (err) => {
        expect(err.status).toBe(401);
      },
    });

    const req = httpMock.expectOne('/api/users/me');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(tokenServiceSpy.logout).toHaveBeenCalled();
    expect(sessionStorage.getItem('userStatus')).toBeNull();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('does not redirect if already on /login', () => {
    setup('/login?returnUrl=%2Fhome');

    http.get('/api/groups').subscribe({
      next: () => fail('should have failed with 401'),
      error: (err) => expect(err.status).toBe(401),
    });

    const req = httpMock.expectOne('/api/groups');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(tokenServiceSpy.logout).toHaveBeenCalled();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });

  it('ignores 401 on /auth/login and /auth/google endpoints', () => {
    setup('/home');

    http.post('/auth/login', {}).subscribe({
      next: () => fail('should fail'),
      error: (err) => expect(err.status).toBe(401),
    });
    httpMock.expectOne('/auth/login').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    http.post('/auth/google', {}).subscribe({
      next: () => fail('should fail'),
      error: (err) => expect(err.status).toBe(401),
    });
    httpMock.expectOne('/auth/google').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(tokenServiceSpy.logout).not.toHaveBeenCalled();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });

  it('does not log out on non-401 errors', () => {
    setup('/home');

    http.get('/api/users/me').subscribe({
      next: () => fail('should fail'),
      error: (err) => expect(err.status).toBe(500),
    });

    httpMock.expectOne('/api/users/me').flush('Server Error', { status: 500, statusText: 'Server Error' });

    expect(tokenServiceSpy.logout).not.toHaveBeenCalled();
  });
});
