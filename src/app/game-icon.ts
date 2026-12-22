import { Component, input } from '@angular/core';

type IconName =
  | 'arrow'
  | 'arrow-left'
  | 'alien'
  | 'bot'
  | 'bolt'
  | 'check'
  | 'clock'
  | 'close'
  | 'crosshair'
  | 'moon'
  | 'maze'
  | 'pacman'
  | 'refresh'
  | 'send'
  | 'settings'
  | 'shield'
  | 'soldier'
  | 'sun'
  | 'target'
  | 'trophy';

@Component({
  selector: 'app-icon',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name()) {
        @case ('arrow') { <path d="M5 12h14m-6-6 6 6-6 6" /> }
        @case ('arrow-left') { <path d="M19 12H5m7 7-7-7 7-7" /> }
        @case ('alien') {
          <path d="M5 8h2V5h2v3h6V5h2v3h2v8h-3v-2h-4v2H8v-2H5V8Z" />
          <path d="M8 11h.01M16 11h.01M9 18v2m6-2v2" />
        }
        @case ('bot') {
          <rect x="4" y="7" width="16" height="13" rx="3" />
          <path d="M12 3v4m-4 5h.01M16 12h.01M9 16h6M2 12h2m16 0h2" />
        }
        @case ('bolt') { <path d="m13 2-3 8h7l-6 12 1-9H6l7-11Z" /> }
        @case ('check') { <path d="m5 12 4 4L19 6" /> }
        @case ('clock') { <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /> }
        @case ('close') { <path d="m18 6-12 12M6 6l12 12" /> }
        @case ('crosshair') {
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
        }
        @case ('moon') { <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" /> }
        @case ('maze') {
          <path d="M4 4h16v16H4zM8 4v5h4v4H8v3h8v4m4-8h-4V8h-4" />
        }
        @case ('pacman') {
          <path d="M20.3 14.1A8.8 8.8 0 1 1 19.9 9L12 12l8.3 2.1Z" fill="currentColor" stroke="none" />
          <circle cx="15" cy="7" r="1" fill="currentColor" stroke="none" />
        }
        @case ('soldier') {
          <circle cx="8" cy="6" r="3" />
          <path d="M3 19v-3a5 5 0 0 1 10 0v3H3Zm9-8h10m-3-3v6m-2-3v3" />
        }
        @case ('refresh') { <path d="M20 7v5h-5M4 17v-5h5M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /> }
        @case ('send') { <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" /> }
        @case ('settings') {
          <circle cx="12" cy="12" r="3" />
          <path transform="translate(-0.5 1)" d="m19.4 15 1.1 1.9-2 2-1.9-1.1a7 7 0 0 1-2 .8l-.6 2.1h-2.8l-.6-2.1a7 7 0 0 1-2-.8L6.7 19l-2-2L5.8 15a7 7 0 0 1-.8-2l-2.1-.6V9.6l2.1-.6a7 7 0 0 1 .8-2L4.7 5.1l2-2 1.9 1.1a7 7 0 0 1 2-.8l.6-2.1H14l.6 2.1a7 7 0 0 1 2 .8l1.9-1.1 2 2L19.4 7a7 7 0 0 1 .8 2l2.1.6v2.8l-2.1.6a7 7 0 0 1-.8 2Z" />
        }
        @case ('shield') { <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /> }
        @case ('sun') { <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /> }
        @case ('target') { <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 2v2m10 8h-2" /> }
        @case ('trophy') { <path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 7H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4" /> }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 1.2em;
      height: 1.2em;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
    }

    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class GameIconComponent {
  readonly name = input.required<IconName>();
}
