import { Component, input, output } from '@angular/core';

type ButtonVariant = 'primary' | 'icon' | 'fire' | 'assistant' | 'compact';

@Component({
  selector: 'app-button',
  template: `
    <button
      [type]="type()"
      [disabled]="disabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-expanded]="ariaExpanded()"
      [attr.aria-controls]="ariaControls()"
      [class]="buttonClasses()"
      (click)="clicked.emit()"
    >
      <ng-content />
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    button {
      font: inherit;
    }
  `,
})
export class GameButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly ariaLabel = input<string | null>(null);
  readonly ariaExpanded = input<boolean | null>(null);
  readonly ariaControls = input<string | null>(null);
  readonly clicked = output<void>();

  protected buttonClasses(): string {
    const shared =
      'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-50';
    const variants: Record<ButtonVariant, string> = {
      primary:
        'bg-cyan-300 px-5 py-3 text-sm text-slate-950 shadow-[0_0_25px_rgba(34,211,238,0.2)] hover:bg-cyan-200 hover:shadow-[0_0_32px_rgba(34,211,238,0.32)] active:scale-[0.98]',
      icon: 'h-10 w-10 rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-300/40 hover:bg-cyan-300/10 hover:text-cyan-200',
      fire: 'h-16 min-w-32 rounded-full border border-rose-300/60 bg-rose-700 px-7 text-white shadow-[0_0_30px_rgba(244,63,94,0.38)] hover:bg-rose-600 active:scale-95',
      assistant:
        'h-14 w-14 rounded-full border border-cyan-200/50 bg-cyan-300 text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.38)] hover:bg-cyan-200',
      compact:
        'bg-cyan-300 px-2 py-2 text-xs text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.16)] hover:bg-cyan-200 active:scale-[0.98]',
    };

    return `${shared} ${variants[this.variant()]}`;
  }
}
