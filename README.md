# Advent Contraption

An absurdly convoluted IFTTT-style rule engine for advent calendars. Doors are triggers and
actions, and rules chain into Rube-Goldberg contraptions. This is a hackathon project: everything
runs in the browser and all integrations are mocked.

The plan lives in `openspec/changes/rube-goldberg-advent-rules/`.

## Run

```bash
npm install
npm run dev        # dev server at http://localhost:5173
```

## Test and check

```bash
npm test           # run the unit tests once
npm run test:watch # re-run tests on change
npm run typecheck  # TypeScript, no emit
npm run build      # typecheck and production build
npm run lint       # oxlint
```

## Docker (and Sliplane)

The app is a static site, so the image is a small nginx serving the built files.

```bash
docker build -t advent-contraption .
docker run --rm -p 8080:8080 advent-contraption   # http://localhost:8080
```

- The container listens on port **8080** and runs as a non-root user. If your host asks for a
  port, use 8080.
- `GET /healthz` returns `ok`, and the image has a Docker `HEALTHCHECK` on it.
- Unknown paths fall back to `index.html`; `/assets/*` is cached for a year.
- Sliplane builds from the `Dockerfile` in the repository root, so commit `Dockerfile`,
  `nginx.conf` and `.dockerignore`.
