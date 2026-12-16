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
