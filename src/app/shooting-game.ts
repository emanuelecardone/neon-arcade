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
import { GameTargetComponent } from './game-target';

type Language = 'en' | 'it';
type Theme = 'dark' | 'light';
type GameState = 'ready' | 'playing' | 'success' | 'failed';

interface Target {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const shootingCopy = {
  en: {
    trainingSimulation: 'TACTICAL TRAINING SIMULATION',
    backToMenu: 'All games',
    title: 'Sharpen your aim',
    subtitle:
      'One hundred levels. One clear objective. Take aim and hit every target before time runs out.',
    game: 'Target shooting game',
    activeMission: 'ACTIVE MISSION',
    level: 'LEVEL',
    progress: 'PROGRESS',
    targets: 'TARGETS',
    timeLeft: 'TIME LEFT',
    shots: 'SHOTS',
    all: 'ALL',
    best: 'UNLOCKED',
    simulationReady: 'SIMULATION READY',
    readyTitle: 'Ready to take aim?',
    readyDescription: 'Clear every target before the countdown reaches zero.',
    startMission: 'Start mission',
    controlHint: 'MOUSE: AIM & CLICK TO SHOOT',
    mobileControlHint: 'JOYSTICK: AIM · BUTTON: FIRE',
    missionComplete: 'MISSION COMPLETE',
    cleared: 'CLEARED',
    successDescription: 'All targets neutralized. Your next challenge is ready.',
    nextLevel: 'Next level',
    playAgain: 'Play again',
    missionFailed: 'MISSION FAILED',
    timeExpired: 'Time ran out',
    failedDescription: 'The targets got away. Take a breath and try again.',
    retry: 'Retry level',
    joystick: 'Aim joystick',
    aimWithStick: 'AIM',
    fire: 'FIRE',
    allTargets: 'TARGETS TO CLEAR',
    levelDifficulty: 'DIFFICULTY',
    unlockedThrough: 'UNLOCKED THROUGH LEVEL',
    practiceNote: 'Training simulation · No real weapons or projectiles',
    progressLabel: 'Level progress',
    boardLabel: 'Shooting range. Move the pointer to aim and click to shoot.',
    mobileBoardLabel: 'Shooting range. Move the joystick to aim and use the fire button to shoot.',
    stateReady: 'STANDBY',
    statePlaying: 'LIVE',
    stateSuccess: 'CLEARED',
    stateFailed: 'EXPIRED',
  },
  it: {
    trainingSimulation: 'SIMULAZIONE DI ADDESTRAMENTO',
    backToMenu: 'Tutti i giochi',
    title: 'Affina la tua mira',
    subtitle:
      'Cento livelli. Un solo obiettivo. Prendi la mira e colpisci ogni bersaglio prima che scada il tempo.',
    game: 'Gioco di tiro ai bersagli',
    activeMission: 'MISSIONE ATTIVA',
    level: 'LIVELLO',
    progress: 'PROGRESSI',
    targets: 'BERSAGLI',
    timeLeft: 'TEMPO',
    shots: 'COLPI',
    all: 'TUTTI',
    best: 'SBLOCCATI',
    simulationReady: 'SIMULAZIONE PRONTA',
    readyTitle: 'Pronto a mirare?',
    readyDescription: 'Colpisci tutti i bersagli prima che il conto alla rovescia arrivi a zero.',
    startMission: 'Inizia missione',
    controlHint: 'MOUSE: MIRA E CLICCA PER SPARARE',
    mobileControlHint: 'LEVETTA: MIRA · PULSANTE: SPARA',
    missionComplete: 'MISSIONE COMPLETATA',
    cleared: 'SUPERATO',
    successDescription: 'Tutti i bersagli colpiti. La prossima sfida ti aspetta.',
    nextLevel: 'Livello successivo',
    playAgain: 'Gioca ancora',
    missionFailed: 'MISSIONE FALLITA',
    timeExpired: 'Tempo scaduto',
    failedDescription: 'I bersagli sono sfuggiti. Fai un respiro e riprova.',
    retry: 'Riprova il livello',
    joystick: 'Levetta per mirare',
    aimWithStick: 'MIRA',
    fire: 'SPARA',
    allTargets: 'BERSAGLI DA COLPIRE',
    levelDifficulty: 'DIFFICOLTÀ',
    unlockedThrough: 'LIVELLO SBLOCCATO',
    practiceNote: 'Simulazione di addestramento · Nessuna arma o proiettile reale',
    progressLabel: 'Progressi del livello',
    boardLabel: 'Poligono di tiro. Muovi il puntatore per mirare e clicca per sparare.',
    mobileBoardLabel:
      'Poligono di tiro. Muovi la levetta per mirare e usa il pulsante per sparare.',
    stateReady: 'IN ATTESA',
    statePlaying: 'ATTIVO',
    stateSuccess: 'SUPERATO',
    stateFailed: 'SCADUTO',
  },
} as const;

@Component({
  imports: [GameButtonComponent, GameIconComponent, GameTargetComponent],
  selector: 'app-shooting-game',
  templateUrl: './shooting-game.html',
  styleUrl: './shooting-game.css',
})
export class ShootingGameComponent {
  private readonly storage = this.getStorage();
  private readonly destroyRef = inject(DestroyRef);
  private readonly gameBoard = viewChild<ElementRef<HTMLDivElement>>('gameBoard');
  protected readonly mobileInput = window.matchMedia('(pointer: coarse)').matches;

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  private intervalId: number | undefined;
  private nextTargetId = 0;
  private joystickPointerId: number | null = null;
  private joystickFrameId: number | undefined;
  private joystickLastFrameTime: number | null = null;
  private joystickVector = { x: 0, y: 0 };

  protected readonly copy = computed(() => shootingCopy[this.language()]);
  protected readonly currentLevel = signal(this.loadLevel());
  protected readonly highestLevel = signal(this.currentLevel());
  protected readonly gameState = signal<GameState>('ready');
  protected readonly targets = signal<Target[]>([]);
  protected readonly totalTargets = signal(0);
  protected readonly shotsFired = signal(0);
  protected readonly remainingTime = signal(0);
  protected readonly reticle = signal({ x: 50, y: 50 });
  protected readonly targetsLeft = signal(0);
  protected readonly targetSize = signal(48);
  protected readonly joystickTransform = signal('translate(-50%, -50%)');

  protected readonly secondsLeft = computed(() => Math.ceil(this.remainingTime()));
  protected readonly progressPercent = computed(() => this.currentLevel());
  protected readonly progressLabel = computed(
    () => `${this.copy().progressLabel}: ${this.currentLevel()}%`,
  );
  protected readonly stateLabel = computed(() => {
    const labels: Record<GameState, string> = {
      ready: this.copy().stateReady,
      playing: this.copy().statePlaying,
      success: this.copy().stateSuccess,
      failed: this.copy().stateFailed,
    };
    return labels[this.gameState()];
  });
  protected readonly boardLabel = computed(() => {
    const instructions = this.mobileInput ? this.copy().mobileBoardLabel : this.copy().boardLabel;
    return this.gameState() === 'playing' ? instructions : `${instructions} ${this.stateLabel()}`;
  });
  protected readonly difficultyLabel = computed(() => {
    const level = this.currentLevel();
    if (level < 25) return this.language() === 'it' ? 'RECLUTA' : 'RECRUIT';
    if (level < 50) return this.language() === 'it' ? 'OPERATORE' : 'OPERATOR';
    if (level < 75) return this.language() === 'it' ? 'ESPERTO' : 'VETERAN';
    return this.language() === 'it' ? 'ÉLITE' : 'ELITE';
  });
  protected readonly coordinateLabel = computed(() => {
    const point = this.reticle();
    return {
      x: String(Math.round(point.x * 10)).padStart(3, '0'),
      y: String(Math.round(point.y * 10)).padStart(3, '0'),
    };
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopTimer());
  }

  protected handleBack(): void {
    this.stopTimer();
    this.back.emit();
  }

  protected startLevel(): void {
    this.stopTimer();
    const level = this.currentLevel();
    const targetCount = 3 + Math.floor((level - 1) / 5);
    const duration = Math.round((44 - level * 0.16) * 10) / 10;

    this.totalTargets.set(targetCount);
    this.targetsLeft.set(targetCount);
    this.shotsFired.set(0);
    this.remainingTime.set(duration);
    this.targetSize.set(Math.max(28, Math.round(54 - level * 0.25)));
    this.reticle.set({ x: 50, y: 50 });
    this.joystickVector = { x: 0, y: 0 };
    this.targets.set(this.createTargets(targetCount, level));
    this.gameState.set('playing');
    this.intervalId = window.setInterval(() => this.tick(), 100);
  }

  protected goToNextLevel(): void {
    if (this.currentLevel() >= 100) {
      return;
    }

    const nextLevel = this.currentLevel() + 1;
    this.currentLevel.set(nextLevel);
    this.highestLevel.set(Math.max(this.highestLevel(), nextLevel));
    this.savePreference('target-protocol-level', String(nextLevel));
    this.startLevel();
  }

  protected aim(event: PointerEvent): void {
    if (this.gameState() !== 'playing' || event.pointerType !== 'mouse') {
      return;
    }

    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.setReticle(
      ((event.clientX - bounds.left) / bounds.width) * 100,
      ((event.clientY - bounds.top) / bounds.height) * 100,
    );
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.gameState() === 'playing' && event.pointerType === 'mouse' && event.button === 0) {
      this.fireAt(event.clientX, event.clientY);
    }
  }

  protected handleBoardKey(event: KeyboardEvent): void {
    if (this.gameState() !== 'playing') {
      return;
    }

    const keyMoves: Record<string, { x: number; y: number }> = {
      ArrowUp: { x: 0, y: -3 },
      ArrowDown: { x: 0, y: 3 },
      ArrowLeft: { x: -3, y: 0 },
      ArrowRight: { x: 3, y: 0 },
    };
    const movement = keyMoves[event.key];
    if (movement) {
      event.preventDefault();
      this.setReticle(this.reticle().x + movement.x, this.reticle().y + movement.y);
    } else if (event.code === 'Space' || event.key === 'Enter') {
      event.preventDefault();
      this.shootAtReticle();
    }
  }

  protected shootAtReticle(): void {
    if (this.gameState() !== 'playing') {
      return;
    }

    const board = this.gameBoard()?.nativeElement;
    if (!board) {
      return;
    }

    const bounds = board.getBoundingClientRect();
    this.fireAt(
      bounds.left + (this.reticle().x / 100) * bounds.width,
      bounds.top + (this.reticle().y / 100) * bounds.height,
    );
  }

  protected onJoystickDown(event: PointerEvent): void {
    this.joystickPointerId = event.pointerId;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.onJoystickMove(event);
    this.joystickLastFrameTime = null;
    this.joystickFrameId = window.requestAnimationFrame((time) => this.updateJoystickAim(time));
  }

  protected onJoystickMove(event: PointerEvent): void {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    const pad = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const halfRange = Math.max(1, pad.width * 0.32);
    const rawX = (event.clientX - (pad.left + pad.width / 2)) / halfRange;
    const rawY = (event.clientY - (pad.top + pad.height / 2)) / halfRange;
    const magnitude = Math.hypot(rawX, rawY);
    const scale = magnitude > 1 ? 1 / magnitude : 1;
    const vector = { x: rawX * scale, y: rawY * scale };

    this.joystickVector = vector;
    this.joystickTransform.set(
      [
        'translate(calc(-50% + ',
        vector.x * halfRange,
        'px), calc(-50% + ',
        vector.y * halfRange,
        'px))',
      ].join(''),
    );
  }

  protected onJoystickUp(event: PointerEvent): void {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    this.stopJoystickAnimation();
    this.joystickTransform.set('translate(-50%, -50%)');
  }

  private tick(): void {
    if (this.gameState() !== 'playing') {
      return;
    }

    this.moveTargets();

    const nextTime = Math.max(0, Math.round((this.remainingTime() - 0.1) * 10) / 10);
    this.remainingTime.set(nextTime);
    if (nextTime === 0) {
      this.stopTimer();
      this.gameState.set('failed');
    }
  }

  private fireAt(clientX: number, clientY: number): void {
    const board = this.gameBoard()?.nativeElement;
    if (!board) {
      return;
    }

    const bounds = board.getBoundingClientRect();
    const hit = this.targets().find((target) => {
      const targetX = bounds.left + (target.x / 100) * bounds.width;
      const targetY = bounds.top + (target.y / 100) * bounds.height;
      const radius = this.targetSize() / 2 + 8;
      return Math.hypot(clientX - targetX, clientY - targetY) <= radius;
    });

    this.shotsFired.update((shots) => shots + 1);
    if (!hit) {
      return;
    }

    const remaining = this.targets().filter((target) => target.id !== hit.id);
    this.targets.set(remaining);
    this.targetsLeft.set(remaining.length);
    if (!remaining.length) {
      this.stopTimer();
      this.gameState.set('success');
    }
  }

  private setReticle(x: number, y: number): void {
    this.reticle.set({
      x: Math.max(2, Math.min(98, x)),
      y: Math.max(3, Math.min(97, y)),
    });
  }

  private createTargets(count: number, level: number): Target[] {
    return Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.7 + level * 0.012 + Math.random() * 0.5;
      return {
        id: this.nextTargetId++,
        x: 9 + Math.random() * 82,
        y: 12 + Math.random() * 76,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      };
    });
  }

  private moveTargets(): void {
    this.targets.update((targets) =>
      targets.map((target) => {
        let x = target.x + target.vx * 0.1;
        let y = target.y + target.vy * 0.1;
        let vx = target.vx;
        let vy = target.vy;

        if (x < 7 || x > 93) {
          vx = -vx;
          x = Math.max(7, Math.min(93, x));
        }
        if (y < 10 || y > 90) {
          vy = -vy;
          y = Math.max(10, Math.min(90, y));
        }

        return { ...target, x, y, vx, vy };
      }),
    );
  }

  private getStorage(): Storage | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  private loadLevel(): number {
    const stored = Number(this.storage?.getItem('target-protocol-level') ?? '1');
    return Number.isInteger(stored) ? Math.min(100, Math.max(1, stored)) : 1;
  }

  private savePreference(key: string, value: string): void {
    try {
      this.storage?.setItem(key, value);
    } catch {
      // ignore storage errors
    }
  }

  private stopTimer(): void {
    if (this.intervalId !== undefined) {
      window.clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    this.stopJoystickAnimation();
  }

  private updateJoystickAim(time: number): void {
    this.joystickFrameId = undefined;
    if (this.joystickPointerId === null || this.gameState() !== 'playing') {
      this.stopJoystickAnimation();
      return;
    }

    if (this.joystickLastFrameTime !== null) {
      const elapsed = Math.max(0, Math.min(32, time - this.joystickLastFrameTime));
      const point = this.reticle();
      this.setReticle(
        point.x + this.joystickVector.x * (elapsed / 100) * 2.4,
        point.y + this.joystickVector.y * (elapsed / 100) * 2.4,
      );
    }

    this.joystickLastFrameTime = time;
    this.joystickFrameId = window.requestAnimationFrame((nextTime) =>
      this.updateJoystickAim(nextTime),
    );
  }

  private stopJoystickAnimation(): void {
    if (this.joystickFrameId !== undefined) {
      window.cancelAnimationFrame(this.joystickFrameId);
      this.joystickFrameId = undefined;
    }
    this.joystickLastFrameTime = null;
  }
}
