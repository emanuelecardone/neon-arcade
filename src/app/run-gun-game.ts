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
type RunGunPhase = 'ready' | 'playing' | 'cleared' | 'over' | 'complete';
type Control = 'left' | 'right' | 'fire';

interface Enemy {
  x: number;
  y: number;
  health: number;
  speed: number;
}

interface Bullet {
  x: number;
  y: number;
}

const runGunCopy = {
  en: {
    eyebrow: 'NEON ARCADE / RUN & GUN',
    title: 'Run & Gun',
    level: 'LEVEL',
    kills: 'ENEMIES',
    lives: 'LIVES',
    unlocked: 'UNLOCKED',
    ready: 'READY',
    playing: 'HOSTILES INCOMING',
    cleared: 'MISSION CLEARED',
    over: 'MISSION FAILED',
    complete: 'CAMPAIGN CLEARED',
    readyTitle: 'Move out, soldier.',
    readyText: 'Defeat every enemy to clear the mission. Keep moving and keep firing.',
    clearedTitle: 'Mission complete!',
    clearedText: 'The next mission brings more enemies and tougher opposition.',
    overTitle: 'You were overrun.',
    overText: 'Mission {level} ended. Regroup and try again.',
    completeTitle: 'Campaign complete!',
    completeText: 'All 20 missions cleared. Ready to deploy again?',
    start: 'Start mission',
    next: 'Next mission',
    retry: 'Retry mission',
    restart: 'Start campaign again',
    back: 'All games',
    move: 'MOVE: A / D',
    fire: 'FIRE: SPACE',
    touch: 'USE THE ARROWS TO MOVE AND FIRE TO SHOOT',
    left: 'Move left',
    right: 'Move right',
    fireLabel: 'Fire',
    canvasLabel: 'Side-scrolling action game. Move left and right and fire at incoming enemies.',
  },
  it: {
    eyebrow: 'NEON ARCADE / RUN & GUN',
    title: 'Run & Gun',
    level: 'LIVELLO',
    kills: 'NEMICI',
    lives: 'VITE',
    unlocked: 'SBLOCCATO',
    ready: 'PRONTO',
    playing: 'NEMICI IN ARRIVO',
    cleared: 'MISSIONE COMPLETATA',
    over: 'MISSIONE FALLITA',
    complete: 'CAMPAGNA COMPLETATA',
    readyTitle: 'In marcia, soldato.',
    readyText: 'Elimina tutti i nemici per completare la missione. Muoviti e continua a sparare.',
    clearedTitle: 'Missione completata!',
    clearedText: 'La prossima missione avrà più nemici e avversari più resistenti.',
    overTitle: 'Sei stato sopraffatto.',
    overText: 'La missione {level} è finita. Riorganizzati e riprova.',
    completeTitle: 'Campagna completata!',
    completeText: 'Hai superato tutte e 20 le missioni. Pronto a ripartire?',
    start: 'Inizia la missione',
    next: 'Missione successiva',
    retry: 'Riprova la missione',
    restart: 'Ricomincia la campagna',
    back: 'Tutti i giochi',
    move: 'MUOVITI: A / D',
    fire: 'SPARA: SPAZIO',
    touch: 'USA LE FRECCE PER MUOVERTI E SPARA PER ATTACCARE',
    left: 'Muovi a sinistra',
    right: 'Muovi a destra',
    fireLabel: 'Spara',
    canvasLabel: 'Gioco d’azione a scorrimento. Muoviti a destra e sinistra e spara ai nemici.',
  },
} as const;

@Component({
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-run-gun-game',
  templateUrl: './run-gun-game.html',
  styleUrl: './run-gun-game.css',
  host: {
    '(window:keydown)': 'handleKeyDown($event)',
    '(window:keyup)': 'handleKeyUp($event)',
    '(window:blur)': 'clearControls()',
  },
})
export class RunGunGameComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly storage = this.getStorage();

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  protected readonly copy = computed(() => runGunCopy[this.language()]);
  protected readonly phase = signal<RunGunPhase>('ready');
  protected readonly level = signal(this.loadLevel());
  protected readonly highestLevel = signal(this.level());
  protected readonly kills = signal(0);
  protected readonly lives = signal(3);
  protected readonly targetKillCount = computed(() => 8 + Math.ceil(this.level() * 1.5));
  protected readonly touchInput = window.matchMedia('(pointer: coarse)').matches;

  private animationFrame: number | undefined;
  private lastFrameTime = 0;
  private spawnTimer = 0;
  private fireCooldown = 0;
  private hitCooldown = 0;
  private playerX = 0;
  private spawned = 0;
  private targetKills = 0;
  private backgroundOffset = 0;
  private readonly heldKeys = new Set<string>();
  private readonly heldControls = new Set<Control>();
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAnimation());
  }

  protected startCampaign(): void {
    this.level.set(1);
    this.lives.set(3);
    this.startLevel();
  }

  protected retryLevel(): void {
    this.lives.set(3);
    this.startLevel();
  }

  protected startLevel(): void {
    this.stopAnimation();
    const { width } = this.getCanvasSize();
    this.playerX = width * 0.18;
    this.kills.set(0);
    this.targetKills = this.targetKillCount();
    this.spawned = 0;
    this.spawnTimer = 0.4;
    this.fireCooldown = 0;
    this.hitCooldown = 0;
    this.enemies = [];
    this.bullets = [];
    this.heldKeys.clear();
    this.heldControls.clear();
    this.phase.set('playing');
    this.lastFrameTime = performance.now();
    this.canvasRef()?.nativeElement.focus({ preventScroll: true });
    this.drawFrame();
    this.scheduleFrame();
  }

  protected nextLevel(): void {
    if (this.level() >= 20) {
      return;
    }

    const next = this.level() + 1;
    this.level.set(next);
    this.highestLevel.set(Math.max(this.highestLevel(), next));
    try {
      window.localStorage.setItem('run-gun-level', String(next));
    } catch (error) {
      console.warn('Could not save the unlocked Run & Gun level.', error);
    }
    this.startLevel();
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
    if (!['a', 'd', 'arrowleft', 'arrowright', ' '].includes(key)) {
      return;
    }
    event.preventDefault();
    this.heldKeys.add(key);
    if (key === ' ' && !event.repeat) {
      this.fire();
    }
  }

  protected handleKeyUp(event: KeyboardEvent): void {
    this.heldKeys.delete(event.key.toLowerCase());
  }

  protected onControlDown(control: Control, event: PointerEvent): void {
    event.preventDefault();
    this.heldControls.add(control);
    (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
    if (control === 'fire') {
      this.fire();
    }
  }

  protected onControlUp(control: Control): void {
    this.heldControls.delete(control);
  }

  protected clearControls(): void {
    this.heldKeys.clear();
    this.heldControls.clear();
  }

  private readonly animate = (time: number): void => {
    this.animationFrame = undefined;
    if (this.phase() !== 'playing') {
      return;
    }

    const delta = Math.min((time - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = time;
    this.update(delta);
    this.drawFrame(time);
    this.scheduleFrame();
  };

  private update(delta: number): void {
    const { width, height } = this.getCanvasSize();
    const movingLeft =
      this.heldKeys.has('a') ||
      this.heldKeys.has('arrowleft') ||
      this.heldControls.has('left');
    const movingRight =
      this.heldKeys.has('d') ||
      this.heldKeys.has('arrowright') ||
      this.heldControls.has('right');
    const firing = this.heldKeys.has(' ') || this.heldControls.has('fire');

    this.playerX = Math.max(
      24,
      Math.min(width - 28, this.playerX + (Number(movingRight) - Number(movingLeft)) * 260 * delta),
    );
    this.backgroundOffset = (this.backgroundOffset + 70 * delta) % 80;
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.hitCooldown = Math.max(0, this.hitCooldown - delta);
    if (firing && this.fireCooldown === 0) {
      this.fire();
    }

    this.spawnTimer -= delta;
    if (this.spawned < this.targetKills && this.spawnTimer <= 0) {
      this.spawnEnemy(width, height);
      this.spawned += 1;
      this.spawnTimer = Math.max(0.58, 1.35 - this.level() * 0.035);
    }

    for (const enemy of this.enemies) {
      enemy.x -= enemy.speed * delta;
    }
    for (const bullet of this.bullets) {
      bullet.x += 560 * delta;
    }

    this.resolveCollisions(width);
    this.enemies = this.enemies.filter((enemy) => enemy.x > -40);
    this.bullets = this.bullets.filter((bullet) => bullet.x < width + 10);

    if (this.lives() <= 0) {
      this.finish('over');
    } else if (this.kills() >= this.targetKills && this.enemies.length === 0) {
      if (this.level() === 20) {
        this.finish('complete');
      } else {
        this.finish('cleared');
        this.highestLevel.set(Math.max(this.highestLevel(), this.level() + 1));
        try {
          window.localStorage.setItem('run-gun-level', String(this.highestLevel()));
        } catch (error) {
          console.warn('Could not save the unlocked Run & Gun level.', error);
        }
      }
    }
  }

  private spawnEnemy(width: number, height: number): void {
    this.enemies.push({
      x: width + 36,
      y: height - 51,
      health: 1 + Math.floor((this.level() - 1) / 7),
      speed: 48 + this.level() * 3.2 + Math.random() * 18,
    });
  }

  private fire(): void {
    if (this.phase() !== 'playing' || this.fireCooldown > 0) {
      return;
    }

    this.bullets.push({
      x: this.playerX + 24,
      y: this.getCanvasSize().height - 66,
    });
    this.fireCooldown = 0.22;
  }

  private resolveCollisions(width: number): void {
    for (const bullet of this.bullets) {
      const enemy = this.enemies.find(
        (candidate) =>
          Math.abs(candidate.x - bullet.x) < 22 &&
          Math.abs(candidate.y - bullet.y) < 28,
      );
      if (!enemy) {
        continue;
      }

      bullet.x = width + 100;
      enemy.health -= 1;
      if (enemy.health <= 0) {
        this.kills.update((kills) => kills + 1);
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.health > 0);

    if (this.hitCooldown > 0) {
      return;
    }
    const hit = this.enemies.find(
      (enemy) => Math.abs(enemy.x - this.playerX) < 35 || enemy.x < -40,
    );
    if (hit) {
      hit.x = -100;
      this.kills.update((kills) => kills + 1);
      this.lives.update((lives) => lives - 1);
      this.hitCooldown = 1;
    }
  }

  private drawFrame(time = 0): void {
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
    const groundY = height - 32;
    const accent = light ? '#8a4b08' : '#facc15';
    context.fillStyle = light ? '#aeb9c4' : '#07101b';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = light ? '#64748b' : '#203448';
    context.globalAlpha = 0.55;
    for (let x = -this.backgroundOffset; x < width; x += 80) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, groundY);
      context.stroke();
    }
    context.globalAlpha = 1;
    context.fillStyle = light ? '#52687b' : '#142a3b';
    context.fillRect(0, groundY, width, height - groundY);
    context.fillStyle = accent;
    context.fillRect(0, groundY, width, 2);

    for (const enemy of this.enemies) {
      this.drawEnemy(context, enemy, light);
    }
    for (const bullet of this.bullets) {
      context.fillStyle = accent;
      context.shadowColor = accent;
      context.shadowBlur = 9;
      context.fillRect(bullet.x, bullet.y - 2, 13, 4);
    }
    context.shadowBlur = 0;

    const playerY = groundY - 5;
    if (this.hitCooldown === 0 || Math.floor(time / 100) % 2 === 0) {
      this.drawPlayer(context, this.playerX, playerY, accent, light);
    }
  }

  private drawPlayer(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    accent: string,
    light: boolean,
  ): void {
    context.fillStyle = light ? '#164e63' : '#155e75';
    context.shadowColor = accent;
    context.shadowBlur = 12;
    context.fillRect(x - 9, y - 34, 20, 27);
    context.fillStyle = '#d6a77a';
    context.fillRect(x - 7, y - 47, 17, 15);
    context.fillStyle = light ? '#7f1d1d' : '#be123c';
    context.fillRect(x - 9, y - 50, 20, 7);
    context.fillStyle = light ? '#172434' : '#0f172a';
    context.fillRect(x - 8, y - 8, 7, 9);
    context.fillRect(x + 2, y - 8, 7, 9);
    context.fillStyle = accent;
    context.fillRect(x + 8, y - 29, 21, 5);
    context.shadowBlur = 0;
  }

  private drawEnemy(context: CanvasRenderingContext2D, enemy: Enemy, light: boolean): void {
    context.fillStyle = light ? '#9f1239' : '#e11d48';
    context.shadowColor = '#fb7185';
    context.shadowBlur = 8;
    context.fillRect(enemy.x - 12, enemy.y - 32, 24, 25);
    context.fillStyle = '#fecdd3';
    context.fillRect(enemy.x - 7, enemy.y - 27, 4, 4);
    context.fillRect(enemy.x + 3, enemy.y - 27, 4, 4);
    context.fillStyle = light ? '#334155' : '#1e293b';
    context.fillRect(enemy.x - 11, enemy.y - 7, 8, 8);
    context.fillRect(enemy.x + 3, enemy.y - 7, 8, 8);
    context.shadowBlur = 0;

    if (enemy.health > 1) {
      context.fillStyle = '#fb7185';
      context.fillRect(enemy.x - 13, enemy.y - 39, 26, 3);
      context.fillStyle = '#22c55e';
      context.fillRect(enemy.x - 12, enemy.y - 38, 24 * (enemy.health / this.enemyHealth()), 1);
    }
  }

  private enemyHealth(): number {
    return 1 + Math.floor((this.level() - 1) / 7);
  }

  private finish(phase: 'cleared' | 'over' | 'complete'): void {
    this.phase.set(phase);
    this.stopAnimation();
    this.drawFrame();
  }

  private getCanvasSize(): { width: number; height: number } {
    const bounds = this.canvasRef()?.nativeElement.getBoundingClientRect();
    return { width: bounds?.width || 800, height: bounds?.height || 420 };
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
      console.warn('Local storage is unavailable; Run & Gun progress will not persist.', error);
      return null;
    }
  }

  private loadLevel(): number {
    const saved = Number(this.storage?.getItem('run-gun-level') ?? 1);
    return Number.isFinite(saved) ? Math.min(20, Math.max(1, saved)) : 1;
  }
}
