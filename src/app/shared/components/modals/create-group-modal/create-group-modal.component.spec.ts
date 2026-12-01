import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CommunityService } from '../../../services/community.service';
import { GroupService } from '../../../services/group.service';
import { ModalsService } from '../../../services/modals.service';
import { UserService } from '../../../services/user.service';
import { CreateGroupModalComponent } from './create-group-modal.component';

describe('CreateGroupModalComponent', () => {
  let component: CreateGroupModalComponent;
  let fixture: ComponentFixture<CreateGroupModalComponent>;
  let groupServiceSpy: jasmine.SpyObj<GroupService>;
  let userServiceSpy: jasmine.SpyObj<UserService>;
  let modalsServiceSpy: jasmine.SpyObj<ModalsService>;
  let communityServiceSpy: jasmine.SpyObj<CommunityService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const setup = async (communitySummary: any = {}) => {
    groupServiceSpy = jasmine.createSpyObj<GroupService>('GroupService', [
      'createGroup',
      'editGroupImg',
      'updateGroupSummary',
    ]);
    userServiceSpy = jasmine.createSpyObj<UserService>('UserService', ['getMyFriends']);
    modalsServiceSpy = jasmine.createSpyObj<ModalsService>('ModalsService', ['closeCreateGroup']);
    communityServiceSpy = jasmine.createSpyObj<CommunityService>('CommunityService', [
      'getCommunitySummary',
      'getCommunityMembers',
    ]);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);

    communityServiceSpy.getCommunitySummary.and.returnValue(of(communitySummary));
    communityServiceSpy.getCommunityMembers.and.returnValue(
      of([
        { userId: { _id: 'u1', username: 'alice', email: 'alice@orbit.app' } } as any,
        { userId: { _id: 'u2', username: 'bob', email: 'bob@orbit.app' } } as any,
      ])
    );
    userServiceSpy.getMyFriends.and.returnValue(
      of([
        { friendId: { _id: 'f1', username: 'carol', email: 'carol@orbit.app' } } as any,
        { friendId: { _id: 'f2', username: 'dave', email: 'dave@orbit.app' } } as any,
      ])
    );

    await TestBed.configureTestingModule({
      imports: [CreateGroupModalComponent],
      providers: [
        { provide: GroupService, useValue: groupServiceSpy },
        { provide: UserService, useValue: userServiceSpy },
        { provide: ModalsService, useValue: modalsServiceSpy },
        { provide: CommunityService, useValue: communityServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateGroupModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('loads friends when no community is active', async () => {
    await setup({});
    expect(component).toBeTruthy();
    expect(userServiceSpy.getMyFriends).toHaveBeenCalled();
    expect(component.friends.length).toBe(2);
    expect(component.isLoadingContacts).toBeFalse();
  });

  it('loads community members when a community is active', async () => {
    await setup({ _id: 'c1', name: 'Orbit Core' });
    expect(component.communityId).toBe('c1');
    expect(communityServiceSpy.getCommunityMembers).toHaveBeenCalledWith('c1');
    expect(component.friends.length).toBe(2);
  });

  it('filters friends, toggles selection, and computes previewInitials', async () => {
    await setup({});

    expect(component.filteredFriends.length).toBe(2);
    component.searchQuery = 'dave@orbit';
    expect(component.filteredFriends.length).toBe(1);
    expect(component.filteredFriends[0]._id).toBe('f2');
    component.clearSearch();
    expect(component.searchQuery).toBe('');

    component.onFriendSelected('f1');
    expect(component.selectedFriends.has('f1')).toBeTrue();
    expect(component.selectedList.length).toBe(1);
    component.onFriendSelected('f1');
    expect(component.selectedFriends.has('f1')).toBeFalse();

    expect(component.previewInitials).toBe('');
    component.topic = 'Orbit';
    expect(component.previewInitials).toBe('OR');
    component.topic = 'Orbit Devs Team';
    expect(component.previewInitials).toBe('OD');
  });

  it('handles steps, escape key, permissions, and image selection/removal', async () => {
    await setup({});

    component.goToStep2();
    expect(component.currentStep).toBe(2);
    component.goToStep1();
    expect(component.currentStep).toBe(1);

    component.isSubmitting = true;
    component.goToStep1();
    component.onEscapeKey();
    expect(modalsServiceSpy.closeCreateGroup).not.toHaveBeenCalled();

    component.isSubmitting = false;
    component.onEscapeKey();
    expect(modalsServiceSpy.closeCreateGroup).toHaveBeenCalled();

    component.togglePermission('membersCanInvite');
    expect(component.permissions.membersCanInvite).toBeTrue();

    const file = new File(['abc'], 'group.png', { type: 'image/png' });
    spyOn(URL, 'createObjectURL').and.returnValue('blob:http://localhost/group');
    const revokeSpy = spyOn(URL, 'revokeObjectURL');

    component.onImageSelected({ target: { files: [file] } } as unknown as Event);
    expect(component.imageFile).toBe(file);
    expect(component.imagePreview).toBe('blob:http://localhost/group');

    const evt = new Event('click');
    spyOn(evt, 'preventDefault');
    spyOn(evt, 'stopPropagation');
    component.removeImage(evt);
    expect(revokeSpy).toHaveBeenCalledWith('blob:http://localhost/group');
    expect(component.imageFile).toBeNull();
    expect(component.imagePreview).toBeNull();
  });

  it('creates a direct/group chat without image and navigates to /home/:id', async () => {
    await setup({});

    component.createGroup();
    expect(component.topicTouched).toBeTrue();
    expect(groupServiceSpy.createGroup).not.toHaveBeenCalled();

    component.topic = 'Frontend Guild';
    component.description = 'Angular & TS';
    component.onFriendSelected('f1');
    const created = { _id: 'g10', topic: 'Frontend Guild' };
    groupServiceSpy.createGroup.and.returnValue(of(created as any));

    component.createGroup();

    expect(groupServiceSpy.createGroup).toHaveBeenCalledWith(
      { topic: 'Frontend Guild', description: 'Angular & TS' },
      ['f1']
    );
    expect(groupServiceSpy.updateGroupSummary).toHaveBeenCalledWith(created as any);
    expect(modalsServiceSpy.closeCreateGroup).toHaveBeenCalled();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/home/g10');
  });

  it('creates a community group with image upload and navigates to community route', async () => {
    await setup({ _id: 'c1' });
    component.topic = 'Design';
    const file = new File(['img'], 'avatar.png', { type: 'image/png' });
    component.imageFile = file;

    const created = { _id: 'g20', topic: 'Design', communityId: 'c1' };
    groupServiceSpy.createGroup.and.returnValue(of(created as any));
    groupServiceSpy.editGroupImg.and.returnValue(of('https://cdn.orbit/g20.png'));

    component.createGroup();

    expect(groupServiceSpy.editGroupImg).toHaveBeenCalledWith(jasmine.any(FormData), 'g20');
    expect(groupServiceSpy.updateGroupSummary).toHaveBeenCalledWith({
      ...created,
      groupImgUrl: 'https://cdn.orbit/g20.png',
    } as any);
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/home/community/c1/group/g20');
  });

  it('handles 409 conflict and generic errors when creating a group', async () => {
    await setup({});
    component.topic = 'Duplicate Chat';

    groupServiceSpy.createGroup.and.returnValue(
      throwError(() => ({ status: 409, error: { error: 'Chat duplicado' } }))
    );
    component.createGroup();
    expect(component.errorMessage).toBe('Chat duplicado');

    groupServiceSpy.createGroup.and.returnValue(throwError(() => ({ status: 500 })));
    component.createGroup();
    expect(component.errorMessage).toBe('No se pudo crear el grupo. Intenta de nuevo.');
  });
});
