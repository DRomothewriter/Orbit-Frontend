import { TestBed } from '@angular/core/testing';

import { ModalsService, ModalAnchor, AvatarPreviewData } from './modals.service';

describe('ModalsService', () => {
  let service: ModalsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ModalsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should emit openMyUser$ and myUserAnchor$ when openMyUser is called with an anchor', () => {
    let isOpen = false;
    let anchor: ModalAnchor | null | undefined;

    service.openMyUser$.subscribe((val) => (isOpen = val));
    service.myUserAnchor$.subscribe((val) => (anchor = val));

    service.openMyUser({ x: 940, y: 44 });

    expect(isOpen).toBeTrue();
    expect(anchor).toEqual({ x: 940, y: 44 });

    service.closeMyUser();
    expect(isOpen).toBeFalse();
  });

  it('should open and close avatarPreview$', () => {
    let preview: AvatarPreviewData | null = null;
    service.avatarPreview$.subscribe((val) => (preview = val));

    service.openAvatarPreview('https://example.com/a.png', 'User A');
    expect<AvatarPreviewData | null>(preview).toEqual({ url: 'https://example.com/a.png', title: 'User A' });

    service.closeAvatarPreview();
    expect(preview).toBeNull();
  });

  it('should open individual modals and reset all on closeAll', () => {
    const states: Record<string, boolean> = {};
    service.openCreateGroup$.subscribe((v) => (states['createGroup'] = v));
    service.openCreateCommunity$.subscribe((v) => (states['createCommunity'] = v));
    service.openCalendar$.subscribe((v) => (states['calendar'] = v));
    service.openGroupInfo$.subscribe((v) => (states['groupInfo'] = v));
    service.openAddMembers$.subscribe((v) => (states['addMembers'] = v));
    service.openCall$.subscribe((v) => (states['call'] = v));

    service.openCreateGroup();
    service.openCreateCommunity();
    service.openCalendar();
    service.openGroupInfo();
    service.openAddMembers();
    service.openCall();
    service.openAvatarPreview('/img.png', 'Preview');

    expect(Object.values(states).every(Boolean)).toBeTrue();

    service.closeAll();
    expect(Object.values(states).every((v) => v === false)).toBeTrue();
  });
});
