import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Message } from '../types/message';
import { MessageType } from '../types/message-type';
import { MessageService } from './message.service';
import { TokenService } from './token.service';

describe('MessageService', () => {
  let service: MessageService;
  let httpMock: HttpTestingController;
  let tokenServiceSpy: jasmine.SpyObj<TokenService>;

  beforeEach(() => {
    tokenServiceSpy = jasmine.createSpyObj<TokenService>('TokenService', ['getToken']);
    tokenServiceSpy.getToken.and.returnValue('test-token');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TokenService, useValue: tokenServiceSpy },
      ],
    });
    service = TestBed.inject(MessageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sendMessage posts message with bearer token and emits on sentMessage$', () => {
    const emitted: Message[] = [];
    service.sentMessage$.subscribe((m) => emitted.push(m));

    const payload: Message = {
      username: 'alice',
      text: 'hola',
      groupId: 'g1',
      userId: 'u1',
      type: MessageType.TEXT,
    };
    const created: Message = { ...payload, _id: 'm1' };

    service.sendMessage(payload).subscribe((res) => {
      expect(res.newMessage).toEqual(created);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}messages/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush({ newMessage: created });

    expect(emitted).toEqual([created]);
  });

  it('sendImageMessage posts FormData and emits on sentMessage$', () => {
    const emitted: Message[] = [];
    service.sentMessage$.subscribe((m) => emitted.push(m));

    const fd = new FormData();
    const created: Message = {
      _id: 'm2',
      username: 'alice',
      text: 'img.png',
      groupId: 'g1',
      userId: 'u1',
      type: MessageType.IMAGE,
    };

    service.sendImageMessage(fd).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}messages/image`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush(created);

    expect(emitted).toEqual([created]);
  });

  it('getGroupMessages fetches messages for a group', () => {
    const mockMessages: Message[] = [
      { _id: 'm1', username: 'alice', text: 'hi', groupId: 'g1', userId: 'u1', type: MessageType.TEXT },
    ];

    service.getGroupMessages('g1').subscribe((msgs) => {
      expect(msgs).toEqual(mockMessages);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}messages/groupMessages/g1`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush(mockMessages);
  });
});
