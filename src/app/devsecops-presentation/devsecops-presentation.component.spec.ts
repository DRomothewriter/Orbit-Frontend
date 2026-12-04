import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevsecopsPresentationComponent } from './devsecops-presentation.component';
import { routes } from '../app.routes';

describe('DevsecopsPresentationComponent', () => {
  let component: DevsecopsPresentationComponent;
  let fixture: ComponentFixture<DevsecopsPresentationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevsecopsPresentationComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DevsecopsPresentationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create DevsecopsPresentationComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should render full-viewport iframe pointing to /devsecops/index.html', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const iframe = compiled.querySelector('iframe.presentation-frame') as HTMLIFrameElement | null;

    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toBe('/devsecops/index.html');
    expect(iframe?.getAttribute('title')).toContain('DevSecOps');
  });

  it('should lazily load DevsecopsPresentationComponent on /devsecops-presentation route', async () => {
    const route = routes.find((r) => r.path === 'devsecops-presentation');
    expect(route).toBeTruthy();
    expect(route?.loadComponent).toBeDefined();

    const loaded = await route!.loadComponent!();
    expect(loaded).toBe(DevsecopsPresentationComponent);
  });
});
