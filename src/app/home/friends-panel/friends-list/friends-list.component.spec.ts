import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { GroupService } from '../../../shared/services/group.service';
import { SocketService } from '../../../shared/services/socket.service';
import { UserService } from '../../../shared/services/user.service';
import { UserStatus } from '../../../shared/types/user-status';
import { FriendsListComponent } from './friends-list.component';

describe('FriendsListComponent', () => {
  let component: FriendsListComponent;
  let fixture: ComponentFixture<FriendsListComponent>;
  let status$: Subject<{ userId: string; status: UserStatus }>;
  let userServiceSpy: jasmine.SpyObj<UserService>;
  let groupServiceSpy: jasmine.SpyObj<GroupService>;
  let socketServiceSpy: jasmine.SpyObj<SocketService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const friendItem: any = {
    _id: 'fr1',
    friendId: { _id: 'u2', username: 'ana', email: 'ana@orbit.app', status: 'offline' },
  };

  beforeEach(async () => {
    status$ = new Subject();
    userServiceSpy = jasmine.createSpyObj<UserService>('UserService', [
      'getMyFriends',
      'deleteFriendship',
    ]);
    groupServiceSpy = jasmine.createSpyObj<GroupService>('GroupService', [
      'getMyGroups',
      'createGroup',
      'updateGroupSummary',
    ]);
    socketServiceSpy = jasmine.createSpyObj<SocketService>('SocketService', [
      'onFriendStatusChange',
    ]);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    userServiceSpy.getMyFriends.and.returnValue(of([friendItem]));
    socketServiceSpy.onFriendStatusChange.and.returnValue(status$.asObservable());

    await TestBed.configureTestingModule({
      imports: [FriendsListComponent],
      providers: [
        { provide: UserService, useValue: userServiceSpy },
        { provide: GroupService, useValue: groupServiceSpy },
        { provide: SocketService, useValue: socketServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FriendsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads friends and updates status on socket event', () => {
    expect(component).toBeTruthy();
    expect(component.friends.length).toBe(1);
    expect(component.isLoading).toBeFalse();

    status$.next({ userId: 'u2', status: UserStatus.ONLINE });
    expect(component.friends[0].friendId.status).toBe(UserStatus.ONLINE);

    status$.next({ userId: 'other', status: UserStatus.OFFLINE });
    expect(component.friends[0].friendId.status).toBe(UserStatus.ONLINE);
  });

  it('startChat enters existing group when found', () => {
    const existing = { _id: 'g1', topic: 'ana' };
    groupServiceSpy.getMyGroups.and.returnValue(of([existing as any]));

    component.startChat(friendItem);

    expect(groupServiceSpy.updateGroupSummary).toHaveBeenCalledWith(existing as any);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/home/g1']);
  });

  it('startChat creates a new group when none exists and handles 409 existingGroup', () => {
    groupServiceSpy.getMyGroups.and.returnValue(of([]));
    const created = { _id: 'g2', topic: 'ana' };
    groupServiceSpy.createGroup.and.returnValue(of(created as any));

    component.startChat(friendItem);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/home/g2']);

    // 409 with existingGroup
    groupServiceSpy.createGroup.and.returnValue(
      throwError(() => ({ status: 409, error: { existingGroup: { _id: 'g9', topic: 'ana' } } }))
    );
    component.startChat(friendItem);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/home/g9']);

    // Generic error -> alert
    spyOn(window, 'alert');
    groupServiceSpy.createGroup.and.returnValue(throwError(() => ({ status: 500 })));
    component.startChat(friendItem);
    expect(window.alert).toHaveBeenCalled();
  });

  it('deleteFriend calls userService.deleteFriendship when confirmed', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    userServiceSpy.deleteFriendship.and.returnValue(of({} as any));
    const evt = new Event('click');
    spyOn(evt, 'stopPropagation');

    component.deleteFriend('fr1', evt);

    expect(evt.stopPropagation).toHaveBeenCalled();
    expect(userServiceSpy.deleteFriendship).toHaveBeenCalledWith('fr1');
  });
});
