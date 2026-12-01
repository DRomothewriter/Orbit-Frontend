import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const STORAGE_KEY = 'orbit-theme';

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('defaults to dark theme when localStorage has no saved value', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('dark');
    expect(service.isTwilight()).toBeFalse();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('loads saved twilight theme from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'twilight');
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('twilight');
    expect(service.isTwilight()).toBeTrue();
    expect(document.documentElement.getAttribute('data-theme')).toBe('twilight');
  });

  it('toggles between dark and twilight and persists to localStorage', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    service.toggleTheme();
    expect(service.theme()).toBe('twilight');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('twilight');
    expect(document.documentElement.getAttribute('data-theme')).toBe('twilight');

    service.toggleTheme();
    expect(service.theme()).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('handles localStorage errors gracefully', () => {
    spyOn(localStorage, 'getItem').and.throwError('Storage disabled');
    spyOn(localStorage, 'setItem').and.throwError('Storage disabled');

    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('dark');
    expect(() => service.setTheme('twilight')).not.toThrow();
    expect(service.theme()).toBe('twilight');
  });
});
