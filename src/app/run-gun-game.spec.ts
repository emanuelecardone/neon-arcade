import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RunGunGameComponent } from './run-gun-game';

describe('RunGunGameComponent', () => {
  it('counts an enemy that hits the player toward the enemy quota', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [RunGunGameComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(RunGunGameComponent);
    try {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      const canvas = compiled.querySelector('.run-gun-canvas') as HTMLCanvasElement;
      vi.spyOn(canvas, 'getContext').mockReturnValue(null);
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 120,
        bottom: 200,
        width: 120,
        height: 200,
        toJSON: () => ({}),
      });

      (compiled.querySelector('.run-gun-overlay app-button button') as HTMLButtonElement).click();
      fixture.detectChanges();

      const startTime = performance.now();
      for (let frameNumber = 1; frameNumber <= 100; frameNumber += 1) {
        frames.shift()?.(startTime + frameNumber * 50);
        fixture.detectChanges();
        if (
          compiled
            .querySelector('.run-gun-stats div:nth-child(2) strong')
            ?.textContent?.startsWith('1 ')
        ) {
          break;
        }
      }

      expect(compiled.querySelector('.run-gun-stats div:nth-child(2) strong')?.textContent).toMatch(
        /^1\s*\//,
      );
      expect(compiled.querySelector('.run-gun-stats div:nth-child(3) strong')?.textContent).toBe(
        '2',
      );
    } finally {
      fixture.destroy();
      vi.restoreAllMocks();
    }
  });
});
