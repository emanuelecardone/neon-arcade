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
type InvadersPhase = 'ready' | 'playing' | 'cleared' | 'over';
type Control = 'left' | 'right' | 'fire';

interface Alien {
  x: number;
  y: number;
  row: number;
  alive: boolean;
}

interface Projectile {
  x: number;
  y: number;
  speed: number;
  hostile: boolean;
}

const invadersCopy = {
  en: {
    eyebrow: 'NEON ARCADE / CLASSIC',
    title: 'Space Invaders',
    score: 'SCORE',
    lives: 'LIVES',
    wave: 'WAVE',
    best: 'BEST',
    ready: 'READY',
    playing: 'INVADERS APPROACHING',
    cleared: 'WAVE CLEARED',
    over: 'GAME OVER',
    readyTitle: 'Defend the planet.',
    readyText: 'Destroy the incoming fleet before it reaches your ship.',
    clearedTitle: 'Wave cleared!',
    clearedText: 'The next wave is faster and more dangerous.',
    overTitle: 'The invasion continues.',
    overText: 'Your final score: {score}. Take another shot?',
    start: 'Start game',
    nextWave: 'Next wave',
    retry: 'Play again',
    back: 'All games',
    move: 'MOVE: ← → OR A / D',
    fire: 'FIRE: SPACE',
    touch: 'USE THE ARROW AND FIRE BUTTONS',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    fireLabel: 'Fire',
    canvasLabel: 'Space Invaders. Move the ship left and right and fire at the alien fleet.',
  },
  it: {
    eyebrow: 'NEON ARCADE / CLASSICO',
    title: 'Space Invaders',
    score: 'PUNTI',
    lives: 'VITE',
    wave: 'ONDATA',
    best: 'RECORD',
    ready: 'PRONTO',
    playing: 'INVASORI IN ARRIVO',
    cleared: 'ONDATA COMPLETATA',
    over: 'PARTITA FINITA',
    readyTitle: 'Difendi il pianeta.',
    readyText: 'Distruggi la flotta in arrivo prima che raggiunga la tua nave.',
    clearedTitle: 'Ondata completata!',
    clearedText: 'La prossima ondata sarà più veloce e pericolosa.',
    overTitle: 'L’invasione continua.',
    overText: 'Punteggio finale: {score}. Vuoi riprovare?',
    start: 'Inizia la partita',
    nextWave: 'Ondata successiva',
    retry: 'Gioca ancora',
    back: 'Tutti i giochi',
    move: 'MUOVI: ← → O A / D',
    fire: 'SPARA: SPAZIO',
    touch: 'USA LE FRECCE E IL PULSANTE SPARA',
    moveLeft: 'Muovi a sinistra',
    moveRight: 'Muovi a destra',
    fireLabel: 'Spara',
    canvasLabel: 'Space Invaders. Muovi la nave a destra e sinistra e spara alla flotta aliena.',
  },
} as const;

const alienSpeedReferenceWidth = 900;
const maxAlienDescents = 2;

@Component({
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-space-invaders',
  templateUrl: './space-invaders.html',
  styleUrl: './space-invaders.css',
  host: {
    '(window:keydown)': 'handleKeyDown($event)',
    '(window:keyup)': 'handleKeyUp($event)',
    '(window:blur)': 'clearControls()',
  },
})
export class SpaceInvadersComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly storage = this.getStorage();

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  protected readonly copy = computed(() => invadersCopy[this.language()]);
  protected readonly phase = signal<InvadersPhase>('ready');
  protected readonly score = signal(0);
  protected readonly lives = signal(3);
  protected readonly wave = signal(1);
  protected readonly bestScore = signal(this.loadBestScore());
  protected readonly touchInput = window.matchMedia('(pointer: coarse)').matches;

  private animationFrame: number | undefined;
  private lastFrameTime = 0;
  private playerX = 0;
  private alienDirection = 1;
  private alienSpeed = 34;
  private alienDescents = 0;
  private playerFireCooldown = 0;
  private enemyFireCooldown = 1;
  private playerHitCooldown = 0;
  private readonly heldKeys = new Set<string>();
  private readonly heldControls = new Set<Control>();
  private aliens: Alien[] = [];
  private projectiles: Projectile[] = [];

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAnimation());
  }

  protected startGame(): void {
    this.score.set(0);
    this.lives.set(3);
    this.wave.set(1);
    this.startWave();
  }

  protected startNextWave(): void {
    this.wave.update((wave) => wave + 1);
    this.startWave();
  }

  protected startWave(): void {
    this.stopAnimation();
    const { width } = this.getCanvasSize();
    this.playerX = width / 2;
    this.alienDirection = 1;
    this.alienSpeed = 34 + (this.wave() - 1) * 9;
    this.alienDescents = 0;
    this.playerFireCooldown = 0;
    this.enemyFireCooldown = 1;
    this.playerHitCooldown = 0;
    this.projectiles = [];
    this.createAliens(width);
    this.phase.set('playing');
    this.lastFrameTime = performance.now();
    this.canvasRef()?.nativeElement.focus({ preventScroll: true });
    this.drawFrame();
    this.scheduleFrame();
  }

  protected handleKeyDown(event: KeyboardEvent): void {
    if (this.phase() !== 'playing') {
      return;
    }

    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, textarea, select, [role="button"]')
    ) {
      return;
    }

    const key = event.key.toLowerCase();
    if (!['arrowleft', 'arrowright', 'a', 'd', ' '].includes(key)) {
      return;
    }

    event.preventDefault();
    this.heldKeys.add(key);
    if (key === ' ' && !event.repeat) {
      this.firePlayerBullet();
    }
  }

  protected handleKeyUp(event: KeyboardEvent): void {
    this.heldKeys.delete(event.key.toLowerCase());
  }

  protected clearControls(): void {
    this.heldKeys.clear();
    this.heldControls.clear();
  }

  protected onControlDown(control: Control, event: PointerEvent): void {
    event.preventDefault();
    this.heldControls.add(control);
    const button = event.currentTarget as HTMLButtonElement;
    button.setPointerCapture(event.pointerId);
    if (control === 'fire') {
      this.firePlayerBullet();
    }
  }

  protected onControlUp(control: Control): void {
    this.heldControls.delete(control);
  }

  private readonly animate = (time: number): void => {
    this.animationFrame = undefined;
    if (this.phase() !== 'playing') {
      return;
    }

    const delta = Math.min((time - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = time;
    this.update(delta);
    this.drawFrame();
    this.scheduleFrame();
  };

  private update(delta: number): void {
    const { width, height } = this.getCanvasSize();
    const movingLeft =
      this.heldKeys.has('arrowleft') || this.heldKeys.has('a') || this.heldControls.has('left');
    const movingRight =
      this.heldKeys.has('arrowright') || this.heldKeys.has('d') || this.heldControls.has('right');
    const firing = this.heldKeys.has(' ') || this.heldControls.has('fire');

    this.playerX = Math.max(
      24,
      Math.min(width - 24, this.playerX + (Number(movingRight) - Number(movingLeft)) * 330 * delta),
    );

    this.playerFireCooldown = Math.max(0, this.playerFireCooldown - delta);
    if (firing && this.playerFireCooldown === 0) {
      this.firePlayerBullet();
    }

    this.moveAliens(delta, width);
    if (this.phase() !== 'playing') {
      return;
    }

    this.enemyFireCooldown -= delta;
    if (this.enemyFireCooldown <= 0 && this.aliens.length > 0) {
      const livingAliens = this.aliens.filter((alien) => alien.alive);
      if (livingAliens.length > 0) {
        const shooter = livingAliens[Math.floor(Math.random() * livingAliens.length)];
        this.projectiles.push({
          x: shooter.x,
          y: shooter.y + 13,
          speed: 175 + this.wave() * 12,
          hostile: true,
        });
      }
      this.enemyFireCooldown = Math.max(0.42, 1.35 - this.wave() * 0.045) + Math.random() * 0.4;
    }

    for (const projectile of this.projectiles) {
      projectile.y += (projectile.hostile ? 1 : -1) * projectile.speed * delta;
    }

    this.resolveCollisions(height, delta);
    this.projectiles = this.projectiles.filter(
      (projectile) => projectile.y > -20 && projectile.y < height + 20,
    );

    if (this.aliens.some((alien) => alien.alive && alien.y >= height - 90)) {
      this.endGame();
    } else if (this.aliens.every((alien) => !alien.alive)) {
      this.phase.set('cleared');
      this.stopAnimation();
      this.drawFrame();
    }
  }

  private moveAliens(delta: number, width: number): void {
    const livingAliens = this.aliens.filter((alien) => alien.alive);
    if (livingAliens.length === 0) {
      return;
    }

    const leftEdge = Math.min(...livingAliens.map((alien) => alien.x)) - 14;
    const rightEdge = Math.max(...livingAliens.map((alien) => alien.x)) + 14;
    const horizontalRange = width - 36 - (rightEdge - leftEdge);
    const referenceRange =
      alienSpeedReferenceWidth -
      36 -
      ((rightEdge - leftEdge) * alienSpeedReferenceWidth) / width;
    const speed =
      this.alienSpeed * Math.max(0, horizontalRange) / Math.max(1, referenceRange);
    const nextLeft = leftEdge + this.alienDirection * speed * delta;
    const nextRight = rightEdge + this.alienDirection * speed * delta;

    if (nextLeft < 18 || nextRight > width - 18) {
      this.alienDirection *= -1;
      for (const alien of livingAliens) {
        alien.y += 15;
      }
      this.alienDescents += 1;
      if (this.alienDescents >= maxAlienDescents) {
        this.endGame();
      }
      return;
    }

    for (const alien of livingAliens) {
      alien.x += this.alienDirection * speed * delta;
    }
  }

  private resolveCollisions(height: number, delta: number): void {
    this.playerHitCooldown = Math.max(0, this.playerHitCooldown - delta);
    for (const projectile of this.projectiles) {
      if (!projectile.hostile) {
        const hit = this.aliens.find(
          (alien) =>
            alien.alive &&
            Math.abs(projectile.x - alien.x) < 14 &&
            Math.abs(projectile.y - alien.y) < 14,
        );
        if (hit) {
          hit.alive = false;
          projectile.y = -100;
          this.score.update((score) => score + 10);
          if (this.score() > this.bestScore()) {
            this.bestScore.set(this.score());
            this.saveBestScore(this.score());
          }
        }
      } else if (
        this.playerHitCooldown === 0 &&
        Math.abs(projectile.x - this.playerX) < 20 &&
        projectile.y >= height - 70 &&
        projectile.y < height - 35
      ) {
        projectile.y = height + 100;
        this.lives.update((lives) => lives - 1);
        this.playerHitCooldown = 1;
        if (this.lives() <= 0) {
          this.endGame();
          return;
        }
      }
    }
  }

  private firePlayerBullet(): void {
    if (this.playerFireCooldown > 0 || this.phase() !== 'playing') {
      return;
    }

    this.projectiles.push({
      x: this.playerX,
      y: this.getCanvasSize().height - 62,
      speed: 440,
      hostile: false,
    });
    this.playerFireCooldown = 0.28;
  }

  private createAliens(width: number): void {
    const columns = 9;
    const rows = 4;
    const spacing = width / 12;
    const firstX = width / 2 - ((columns - 1) * spacing) / 2;
    this.aliens = [];

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        this.aliens.push({
          x: firstX + column * spacing,
          y: 72 + row * 36,
          row,
          alive: true,
        });
      }
    }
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

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const light = this.theme() === 'light';
    const colors = light
      ? { sky: '#b8c2cc', grid: '#7d8d9c', ground: '#465b6b', player: '#005c6b' }
      : { sky: '#08111d', grid: '#1d3043', ground: '#67e8f9', player: '#67e8f9' };

    context.fillStyle = colors.sky;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = colors.grid;
    context.globalAlpha = 0.35;
    context.lineWidth = 1;
    for (let x = 20; x < width; x += 44) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }
    for (let y = 18; y < height; y += 44) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    context.globalAlpha = 1;

    for (const alien of this.aliens) {
      if (!alien.alive) {
        continue;
      }
      this.drawAlien(context, alien, light);
    }

    const playerY = height - 48;
    context.fillStyle = colors.player;
    context.shadowColor = colors.player;
    context.shadowBlur = 14;
    context.beginPath();
    context.moveTo(this.playerX, playerY - 18);
    context.lineTo(this.playerX - 18, playerY + 12);
    context.lineTo(this.playerX + 18, playerY + 12);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;

    for (const projectile of this.projectiles) {
      context.fillStyle = projectile.hostile ? '#fb7185' : colors.player;
      context.shadowColor = context.fillStyle;
      context.shadowBlur = 10;
      context.fillRect(projectile.x - 2, projectile.y - 7, 4, 14);
    }
    context.shadowBlur = 0;

    context.fillStyle = colors.ground;
    context.globalAlpha = 0.7;
    context.fillRect(18, height - 23, width - 36, 1);
    context.globalAlpha = 1;
  }

  private drawAlien(
    context: CanvasRenderingContext2D,
    alien: Alien,
    light: boolean,
  ): void {
    const colors = light
      ? ['#075985', '#6d28d9', '#9f1239', '#166534']
      : ['#67e8f9', '#a78bfa', '#fb7185', '#4ade80'];
    const color = colors[alien.row % colors.length];
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 9;
    context.save();
    context.translate(alien.x, alien.y);
    context.scale(0.92, 0.92);
    context.fillRect(-8, -7, 16, 13);
    context.fillRect(-12, -3, 4, 8);
    context.fillRect(8, -3, 4, 8);
    context.fillRect(-6, 6, 4, 5);
    context.fillRect(2, 6, 4, 5);
    context.shadowBlur = 0;
    context.fillStyle = light ? '#f8fafc' : '#08111d';
    context.fillRect(-5, -3, 3, 3);
    context.fillRect(2, -3, 3, 3);
    context.restore();
  }

  private endGame(): void {
    this.phase.set('over');
    this.stopAnimation();
    this.drawFrame();
  }

  private getCanvasSize(): { width: number; height: number } {
    const bounds = this.canvasRef()?.nativeElement.getBoundingClientRect();
    return {
      width: bounds?.width || 800,
      height: bounds?.height || 500,
    };
  }

  private scheduleFrame(): void {
    if (this.phase() === 'playing') {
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
      console.warn('Local storage is unavailable; Space Invaders record will not persist.', error);
      return null;
    }
  }

  private loadBestScore(): number {
    const best = Number(this.storage?.getItem('space-invaders-best') ?? 0);
    return Number.isFinite(best) ? Math.max(0, best) : 0;
  }

  private saveBestScore(score: number): void {
    try {
      this.storage?.setItem('space-invaders-best', String(score));
    } catch (error) {
      console.warn('Could not save the Space Invaders record.', error);
    }
  }
}
