# Arcade Games

A sci-fi arcade built with Angular standalone components and Tailwind CSS. Choose between six mini-games:

- **Target Protocol** — clear every target before time runs out to unlock the next of 100 increasingly challenging levels. Desktop uses mouse aim and click-to-fire; touch devices use the on-screen joystick and fire button.
- **Neon Runner** — keep the cube running and jump over blocks and gaps. Press Space on desktop or use the on-screen jump button on touch devices.
- **Space Invaders** — move with the arrow keys or A/D and fire with Space. Touch devices get on-screen movement and firing controls; clear successive waves to beat your best score.
- **Pac-Man** — navigate the maze with the arrow keys or WASD, collect all the dots, and dodge the ghosts. Touch devices get an on-screen direction pad.
- **Labyrinth** — solve 50 mazes of increasing size with WASD on desktop or the on-screen arrows on touch devices. There is no timer.
- **Run & Gun** — battle through 20 increasingly difficult side-scrolling levels with keyboard or touch movement and fire controls.

The interface supports English and Italian, follows the browser language on first visit (English fallback), and saves language, theme, unlocked game progress, runner record, and game scores in local storage.

## Run locally

Install dependencies with `npm install`. Run `npm start` to start the Angular app and the local assistant API together. Open `http://localhost:4200/`.

The Groq key must stay on the server and must not be added to the Angular bundle. For local development, copy `.env.example` to `.env.local` and set `GROQ_API_KEY`. The local API accepts chat-completion requests at `/api/api` and forwards them to Groq. For Vercel, configure `GROQ_API_KEY` in the project's environment variables; the `api/api.js` serverless function proxies `/api/api` to Groq.

For production, deploy the app and `api/api.js` to Vercel and set `GROQ_API_KEY` as a server-side Vercel environment variable. Never add the key to Angular environment files or client-side code.

## Checks

- `npm run build` — production build
- `npm test -- --watch=false` — unit tests
