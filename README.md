# tamino frontend

Terminal-themed team chat with SSH key authentication, biometrics, and Vim-like keyboard navigation.

## Tech Stack

- **React 19** + **TypeScript 6**
- **Vite 8** bundler
- **Zustand 5** state management
- **React Router 7** routing
- **Framer Motion 12** animations
- **Tailwind CSS 3** styling
- **Axios** HTTP client
- Custom WebSocket client with reconnection
- Face recognition via `@vladmandic/face-api`
- WebAuthn via `@simplewebauthn/browser`

## Getting Started

```bash
npm install
npm run dev        # starts on :5173, proxies /api and /ws to :8080
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview production build |

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE` | `/api/v1` | API base path |
| `VITE_WS_URL` | `ws://localhost:8080/api/v1/ws` | WebSocket endpoint |

## Auth Flow

1. **Boot** — animated terminal sequence
2. **Fingerprint** — paste SSH public key
3. **Eye scan** — animated confirmation
4. **Challenge** — sign server nonce with `ssh-keygen -Y sign`, paste result
5. **Biometric gate** (optional) — face or WebAuthn second factor
6. **Authenticated** — redirects to `/app`

## Keyboard

Vim-like modal navigation: `NORMAL` / `INSERT` / `COMMAND` / `VISUAL` modes. `?` opens the help overlay.
