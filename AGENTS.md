# AGENTS.md

P2P tic-tac-toe on GitHub Pages: Vite + React + TypeScript, PeerJS, no backend.
The spec is [Spec: P2P tic-tac-toe with friends (no backend) (#6)](https://github.com/lucasmelz-mindera/sdd-demo-india/issues/6). Read it, and the decision tickets it links, before you build a ticket.

## Commands
```sh
npm ci                     # install from the lockfile
npm run dev                # local dev server
npm test -- --run          # all tests, once
npm run lint -- --fix
npm run build              # tsc -b && vite build; must pass before a PR
```

## Project
```
src/games/tictactoe/   types, rules (applyAction), view, protocol (parseMessage): pure
src/room/              roomId (pure), RoomSession (React context for the host's room)
src/profile.ts         AVATARS, normalizeName: pure
src/net/               hostRoom, guestRoom: the only files that import peerjs
src/pages/             HomePage, CreateRoomPage, RoomPage
src/components/        ProfileForm, PlayersHeader, Board, StatusLine, Notice
.github/workflows/deploy.yml   Pages deploy on push to main
```

## Conventions
- Game logic is **pure**: modules in `src/games/`, `src/room/roomId.ts` and `src/profile.ts` import nothing from React, the DOM or `peerjs`. Write them test-first, with `*.test.ts` beside the module.
- The host is the **single source of truth**. Every state change goes through `applyAction(state, action, by)`; the guest only renders the `state` snapshots it receives.
- Every incoming PeerJS message passes through `parseMessage` before anything reads it.
- Peer: `import { Peer } from 'peerjs'` with default options. Connect with `{ reliable: true, serialization: 'json' }`.
- Routing: `HashRouter` from `react-router-dom@7`, with no `basename`. Vite's `base: '/sdd-demo-india/'` already handles the subpath; build links with `import.meta.env.BASE_URL`.
- Styling: one CSS module per component (`Board.module.css` beside `Board.tsx`).
- Networked or UI changes are verified by hand in two browsers (one hosting, one joining), following the manual check in the spec's Testing section. Say in the PR which steps you ran.

## Boundaries
```
ALWAYS     run tests, lint and build before you finish
ALWAYS     keep user-facing copy word for word as the spec states it
ASK FIRST  new dependencies; changing the message protocol or GameState shape
ASK FIRST  passing any config to new Peer() (it replaces the default STUN + TURN servers)
ASK FIRST  changes to vite.config.ts base, deploy.yml or .claude/skills/
NEVER      add backend or server code, other networking libraries, or game/board libraries
NEVER      commit secrets
```
