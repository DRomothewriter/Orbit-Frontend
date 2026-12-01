import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { GroupService } from './group.service';
import { environment } from '../../../environments/environment';

describe('GroupService', () => {
  let service: GroupService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GroupService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('GRP-01: leaveGroup should call /groups/:groupId/leave-group with slash', () => {
    service.leaveGroup('g123').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}groups/g123/leave-group`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('GRP-03: getGroupSummary(groupId) should fetch new group when current summary is a different group', () => {
    service.updateGroupSummary({ _id: 'g1', topic: 'Old' });
    service.getGroupSummary('g2').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}groups/g2`);
    expect(req.request.method).toBe('GET');
    req.flush({ _id: 'g2', topic: 'New' });
  });

  it('GRP-04: createGroup should not duplicate existing group in myGroups$', () => {
    let latestGroups: any[] = [];
    service.myGroups$.subscribe((g) => (latestGroups = g));

    service.createGroup({ topic: 'DM' }, ['u2']).subscribe();
    const req1 = httpMock.expectOne(`${environment.apiUrl}groups/`);
    req1.flush({ _id: 'g1', topic: 'DM' });

    service.createGroup({ topic: 'DM' }, ['u2']).subscribe();
    const req2 = httpMock.expectOne(`${environment.apiUrl}groups/`);
    req2.flush({ _id: 'g1', topic: 'DM' });

    expect(latestGroups.length).toBe(1);
  });

  it('GRP-05: createGroup should prepend newly created group to the top of myGroups$', () => {
    let latestGroups: any[] = [];
    service.myGroups$.subscribe((g) => (latestGroups = g));

    service.createGroup({ topic: 'Primero' }, []).subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/`).flush({ _id: 'g1', topic: 'Primero' });

    service.createGroup({ topic: 'Segundo' }, []).subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/`).flush({ _id: 'g2', topic: 'Segundo' });

    expect(latestGroups.map((g) => g._id)).toEqual(['g2', 'g1']);
  });

  it('GRP-06: addGroupFromNotification should prepend group when context matches and avoid duplicates', () => {
    let latestGroups: any[] = [];
    service.myGroups$.subscribe((g) => (latestGroups = g));

    service.createGroup({ topic: 'Existente' }, []).subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/`).flush({ _id: 'g1', topic: 'Existente' });

    // Grupo sin comunidad en vista principal -> debe quedar arriba
    (service as any).addGroupFromNotification({ _id: 'g2', topic: 'Nuevo' }, '');
    expect(latestGroups.map((g) => g._id)).toEqual(['g2', 'g1']);

    // Duplicado -> no duplica
    (service as any).addGroupFromNotification({ _id: 'g2', topic: 'Nuevo' }, '');
    expect(latestGroups.map((g) => g._id)).toEqual(['g2', 'g1']);

    // Grupo de comunidad cuando estamos en vista principal -> se ignora
    (service as any).addGroupFromNotification({ _id: 'g3', topic: 'Comunidad', communityId: 'c1' }, '');
    expect(latestGroups.map((g) => g._id)).toEqual(['g2', 'g1']);

    // Grupo de comunidad cuando estamos en esa comunidad -> se agrega arriba
    (service as any).addGroupFromNotification({ _id: 'g3', topic: 'Comunidad', communityId: 'c1' }, 'c1');
    expect(latestGroups.map((g) => g._id)).toEqual(['g3', 'g2', 'g1']);
  });

  it('should markGroupAsRead, clearUnreadCount, and applyIncomingMessage properly', () => {
    let latestGroups: any[] = [];
    service.myGroups$.subscribe((g) => (latestGroups = g));

    service.getMyGroups().subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/my-groups`).flush([
      { _id: 'g1', topic: 'One', unreadCount: 0 },
      { _id: 'g2', topic: 'Two', unreadCount: 2 },
    ]);

    service.markGroupAsRead('g2').subscribe();
    const readReq = httpMock.expectOne(`${environment.apiUrl}groups/g2/read`);
    expect(readReq.request.method).toBe('PUT');
    readReq.flush({});

    service.clearUnreadCount('g2');
    expect(latestGroups.find((g) => g._id === 'g2')?.unreadCount).toBe(0);

    // Incoming message in inactive group from another user -> increments unread & moves to top
    service.applyIncomingMessage(
      { groupId: 'g2', userId: 'u2', username: 'bob', text: 'hey', type: 'text' as any },
      'g1',
      'u1'
    );
    expect(latestGroups[0]._id).toBe('g2');
    expect(latestGroups[0].unreadCount).toBe(1);

    // Incoming message in active group -> keeps unreadCount 0
    service.applyIncomingMessage(
      { groupId: 'g1', userId: 'u2', username: 'bob', text: 'hi', type: 'text' as any },
      'g1',
      'u1'
    );
    expect(latestGroups[0]._id).toBe('g1');
    expect(latestGroups[0].unreadCount).toBe(0);

    // Unknown group -> no-op
    service.applyIncomingMessage(
      { groupId: 'unknown', userId: 'u2', username: 'bob', text: 'x', type: 'text' as any },
      'g1',
      'u1'
    );
    expect(latestGroups.length).toBe(2);
  });

  it('should support getMyCommunityGroups, editTopic, editGroupImg, and deleteGroup', () => {
    let latestGroups: any[] = [];
    service.myGroups$.subscribe((g) => (latestGroups = g));

    service.getMyCommunityGroups('c1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/my-community-groups/c1`).flush([
      { _id: 'g1', topic: 'Old', communityId: 'c1' },
    ]);

    service.editTopic('New Topic', 'g1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/edit-topic/g1`).flush('New Topic');
    expect(latestGroups[0].topic).toBe('New Topic');

    service.editGroupImg(new FormData(), 'g1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/edit-group-image/g1`).flush('https://img/g1.png');
    expect(latestGroups[0].groupImgUrl).toBe('https://img/g1.png');

    service.deleteGroup('g1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}groups/g1`).flush({ message: 'deleted' });
    expect(latestGroups.length).toBe(0);
  });
});
