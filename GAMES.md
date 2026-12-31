# Vocabulary games

## «وين؟» (where.html)

A simple drawn scene (a room, a garden or a bedroom) with the cards placed on, under, above, in front of and behind its objects. The app says «وين» + the word and the child taps that card. Each game opens with an automatic demonstration (a hand shows the right card), then the 1-2-3 countdown. Each word is asked once; the child's level (set on the account) gives 2, 3 or 4 cards. Wide screens get a 5:3 scene, tall phones a square one with bigger cards; cards never overlap. A wrong card fades and a gentle «جرّب كمان مرة» plays; after two mistakes the right card glows, so every turn ends in success. Results are logged as practice. One tap on a category starts a free game; the automatic route uses the workplace cards.

Prompts come from `assets/prompts.js` and play the recordings in `sounds/prompts/`; a robot voice is never used.

Engine: `assets/mini-games.js` and `assets/mini-games.css`; layout `scripts/mini-page.html` (regenerate with `npm run build:games`). Tests: `node tests/mini-games.cjs`.

## Matching and memory

Practice games with a brighter look: big rounded cards in soft colours, spoken praise, a star burst on a right answer and a gentle «جرّب كمان مرة» on a mistake. In the automatic route they open straight away at the child's level, without the setup screen.

## Shared vocabulary and bounded loading

`scripts/build-game-data.cjs` reads the authoritative categories and labels from `index.html`, preserving item IDs. Only pairs with existing WebP and M4A files enter `assets/game-data.js`. The current bank contains 977 items. Seventeen words (six repeats, بسكوت, يموت, يعيش, seven instruments, موسيقي) were removed from the mapping (left as `null` so other words keep their numbers and files). The PWA still downloads every existing source media file. Duplicate written words or identical image content are excluded from a session so choices remain distinct.

The chooser renders at most 24 preview cards, even when all categories are selected. Play loads at most 12 memory images or 7 matching images and uses one audio element. Delayed game actions are canceled on pause, exit, or restart. Cached media uses the same revisioned service worker storage as the main vocabulary app; use the home screen install icon to open the offline download popup before offline field use.

## Build and verification

Edit shared behavior/styles in `assets/games.js`, `assets/game-model.js`, and `assets/games.css`. Edit the shared game layout in `scripts/game-page.html`, then regenerate the four pages with `npm run build:games`. Run `npm run build` afterward to update CSS and the offline release. `npm run build:pwa` (or `node scripts/build-pwa.cjs`) refreshes game data automatically when vocabulary or media changes.

`npm test` checks media references, source labels, distinct choices, finite queues, and scoring. `npm run test:browser` exercises touch/drag/keyboard play, errors and retries, double taps, timed grading, saved games, phone/tablet layouts, all four games offline, and the full PWA download. Install Playwright browsers first as described in [PWA.md](PWA.md).
