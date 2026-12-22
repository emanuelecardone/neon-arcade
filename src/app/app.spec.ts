import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders the game picker with all six mini-games', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand')?.textContent).toContain('Neon Arcade');
    expect(compiled.querySelector('.game-menu-intro .eyebrow')?.textContent).toContain(
      'NEON ARCADE',
    );
    expect(compiled.querySelector('h1')?.textContent).toContain('Choose your game');
    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.textContent).toContain('Target Protocol');
    expect(compiled.textContent).toContain('Neon Runner');
    expect(compiled.textContent).toContain('Space Invaders');
    expect(compiled.textContent).toContain('Pac-Man');
    expect(compiled.textContent).toContain('Labyrinth');
    expect(compiled.textContent).toContain('Run & Gun');
    expect(compiled.querySelector('button[aria-label="Settings"]')).toBeTruthy();

    fixture.destroy();
  });

  it('starts a level and renders its targets and touch controls', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const shootingCardButton = fixture.nativeElement.querySelector(
      'app-game-card:first-child button',
    ) as HTMLButtonElement;
    shootingCardButton.click();
    fixture.detectChanges();

    const startButton = fixture.nativeElement.querySelector(
      '.board-overlay app-button button',
    ) as HTMLButtonElement;

    startButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.live-dot-active')).toBeTruthy();
    expect(compiled.querySelectorAll('app-target').length).toBe(3);
    expect(compiled.querySelector('.mobile-controls')).toBeTruthy();

    fixture.destroy();
  });

  it('moves the touch reticle on animation frames', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(App);
    try {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      (compiled.querySelector('app-game-card:first-child button') as HTMLButtonElement).click();
      fixture.detectChanges();
      (compiled.querySelector('.board-overlay app-button button') as HTMLButtonElement).click();
      fixture.detectChanges();

      const joystick = compiled.querySelector('.joystick') as HTMLElement;
      joystick.setPointerCapture = vi.fn();
      vi.spyOn(joystick, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 82,
        bottom: 82,
        width: 82,
        height: 82,
        toJSON: () => ({}),
      });
      const pointerDown = new Event('pointerdown', { bubbles: true });
      Object.defineProperties(pointerDown, {
        pointerId: { value: 1 },
        clientX: { value: 82 },
        clientY: { value: 41 },
      });
      joystick.dispatchEvent(pointerDown);

      for (let time = 1000; time <= 1048; time += 16) {
        frames.splice(0).forEach((frame) => frame(time));
      }
      fixture.detectChanges();

      const reticle = compiled.querySelector('.aim-reticle') as HTMLElement;
      expect(Number.parseFloat(reticle.style.left)).toBeGreaterThan(50.5);
    } finally {
      fixture.destroy();
      vi.restoreAllMocks();
    }
  });

  it('opens the runner and returns to the game picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(2) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-runner-game')).toBeTruthy();
    expect(compiled.textContent).toContain('Neon Runner');

    (compiled.querySelector('.runner-header app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.querySelector('app-runner-game')).toBeNull();
    fixture.destroy();
  });

  it('opens Space Invaders and returns to the game picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(3) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-space-invaders')).toBeTruthy();
    expect(compiled.textContent).toContain('Defend the planet.');

    (compiled.querySelector('.invaders-header app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.querySelector('app-space-invaders')).toBeNull();
    fixture.destroy();
  });

  it('opens Pac-Man and returns to the game picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(4) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-pacman')).toBeTruthy();
    expect(compiled.textContent).toContain('Collect every dot');

    (compiled.querySelector('.pacman-header app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.querySelector('app-pacman')).toBeNull();
    fixture.destroy();
  });

  it('opens the maze game and returns to the game picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(5) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-maze-game')).toBeTruthy();
    expect(compiled.textContent).toContain('Reach the glowing exit');

    (compiled.querySelector('.maze-header app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.querySelector('app-maze-game')).toBeNull();
    fixture.destroy();
  });

  it('moves through the maze with WASD keys', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(5) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    (compiled.querySelector('.maze-overlay app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();

    for (const key of ['w', 'a', 's', 'd']) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }
    fixture.detectChanges();

    expect(compiled.querySelector('.maze-stats div:nth-child(2) strong')?.textContent).not.toBe('0');
    fixture.destroy();
  });

  it('resets the app scroll when opening a game', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const appShell = compiled.querySelector('.app-shell') as HTMLDivElement;
    appShell.scrollTop = 240;
    appShell.scrollLeft = 100;
    (compiled.querySelector('app-game-card:nth-child(6) button') as HTMLButtonElement).click();

    expect(appShell.scrollTop).toBe(0);
    expect(appShell.scrollLeft).toBe(0);
    fixture.destroy();
  });

  it('opens Run & Gun and returns to the game picker', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(
      'app-game-card:nth-child(6) button',
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-run-gun-game')).toBeTruthy();
    expect(compiled.textContent).toContain('Defeat every enemy');

    (compiled.querySelector('.run-gun-header app-button button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelectorAll('app-game-card').length).toBe(6);
    expect(compiled.querySelector('app-run-gun-game')).toBeNull();
    fixture.destroy();
  });

  it('switches the interface language from settings', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const settingsButton = fixture.nativeElement.querySelector(
      'button[aria-label="Settings"]',
    ) as HTMLButtonElement;

    settingsButton.click();
    fixture.detectChanges();
    const italianButton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((button) => button.textContent?.trim() === 'IT');

    italianButton?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Scegli il tuo gioco',
    );
    expect(document.documentElement.lang).toBe('it');

    fixture.destroy();
  });

  it('sends a Groq chat completion without client credentials and scrolls to the reply', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        choices: [{ message: { content: 'Aim with the pointer and click to shoot.' } }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const fixture = TestBed.createComponent(App);
    try {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      (compiled.querySelector('.assistant > app-button button') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const messageList = compiled.querySelector('.chat-messages') as HTMLDivElement;
      Object.defineProperty(messageList, 'scrollHeight', { configurable: true, value: 640 });
      const input = compiled.querySelector('#chat-input') as HTMLInputElement;
      input.value = 'How do I aim?';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      compiled.querySelector('.chat-form')?.dispatchEvent(
        new SubmitEvent('submit', { bubbles: true, cancelable: true }),
      );
      fixture.detectChanges();
      await fixture.whenStable();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(messageList.textContent).toContain('Aim with the pointer');
      });

      expect(fetchMock).toHaveBeenCalledOnce();
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/api',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      const requestOptions = fetchMock.mock.calls[0][1];
      expect(JSON.parse(requestOptions.body).model).toBe('openai/gpt-oss-120b');
      expect(messageList.scrollTop).toBe(640);
    } finally {
      fixture.destroy();
      vi.unstubAllGlobals();
    }
  });

  it('reports when the assistant API is unreachable', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => 'text/html' },
    });
    vi.stubGlobal('fetch', fetchMock);

    const fixture = TestBed.createComponent(App);
    try {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      (compiled.querySelector('.assistant > app-button button') as HTMLButtonElement).click();
      fixture.detectChanges();

      const input = compiled.querySelector('#chat-input') as HTMLInputElement;
      input.value = 'How do I move?';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      compiled.querySelector('.chat-form')?.dispatchEvent(
        new SubmitEvent('submit', { bubbles: true, cancelable: true }),
      );
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(compiled.querySelector('.chat-error')?.textContent).toMatch(
          /assistant server is unreachable|server assistente non è raggiungibile/i,
        );
      });
    } finally {
      fixture.destroy();
      vi.unstubAllGlobals();
    }
  });
});
