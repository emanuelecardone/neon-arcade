import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { GameButtonComponent } from './game-button';
import { GameIconComponent } from './game-icon';

type Language = 'en' | 'it';
type Theme = 'dark' | 'light';
type RunnerPhase = 'ready' | 'running' | 'over';
type ObstacleKind = 'block' | 'gap';

interface Obstacle {
  kind: ObstacleKind;
  x: number;
  width: number;
  height: number;
}

const runnerCopy = {
  en: {
    eyebrow: 'ARCADE / ENDLESS RUNNER',
    title: 'Neon Runner',
    distance: 'DISTANCE',
    best: 'BEST',
    ready: 'READY',
    running: 'RUNNING',
    over: 'RUN ENDED',
    readyTitle: 'Keep moving.',
    readyText: 'Your cube runs automatically. Jump over blocks and gaps to keep going.',
    gameOverTitle: 'Run over',
    gameOverText: 'You made it {distance} m. Ready for another run?',
    start: 'Start running',
    retry: 'Run again',
    jump: 'JUMP',
    keyboardHint: 'PRESS SPACE TO JUMP',
    touchHint: 'TAP JUMP TO CLEAR BLOCKS AND GAPS',
    back: 'All games',
    canvasLabel: 'Endless runner game. A cube runs automatically; jump over blocks and gaps.',
  },
  it: {
    eyebrow: 'ARCADE / CORSA INFINITA',
    title: 'Neon Runner',
    distance: 'DISTANZA',
    best: 'RECORD',
    ready: 'PRONTO',
    running: 'IN CORSA',
    over: 'CORSA FINITA',
    readyTitle: 'Non fermarti.',
    readyText: 'Il cubo corre da solo. Salta blocchi e voragini per continuare la corsa.',
    gameOverTitle: 'Corsa finita',
    gameOverText: 'Hai percorso {distance} m. Pronto per una nuova corsa?',
    start: 'Inizia a correre',
    retry: 'Riprova',
    jump: 'SALTA',
    keyboardHint: 'PREMI SPAZIO PER SALTARE',
    touchHint: 'TOCCA SALTA PER EVITARE BLOCCHI E VORAGINI',
    back: 'Tutti i giochi',
    canvasLabel: 'Gioco di corsa infinita. Il cubo corre da solo; salta blocchi e voragini.',
  },
} as const;

@Component({
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-runner-game',
  templateUrl: './runner-game.html',
  styleUrl: './runner-game.css',
  host: {
    '(window:keydown)': 'handleWindowKeydown($event)',
  },
})
export class RunnerGameComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly storage = this.getStorage();

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  protected readonly copy = computed(() => runnerCopy[this.language()]);
  protected readonly phase = signal<RunnerPhase>('ready');
  protected readonly distance = signal(0);
  protected readonly bestDistance = signal(this.loadBestDistance());
  protected readonly mobileInput = window.matchMedia('(pointer: coarse)').matches;

  private animationFrame: number | undefined;
  private lastFrameTime = 0;
  private distanceTravelled = 0;
  private nextObstacleDistance = 0;
  private obstacles: Obstacle[] = [];
  private playerHeight = 0;
  private playerVelocity = 0;
  private onGround = true;

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAnimation());
  }

  protected startRun(): void {
    this.stopAnimation();
    this.distanceTravelled = 0;
    this.distance.set(0);
    this.nextObstacleDistance = 0;
    this.obstacles = [];
    this.playerHeight = 0;
    this.playerVelocity = 0;
    this.onGround = true;
    this.phase.set('running');
    this.lastFrameTime = performance.now();
    this.canvasRef()?.nativeElement.focus({ preventScroll: true });
    this.drawFrame();
    this.scheduleFrame();
  }

  protected jump(): void {
    if (this.phase() !== 'running' || !this.onGround) {
      return;
    }

    this.playerVelocity = 650;
    this.onGround = false;
  }

  protected handleWindowKeydown(event: KeyboardEvent): void {
    if (event.code !== 'Space' || this.phase() !== 'running' || event.repeat) {
      return;
    }

    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, textarea, select, [role="button"]')
    ) {
      return;
    }

    event.preventDefault();
    this.jump();
  }

  private readonly animate = (time: number): void => {
    this.animationFrame = undefined;
    if (this.phase() !== 'running') {
      return;
    }

    const delta = Math.min((time - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = time;
    const speed = this.runSpeed();
    this.distanceTravelled += speed * delta;
    const score = Math.floor(this.distanceTravelled / 10);
    if (score !== this.distance()) {
      this.distance.set(score);
    }

    const canvas = this.canvasRef()?.nativeElement;
    const width = canvas?.getBoundingClientRect().width ?? 800;
    this.updateObstacles(width, speed * delta);
    if (this.updatePlayer(delta, width)) {
      this.finishRun();
      return;
    }

    this.drawFrame();
    this.scheduleFrame();
  };

  private updateObstacles(width: number, travel: number): void {
    this.obstacles = this.obstacles
      .map((obstacle) => ({ ...obstacle, x: obstacle.x - travel }))
      .filter((obstacle) => obstacle.x + obstacle.width > -10);

    if (this.distanceTravelled < this.nextObstacleDistance) {
      return;
    }

    const kind: ObstacleKind = Math.random() < 0.32 ? 'gap' : 'block';
    this.obstacles.push({
      kind,
      x: width + 30,
      width: kind === 'gap' ? 100 + Math.random() * 22 : 36 + Math.random() * 14,
      height: kind === 'block' ? 42 + Math.random() * 16 : 0,
    });
    this.nextObstacleDistance = this.distanceTravelled + 480 + Math.random() * 100;
  }

  private updatePlayer(delta: number, width: number): boolean {
    const size = 36;
    const playerX = width * 0.2;
    if (!this.onGround) {
      this.playerHeight += this.playerVelocity * delta;
      this.playerVelocity -= 1_700 * delta;
      if (this.playerHeight <= 0) {
        this.playerHeight = 0;
        this.playerVelocity = 0;
        this.onGround = true;
      }
    }

    const inGap = this.obstacles.some(
      (obstacle) =>
        obstacle.kind === 'gap' &&
        playerX + size > obstacle.x &&
        playerX < obstacle.x + obstacle.width,
    );
    if (this.onGround && inGap) {
      return true;
    }

    return this.obstacles.some(
      (obstacle) =>
        obstacle.kind === 'block' &&
        playerX + size > obstacle.x &&
        playerX < obstacle.x + obstacle.width &&
        this.playerHeight < obstacle.height,
    );
  }

  private drawFrame(): void {
    const canvas = this.canvasRef()?.nativeElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    if (!width || !height) {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const palette =
      this.theme() === 'dark'
        ? { sky: '#0a111c', grid: '#203448', ground: '#152637', accent: '#67e8f9', block: '#fb7185' }
        : { sky: '#b8c2cc', grid: '#91a0ad', ground: '#7e8d9b', accent: '#005c6b', block: '#a02648' };
    const groundY = height - 48;

    context.fillStyle = palette.sky;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = palette.grid;
    context.globalAlpha = this.theme() === 'dark' ? 0.58 : 0.42;
    context.lineWidth = 1;
    for (let x = 0; x < width; x += 42) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, groundY);
      context.stroke();
    }
    for (let y = 28; y < groundY; y += 42) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    context.globalAlpha = 1;

    const gaps = this.obstacles
      .filter((obstacle) => obstacle.kind === 'gap')
      .sort((left, right) => left.x - right.x);
    let segmentStart = 0;
    context.fillStyle = palette.ground;
    for (const gap of gaps) {
      const gapStart = Math.max(segmentStart, gap.x);
      if (gapStart > segmentStart) {
        context.fillRect(segmentStart, groundY, gapStart - segmentStart, height - groundY);
        context.fillRect(segmentStart, groundY, gapStart - segmentStart, 3);
      }
      segmentStart = Math.max(segmentStart, gap.x + gap.width);
    }
    if (segmentStart < width) {
      context.fillRect(segmentStart, groundY, width - segmentStart, height - groundY);
      context.fillRect(segmentStart, groundY, width - segmentStart, 3);
    }

    for (const gap of gaps) {
      context.fillStyle = this.theme() === 'dark' ? '#050910' : '#596775';
      context.fillRect(gap.x, groundY, gap.width, height - groundY);
      context.strokeStyle = palette.block;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(gap.x, groundY);
      context.lineTo(gap.x + 8, groundY + 10);
      context.moveTo(gap.x + gap.width, groundY);
      context.lineTo(gap.x + gap.width - 8, groundY + 10);
      context.stroke();
    }

    for (const obstacle of this.obstacles) {
      if (obstacle.kind !== 'block') {
        continue;
      }
      const blockY = groundY - obstacle.height;
      context.shadowColor = palette.block;
      context.shadowBlur = 14;
      context.fillStyle = this.theme() === 'dark' ? '#3d1c30' : '#84364f';
      context.fillRect(obstacle.x, blockY, obstacle.width, obstacle.height);
      context.shadowBlur = 0;
      context.strokeStyle = palette.block;
      context.lineWidth = 2;
      context.strokeRect(obstacle.x + 1, blockY + 1, obstacle.width - 2, obstacle.height - 2);
      context.fillStyle = palette.block;
      context.fillRect(obstacle.x + 8, blockY + 8, 4, 4);
    }

    const playerSize = 36;
    const playerX = width * 0.2;
    const playerY = groundY - playerSize - this.playerHeight;
    context.save();
    context.translate(playerX + playerSize / 2, playerY + playerSize / 2);
    if (this.onGround && this.phase() === 'running') {
      context.rotate(Math.sin(this.distanceTravelled / 12) * 0.045);
    }
    context.shadowColor = palette.accent;
    context.shadowBlur = 18;
    context.fillStyle = this.theme() === 'dark' ? '#123548' : '#e1eaed';
    context.fillRect(-playerSize / 2, -playerSize / 2, playerSize, playerSize);
    context.shadowBlur = 0;
    context.strokeStyle = palette.accent;
    context.lineWidth = 2;
    context.strokeRect(-playerSize / 2 + 1, -playerSize / 2 + 1, playerSize - 2, playerSize - 2);
    context.fillStyle = palette.accent;
    context.fillRect(2, -7, 5, 5);
    context.restore();

    context.fillStyle = palette.accent;
    context.globalAlpha = 0.42;
    context.fillRect(14, groundY + 19, width - 28, 1);
    context.globalAlpha = 1;
  }

  private finishRun(): void {
    this.phase.set('over');
    this.bestDistance.set(Math.max(this.bestDistance(), this.distance()));
    this.saveBestDistance(this.bestDistance());
    this.drawFrame();
  }

  private runSpeed(): number {
    return Math.min(420, 290 + this.distanceTravelled / 100);
  }

  private scheduleFrame(): void {
    if (this.phase() === 'running') {
      this.animationFrame = window.requestAnimationFrame(this.animate);
    }
  }

  private stopAnimation(): void {
    if (this.animationFrame !== undefined) {
      window.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = undefined;
    }
  }

  private getStorage(): Storage | null {
    try {
      return window.localStorage;
    } catch (error) {
      console.warn('Local storage is unavailable; runner record will not persist.', error);
      return null;
    }
  }

  private loadBestDistance(): number {
    const record = Number(this.storage?.getItem('neon-runner-best') ?? 0);
    return Number.isFinite(record) ? Math.max(0, record) : 0;
  }

  private saveBestDistance(distance: number): void {
    try {
      this.storage?.setItem('neon-runner-best', String(distance));
    } catch (error) {
      console.warn('Could not save the runner record.', error);
    }
  }
}
