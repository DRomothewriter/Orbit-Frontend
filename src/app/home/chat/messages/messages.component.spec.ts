import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, convertToParamMap, provideRouter } from '@angular/router';
import { ApplicationRef } from '@angular/core';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';

import { MessagesComponent } from './messages.component';
import { MessageService } from '../../../shared/services/message.service';
import { SocketService } from '../../../shared/services/socket.service';
import { UserService } from '../../../shared/services/user.service';
import { Message } from '../../../shared/types/message';

describe('MessagesComponent', () => {
  let component: MessagesComponent;
  let fixture: ComponentFixture<MessagesComponent>;
  let socketMsg$: Subject<Message>;
  let sentMsg$: Subject<Message>;
  let routeParams$: BehaviorSubject<ParamMap>;
  let messageServiceMock: {
    getGroupMessages: jasmine.Spy;
    sentMessage$: any;
  };

  beforeEach(async () => {
    socketMsg$ = new Subject<Message>();
    sentMsg$ = new Subject<Message>();
    routeParams$ = new BehaviorSubject<ParamMap>(convertToParamMap({}));
    messageServiceMock = {
      getGroupMessages: jasmine.createSpy('getGroupMessages').and.returnValue(of([])),
      sentMessage$: sentMsg$.asObservable(),
    };

    await TestBed.configureTestingModule({
      imports: [MessagesComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: routeParams$.asObservable() },
        },
        {
          provide: MessageService,
          useValue: messageServiceMock,
        },
        {
          provide: SocketService,
          useValue: {
            onMessage: () => socketMsg$.asObservable(),
          },
        },
        {
          provide: UserService,
          useValue: {
            getMyUser: () => of({ _id: 'u1', username: 'diego', email: 'd@t.com' }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MessagesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render incoming socket message in DOM without manual click (Angular 22 Eager CD)', () => {
    expect((MessagesComponent as any).ɵcmp.onPush).toBeFalse();
    component.groupId = 'g1';
    socketMsg$.next({
      _id: 'm1',
      groupId: 'g1',
      userId: 'u2',
      username: 'ana',
      type: 'text' as any,
      text: 'Hola en tiempo real',
      createdAt: new Date().toISOString(),
    });

    fixture.detectChanges();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.message-card');
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Hola en tiempo real');
  });

  it('should scroll immediately to bottom without setTimeout/smooth when opening a chat', () => {
    const listEl = (fixture.nativeElement as HTMLElement).querySelector('.messages-list') as HTMLElement;
    listEl.style.height = '100px';
    listEl.style.overflowY = 'auto';
    const spacer = document.createElement('div');
    spacer.style.height = '500px';
    spacer.style.flexShrink = '0';
    listEl.appendChild(spacer);
    listEl.scrollTop = 0;

    component.scrollToBottomImmediate();
    expect(listEl.scrollTop).toBeGreaterThan(0);
  });

  it('should re-pin scroll to bottom when media loads near bottom', () => {
    const listEl = (fixture.nativeElement as HTMLElement).querySelector('.messages-list') as HTMLElement;
    listEl.style.height = '100px';
    listEl.style.overflowY = 'auto';
    const spacer = document.createElement('div');
    spacer.style.height = '180px';
    spacer.style.flexShrink = '0';
    listEl.appendChild(spacer);
    listEl.scrollTop = 0;

    component.onMediaLoad();
    expect(listEl.scrollTop).toBeGreaterThan(0);
  });

  it('should not mark initial loaded messages as .is-live after reveal ends', () => {
    component.groupId = 'g1';
    component.messages = [
      {
        _id: 'init-1',
        groupId: 'g1',
        userId: 'u2',
        username: 'ana',
        type: 'text' as any,
        text: 'Mensaje inicial 1',
        createdAt: new Date().toISOString(),
      },
      {
        _id: 'init-2',
        groupId: 'g1',
        userId: 'u1',
        username: 'diego',
        type: 'text' as any,
        text: 'Mensaje inicial 2',
        createdAt: new Date().toISOString(),
      },
    ];
    component.isRevealing = true;
    fixture.detectChanges();

    component.isRevealing = false;
    fixture.detectChanges();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.message-card');
    expect(cards.length).toBe(2);
    expect(cards[0].classList.contains('is-live')).toBeFalse();
    expect(cards[1].classList.contains('is-live')).toBeFalse();
  });

  it('should mark realtime socket messages as .is-live without recreating previous card DOM nodes', () => {
    component.groupId = 'g1';
    component.messages = [
      {
        _id: 'init-1',
        groupId: 'g1',
        userId: 'u2',
        username: 'ana',
        type: 'text' as any,
        text: 'Mensaje inicial',
        createdAt: new Date().toISOString(),
      },
    ];
    fixture.detectChanges();

    const firstCardBefore = (fixture.nativeElement as HTMLElement).querySelector('.message-card');
    expect(firstCardBefore).not.toBeNull();

    socketMsg$.next({
      _id: 'live-1',
      groupId: 'g1',
      userId: 'u2',
      username: 'ana',
      type: 'text' as any,
      text: 'Mensaje en vivo',
      createdAt: new Date().toISOString(),
    });
    fixture.detectChanges();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.message-card');
    expect(cards.length).toBe(2);
    expect(cards[0]).toBe(firstCardBefore!);
    expect(cards[0].classList.contains('is-live')).toBeFalse();
    expect(cards[1].classList.contains('is-live')).toBeTrue();
  });

  it('should load group messages on route param change, run singularity reveal timers, and append sentMessage$', fakeAsync(() => {
    const loaded: Message[] = [
      {
        _id: 'hist-1',
        groupId: 'g1',
        userId: 'u2',
        username: 'ana',
        type: 'text' as any,
        text: 'Historial',
        createdAt: new Date().toISOString(),
      },
    ];
    messageServiceMock.getGroupMessages.and.returnValue(of(loaded));

    routeParams$.next(convertToParamMap({ id: 'g1' }));
    expect(messageServiceMock.getGroupMessages).toHaveBeenCalledWith('g1');
    expect(component.messages.length).toBe(1);
    expect(component.isSingularityExiting).toBeTrue();
    expect(component.isRevealing).toBeTrue();

    tick(450);
    expect(component.showSingularity).toBeFalse();
    expect(component.isSingularityExiting).toBeFalse();

    tick(700);
    expect(component.isRevealing).toBeFalse();

    sentMsg$.next({
      _id: 'sent-1',
      groupId: 'g1',
      userId: 'u1',
      username: 'diego',
      type: 'text' as any,
      text: 'Enviado',
      createdAt: new Date().toISOString(),
    });
    expect(component.messages.length).toBe(2);
  }));

  it('should reset loading flags when getGroupMessages errors', () => {
    messageServiceMock.getGroupMessages.and.returnValue(throwError(() => new Error('Network')));

    routeParams$.next(convertToParamMap({ id: 'g2' }));

    expect(component.isLoading).toBeFalse();
    expect(component.showSingularity).toBeFalse();
    expect(component.isSingularityExiting).toBeFalse();
  });
});
