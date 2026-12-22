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
type PacmanPhase = 'ready' | 'playing' | 'won' | 'over';
type Direction = 'up' | 'down' | 'left' | 'right';

interface MazeCell {
  wall: boolean;
  pellet: boolean;
  powerPellet: boolean;
}

interface Ghost {
  x: number;
  y: number;
  startX: number;
  startY: number;
  direction: Direction;
  color: string;
  moveTimer: number;
}

const pacmanCopy = {
  en: {
    eyebrow: 'NEON ARCADE / MAZE CHASE',
    title: 'Pac-Man',
    score: 'SCORE',
    dots: 'DOTS LEFT',
    lives: 'LIVES',
    best: 'BEST',
    ready: 'READY',
    playing: 'MAZE IN PROGRESS',
    won: 'MAZE CLEARED',
    over: 'GAME OVER',
    readyTitle: 'Ready to chase?',
    readyText: 'Collect every dot, grab power pellets, and stay ahead of the ghosts.',
    wonTitle: 'Maze cleared!',
    wonText: 'You collected every dot. A perfect run!',
    overTitle: 'The ghosts got you.',
    overText: 'Final score: {score}. Ready for another round?',
    start: 'Start game',
    retry: 'Play again',
    back: 'All games',
    keyHint: 'MOVE: ARROW KEYS OR WASD',
    touchHint: 'USE THE DIRECTION PAD TO MOVE',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    controlsLabel: 'Pac-Man movement controls',
    canvasLabel: 'Pac-Man maze. Collect dots, eat power pellets, and avoid the ghosts.',
  },
  it: {
    eyebrow: 'NEON ARCADE / LABIRINTO',
    title: 'Pac-Man',
    score: 'PUNTI',
    dots: 'PUNTINI',
    lives: 'VITE',
    best: 'RECORD',
    ready: 'PRONTO',
    playing: 'LABIRINTO IN CORSO',
    won: 'LABIRINTO COMPLETATO',
    over: 'PARTITA FINITA',
    readyTitle: 'Pronto a inseguire?',
    readyText: 'Raccogli tutti i puntini, prendi le pillole e sfuggi ai fantasmi.',
    wonTitle: 'Labirinto completato!',
    wonText: 'Hai raccolto tutti i puntini. Partita perfetta!',
    overTitle: 'I fantasmi ti hanno preso.',
    overText: 'Punteggio finale: {score}. Pronto per un altro giro?',
    start: 'Inizia la partita',
    retry: 'Gioca ancora',
    back: 'Tutti i giochi',
    keyHint: 'MUOVITI: FRECCE O WASD',
    touchHint: 'USA LA LEVETTA DIREZIONALE PER MUOVERTI',
    moveUp: 'Muovi in alto',
    moveDown: 'Muovi in basso',
    moveLeft: 'Muovi a sinistra',
    moveRight: 'Muovi a destra',
    controlsLabel: 'Comandi di movimento di Pac-Man',
    canvasLabel: 'Labirinto di Pac-Man. Raccogli i puntini, mangia le pillole ed evita i fantasmi.',
  },
} as const;

const columns = 19;
const rows = 17;
const playerStart = { x: 9, y: 15 };
const ghostStarts = [
  { x: 8, y: 8 },
  { x: 9, y: 8 },
  { x: 10, y: 8 },
  { x: 9, y: 9 },
];
const directions: Direction[] = ['up', 'down', 'left', 'right'];
const directionDelta: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const oppositeDirection: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

@Component({
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-pacman',
  templateUrl: './pacman.html',
  styleUrl: './pacman.css',
  host: {
    '(window:keydown)': 'handleKeyDown($event)',
    '(window:keyup)': 'handleKeyUp($event)',
    '(window:blur)': 'clearControls()',
  },
})
export class PacmanComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly storage = this.getStorage();

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  protected readonly copy = computed(() => pacmanCopy[this.language()]);
  protected readonly phase = signal<PacmanPhase>('ready');
  protected readonly score = signal(0);
  protected readonly dotsLeft = signal(0);
  protected readonly lives = signal(3);
  protected readonly bestScore = signal(this.loadBestScore());
  protected readonly touchInput = window.matchMedia('(pointer: coarse)').matches;

  private animationFrame: number | undefined;
  private lastFrameTime = 0;
  private moveAccumulator = 0;
  private frightTimer = 0;
  private invulnerableTimer = 0;
  private playerX = playerStart.x;
  private playerY = playerStart.y;
  private direction: Direction | null = null;
  private queuedDirection: Direction | null = null;
  private readonly heldKeys = new Set<string>();
  private readonly heldControls = new Set<Direction>();
  private maze: MazeCell[][] = [];
  private ghosts: Ghost[] = [];

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAnimation());
  }

  protected startGame(): void {
    this.stopAnimation();
    this.score.set(0);
    this.lives.set(3);
    this.startMaze();
  }

  protected startMaze(): void {
    this.maze = this.createMaze();
    this.playerX = playerStart.x;
    this.playerY = playerStart.y;
    this.direction = null;
    this.queuedDirection = null;
    this.moveAccumulator = 0;
    this.frightTimer = 0;
    this.invulnerableTimer = 0;
    this.heldKeys.clear();
    this.heldControls.clear();
    this.resetGhosts();

    const powerPellets = [
      [1, 1],
      [columns - 2, 1],
      [1, rows - 2],
      [columns - 2, rows - 2],
    ];
    for (const [x, y] of powerPellets) {
      const cell = this.maze[y][x];
      cell.pellet = true;
      cell.powerPellet = true;
    }

    const playerCell = this.maze[this.playerY][this.playerX];
    playerCell.pellet = false;
    for (const ghost of this.ghosts) {
      this.maze[ghost.y][ghost.x].pellet = false;
    }
    this.dotsLeft.set(
      this.maze.flat().reduce((count, cell) => count + Number(cell.pellet), 0),
    );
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
    const direction = this.directionForKey(key);
    if (!direction) {
      return;
    }
    event.preventDefault();
    this.heldKeys.add(key);
    this.queuedDirection = direction;
  }

  protected handleKeyUp(event: KeyboardEvent): void {
    this.heldKeys.delete(event.key.toLowerCase());
  }

  protected onDirectionDown(direction: Direction, event: PointerEvent): void {
    event.preventDefault();
    this.heldControls.add(direction);
    this.queuedDirection = direction;
    (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
  }

  protected onDirectionUp(direction: Direction): void {
    this.heldControls.delete(direction);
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
    this.moveAccumulator += delta;
    this.frightTimer = Math.max(0, this.frightTimer - delta);
    this.invulnerableTimer = Math.max(0, this.invulnerableTimer - delta);

    while (this.moveAccumulator >= 0.14 && this.phase() === 'playing') {
      this.moveAccumulator -= 0.14;
      this.movePlayer();
    }

    for (const ghost of this.ghosts) {
      ghost.moveTimer += delta;
      if (ghost.moveTimer >= Math.max(0.19, 0.34 - this.score() / 12000)) {
        ghost.moveTimer = 0;
        this.moveGhost(ghost);
      }
    }

    if (this.invulnerableTimer === 0) {
      this.resolveGhostCollisions();
    }
    if (this.phase() === 'playing' && this.dotsLeft() === 0) {
      this.finish('won');
    }
  }

  private movePlayer(): void {
    const activeTouchDirection = directions.find((direction) => this.heldControls.has(direction));
    const activeKeyDirection = Array.from(this.heldKeys)
      .map((key) => this.directionForKey(key))
      .find((direction): direction is Direction => direction !== null);
    this.queuedDirection = activeTouchDirection ?? activeKeyDirection ?? this.queuedDirection;

    if (this.queuedDirection && this.canMove(this.playerX, this.playerY, this.queuedDirection)) {
      this.direction = this.queuedDirection;
    }
    if (this.direction && this.canMove(this.playerX, this.playerY, this.direction)) {
      const delta = directionDelta[this.direction];
      this.playerX += delta.x;
      this.playerY += delta.y;
      this.collectPellet();
    } else {
      this.direction = null;
    }
  }

  private moveGhost(ghost: Ghost): void {
    const possibleDirections = directions.filter((direction) =>
      this.canMove(ghost.x, ghost.y, direction),
    );
    const choices =
      possibleDirections.length > 1
        ? possibleDirections.filter((direction) => direction !== oppositeDirection[ghost.direction])
        : possibleDirections;
    if (choices.length === 0) {
      return;
    }

    let nextDirection = choices[Math.floor(Math.random() * choices.length)];
    if (Math.random() < 0.58) {
      nextDirection = choices.reduce((best, candidate) => {
        const bestDistance =
          Math.abs(ghost.x + directionDelta[best].x - this.playerX) +
          Math.abs(ghost.y + directionDelta[best].y - this.playerY);
        const candidateDistance =
          Math.abs(ghost.x + directionDelta[candidate].x - this.playerX) +
          Math.abs(ghost.y + directionDelta[candidate].y - this.playerY);
        return this.frightTimer > 0
          ? candidateDistance > bestDistance
            ? candidate
            : best
          : candidateDistance < bestDistance
            ? candidate
            : best;
      }, nextDirection);
    }

    ghost.direction = nextDirection;
    ghost.x += directionDelta[nextDirection].x;
    ghost.y += directionDelta[nextDirection].y;
  }

  private collectPellet(): void {
    const cell = this.maze[this.playerY][this.playerX];
    if (!cell.pellet) {
      return;
    }

    cell.pellet = false;
    this.dotsLeft.update((dots) => dots - 1);
    this.score.update((score) => score + (cell.powerPellet ? 50 : 10));
    if (cell.powerPellet) {
      this.frightTimer = 7;
    }
    this.updateBestScore();
  }

  private resolveGhostCollisions(): void {
    for (const ghost of this.ghosts) {
      if (ghost.x !== this.playerX || ghost.y !== this.playerY) {
        continue;
      }

      if (this.frightTimer > 0) {
        this.score.update((score) => score + 200);
        ghost.x = ghost.startX;
        ghost.y = ghost.startY;
        ghost.moveTimer = 0;
        this.updateBestScore();
        continue;
      }

      this.lives.update((lives) => lives - 1);
      if (this.lives() === 0) {
        this.finish('over');
        return;
      }

      this.playerX = playerStart.x;
      this.playerY = playerStart.y;
      this.direction = null;
      this.queuedDirection = null;
      this.resetGhosts();
      this.invulnerableTimer = 1.5;
      return;
    }
  }

  private createMaze(): MazeCell[][] {
    const maze = Array.from({ length: rows }, (_, y) =>
      Array.from({ length: columns }, (_, x) => {
        const wall = x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
        return { wall, pellet: !wall, powerPellet: false };
      }),
    );
    const horizontalWalls = [
      { y: 3, from: 2, to: 6 },
      { y: 3, from: 12, to: 16 },
      { y: 5, from: 4, to: 8 },
      { y: 5, from: 10, to: 14 },
      { y: 7, from: 4, to: 8 },
      { y: 7, from: 10, to: 14 },
      { y: 9, from: 4, to: 8 },
      { y: 9, from: 10, to: 14 },
      { y: 11, from: 2, to: 6 },
      { y: 11, from: 12, to: 16 },
      { y: 13, from: 4, to: 8 },
      { y: 13, from: 10, to: 14 },
    ];

    for (const wall of horizontalWalls) {
      for (let x = wall.from; x <= wall.to; x += 1) {
        maze[wall.y][x].wall = true;
        maze[wall.y][x].pellet = false;
      }
    }

    return maze;
  }

  private resetGhosts(): void {
    const colors = ['#fb7185', '#38bdf8', '#f472b6', '#fb923c'];
    this.ghosts = ghostStarts.map((start, index) => ({
      ...start,
      startX: start.x,
      startY: start.y,
      direction: 'left',
      color: colors[index],
      moveTimer: 0,
    }));
  }

  private canMove(x: number, y: number, direction: Direction): boolean {
    const delta = directionDelta[direction];
    const nextX = x + delta.x;
    const nextY = y + delta.y;
    return !this.maze[nextY]?.[nextX]?.wall;
  }

  private directionForKey(key: string): Direction | null {
    const keys: Record<string, Direction> = {
      arrowup: 'up',
      w: 'up',
      arrowdown: 'down',
      s: 'down',
      arrowleft: 'left',
      a: 'left',
      arrowright: 'right',
      d: 'right',
    };
    return keys[key] ?? null;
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
    if (!width || !height || this.maze.length === 0) {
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

    const cellSize = Math.min(width / columns, height / rows);
    const offsetX = (width - cellSize * columns) / 2;
    const offsetY = (height - cellSize * rows) / 2;
    const light = this.theme() === 'light';
    context.fillStyle = light ? '#aeb9c4' : '#07101b';
    context.fillRect(0, 0, width, height);

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const cell = this.maze[y][x];
        const cellX = offsetX + x * cellSize;
        const cellY = offsetY + y * cellSize;
        if (cell.wall) {
          context.fillStyle = light ? '#435d73' : '#103652';
          context.fillRect(cellX + 1, cellY + 1, cellSize - 2, cellSize - 2);
          context.strokeStyle = light ? '#005c6b' : '#177a9d';
          context.lineWidth = 1;
          context.strokeRect(cellX + 1.5, cellY + 1.5, cellSize - 3, cellSize - 3);
        } else if (cell.pellet) {
          context.beginPath();
          context.fillStyle = cell.powerPellet
            ? (light ? '#9a3412' : '#facc15')
            : (light ? '#34485c' : '#dbeafe');
          context.arc(
            cellX + cellSize / 2,
            cellY + cellSize / 2,
            cell.powerPellet ? cellSize * 0.22 : cellSize * 0.09,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
    }

    for (const ghost of this.ghosts) {
      this.drawGhost(context, ghost, offsetX, offsetY, cellSize);
    }
    this.drawPlayer(context, offsetX, offsetY, cellSize, time, light);
  }

  private drawPlayer(
    context: CanvasRenderingContext2D,
    offsetX: number,
    offsetY: number,
    cellSize: number,
    time: number,
    light: boolean,
  ): void {
    const centerX = offsetX + (this.playerX + 0.5) * cellSize;
    const centerY = offsetY + (this.playerY + 0.5) * cellSize;
    const angle: Record<Direction, number> = {
      right: 0,
      down: Math.PI / 2,
      left: Math.PI,
      up: -Math.PI / 2,
    };
    const facing = this.direction ? angle[this.direction] : 0;
    const mouth = 0.12 + Math.abs(Math.sin(time / 110)) * 0.28;

    context.beginPath();
    context.fillStyle = light ? '#a16207' : '#facc15';
    context.moveTo(centerX, centerY);
    context.arc(
      centerX,
      centerY,
      cellSize * 0.42,
      facing + mouth,
      facing + Math.PI * 2 - mouth,
    );
    context.closePath();
    context.fill();
  }

  private drawGhost(
    context: CanvasRenderingContext2D,
    ghost: Ghost,
    offsetX: number,
    offsetY: number,
    cellSize: number,
  ): void {
    const centerX = offsetX + (ghost.x + 0.5) * cellSize;
    const centerY = offsetY + (ghost.y + 0.5) * cellSize;
    const radius = cellSize * 0.38;
    context.beginPath();
    context.fillStyle = this.frightTimer > 0 ? '#2563eb' : ghost.color;
    context.arc(centerX, centerY, radius, Math.PI, 0);
    context.lineTo(centerX + radius, centerY + radius);
    context.lineTo(centerX + radius * 0.4, centerY + radius * 0.7);
    context.lineTo(centerX, centerY + radius);
    context.lineTo(centerX - radius * 0.4, centerY + radius * 0.7);
    context.lineTo(centerX - radius, centerY + radius);
    context.closePath();
    context.fill();

    context.fillStyle = '#fff';
    context.beginPath();
    context.ellipse(centerX - radius * 0.36, centerY - radius * 0.1, radius * 0.18, radius * 0.24, 0, 0, Math.PI * 2);
    context.ellipse(centerX + radius * 0.36, centerY - radius * 0.1, radius * 0.18, radius * 0.24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#0f172a';
    context.beginPath();
    context.arc(centerX - radius * 0.32, centerY - radius * 0.05, radius * 0.08, 0, Math.PI * 2);
    context.arc(centerX + radius * 0.4, centerY - radius * 0.05, radius * 0.08, 0, Math.PI * 2);
    context.fill();
  }

  private finish(phase: 'won' | 'over'): void {
    this.phase.set(phase);
    this.stopAnimation();
    this.drawFrame();
  }

  private updateBestScore(): void {
    if (this.score() > this.bestScore()) {
      this.bestScore.set(this.score());
      this.saveBestScore(this.score());
    }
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
      console.warn('Local storage is unavailable; Pac-Man record will not persist.', error);
      return null;
    }
  }

  private loadBestScore(): number {
    const best = Number(this.storage?.getItem('pacman-best') ?? 0);
    return Number.isFinite(best) ? Math.max(0, best) : 0;
  }

  private saveBestScore(score: number): void {
    try {
      this.storage?.setItem('pacman-best', String(score));
    } catch (error) {
      console.warn('Could not save the Pac-Man record.', error);
    }
  }
}
