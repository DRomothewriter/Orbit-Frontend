import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { HeaderComponent } from './header.component';
import { ModalsService } from '../../shared/services/modals.service';
import { UserService } from '../../shared/services/user.service';
import { TokenService } from '../../shared/services/token.service';
import { NotificationsService } from '../../shared/services/notifications.service';
import { SocialAuthService } from '@abacritt/angularx-social-login';
import { provideRouter, Router } from '@angular/router';
import { SocketService } from '../../shared/services/socket.service';
import { GroupService } from '../../shared/services/group.service';
import { CommunityService } from '../../shared/services/community.service';
import { ThemeService } from '../../shared/services/theme.service';

describe('HeaderComponent (TDD - Ticket Orbit-0009)', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  const mockModalsService = {
    openCalendar: jasmine.createSpy('openCalendar'),
    openMyUser: jasmine.createSpy('openMyUser'),
    closeAll: jasmine.createSpy('closeAll'),
  };

  const mockUserService = {
    getCleanUser: () => ({
      _id: 'u1',
      username: 'TestUser',
      email: 'test@example.com',
    }),
    currentUser$: of({
      _id: 'u1',
      username: 'TestUser',
      email: 'test@example.com',
    }),
    clearUser: jasmine.createSpy('clearUser'),
  };

  const mockTokenService = {
    logout: jasmine.createSpy('logout'),
  };

  const mockSocialAuthService = {
    signOut: jasmine.createSpy('signOut'),
  };

  const mockNotificationsService = {
    currentNotifications$: of([]),
    getMyUnseenNotifications: () => of([]),
    updateToSeen: jasmine.createSpy('updateToSeen').and.returnValue(of([])),
    addNotification: jasmine.createSpy('addNotification'),
    clearNotifications: jasmine.createSpy('clearNotifications'),
  };

  const mockSocketService = {
    onNotification: () => of(),
    disconnect: jasmine.createSpy('disconnect'),
  };

  const mockGroupService = {
    clearGroups: jasmine.createSpy('clearGroups'),
  };

  const mockCommunityService = {
    clearCommunities: jasmine.createSpy('clearCommunities'),
  };

  const mockThemeService = {
    toggleTheme: jasmine.createSpy('toggleTheme'),
    isTwilight: () => false,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: ModalsService, useValue: mockModalsService },
        { provide: UserService, useValue: mockUserService },
        { provide: TokenService, useValue: mockTokenService },
        { provide: SocialAuthService, useValue: mockSocialAuthService },
        { provide: NotificationsService, useValue: mockNotificationsService },
        { provide: SocketService, useValue: mockSocketService },
        { provide: GroupService, useValue: mockGroupService },
        { provide: CommunityService, useValue: mockCommunityService },
        { provide: ThemeService, useValue: mockThemeService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create HeaderComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should NOT render the calendar button in the header (Orbit-0009 DoD)', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const calendarTooltipBtn = compiled.querySelector('button[matTooltip="Calendario"]');
    const calendarIcon = Array.from(
      compiled.querySelectorAll('.nav-icon mat-icon')
    ).find((el) => el.textContent?.trim() === 'calendar_month');

    expect(calendarTooltipBtn).toBeFalsy();
    expect(calendarIcon).toBeFalsy();
  });

  it('should preserve notifications button in navbar-menu', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const notificationsIcon = Array.from(
      compiled.querySelectorAll('.nav-icon mat-icon')
    ).find((el) => el.textContent?.trim() === 'notifications');

    expect(notificationsIcon).toBeTruthy();
  });

  it('should render the Orbit navbar brand as a clickable link to /about with cursor pointer', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const brandLink = compiled.querySelector('a.navbar-brand') as HTMLAnchorElement | null;

    expect(brandLink).toBeTruthy();
    expect(brandLink?.getAttribute('href')).toBe('/about');
    expect(getComputedStyle(brandLink!).cursor).toBe('pointer');
  });

  it('should call modalsService.openMyUser with click coordinates when clicking user profile', () => {
    mockModalsService.openMyUser.calls.reset();
    const compiled = fixture.nativeElement as HTMLElement;
    const profileBtn = compiled.querySelector('button.user-profile') as HTMLButtonElement;

    profileBtn.dispatchEvent(new MouseEvent('click', { clientX: 980, clientY: 36, bubbles: true }));

    expect(mockModalsService.openMyUser).toHaveBeenCalledWith({ x: 980, y: 36 });
  });

  it('should toggle notifications and settings menus mutually exclusively and markAsRead', () => {
    component.toggleNotifications();
    expect(component.isNotificationsOpen).toBeTrue();
    expect(component.isSettingsOpen).toBeFalse();

    component.toggleSettings();
    expect(component.isSettingsOpen).toBeTrue();
    expect(component.isNotificationsOpen).toBeFalse();

    component.closeSettings();
    component.closeNotifications();
    expect(component.isSettingsOpen).toBeFalse();
    expect(component.isNotificationsOpen).toBeFalse();

    component.markAsRead();
    expect(mockNotificationsService.updateToSeen).toHaveBeenCalled();
  });

  it('should handle theme toggle, settings click, and logout', () => {
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl');
    spyOn(window, 'alert');

    component.toggleTheme();
    expect(mockThemeService.toggleTheme).toHaveBeenCalled();

    component.handleSettingClick('Apariencia');
    expect(mockThemeService.toggleTheme).toHaveBeenCalledTimes(2);

    component.handleSettingClick('Privacidad');
    expect(window.alert).toHaveBeenCalled();

    component.handleLogout();
    expect(mockTokenService.logout).toHaveBeenCalled();
    expect(mockSocketService.disconnect).toHaveBeenCalled();
    expect(mockUserService.clearUser).toHaveBeenCalled();
    expect(mockGroupService.clearGroups).toHaveBeenCalled();
    expect(mockCommunityService.clearCommunities).toHaveBeenCalled();
    expect(mockNotificationsService.clearNotifications).toHaveBeenCalled();
    expect(mockModalsService.closeAll).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
