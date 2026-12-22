import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SpaceInvadersComponent } from './space-invaders';

describe('SpaceInvadersComponent', () => {
  it('ends the game after the fleet descends twice', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    await TestBed.configureTestingModule({
      imports: [SpaceInvadersComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(SpaceInvadersComponent);
    try {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      const canvas = compiled.querySelector('.invaders-canvas') as HTMLCanvasElement;
      vi.spyOn(canvas, 'getContext').mockReturnValue(null);
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 360,
        bottom: 600,
        width: 360,
        height: 600,
        toJSON: () => ({}),
      });

      (compiled.querySelector('.invaders-overlay app-button button') as HTMLButtonElement).click();

      let time = performance.now();
      for (let frameNumber = 0; frameNumber < 300; frameNumber += 1) {
        const frame = frames.shift();
        if (!frame) {
          break;
        }
        time += 50;
        frame(time);
        fixture.detectChanges();
        if (compiled.querySelector('.invaders-status')?.textContent?.includes('GAME OVER')) {
          break;
        }
      }

      expect(compiled.querySelector('.invaders-status')?.textContent).toContain('GAME OVER');
    } finally {
      fixture.destroy();
      vi.restoreAllMocks();
    }
  });
});
