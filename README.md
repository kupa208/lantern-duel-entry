# Lantern Duel
![Competition](https://make.fun/badge/best-card-game-20261218-0000.svg)
![Rank](https://make.fun/badge/best-card-game-20261218-0000/rank.svg)
![Repository rank](https://make.fun/badge/best-card-game-20261218-0000/kupa208/lantern-duel-entry/rank.svg)
![Repository reward](https://make.fun/badge/best-card-game-20261218-0000/kupa208/lantern-duel-entry/reward.svg)
An entry for [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) on make.fun.

A 1v1 card duel at a night market lantern table. You face three rival
keepers in a ladder: Moth Keeper Pip, River Witch Sella, and Ember
Lord Vey. Each duelist starts with 20 HP (the later rivals have more),
draws 5 cards, and gets 3 energy per turn.

## How to play

- Cards belong to Fire, Wind, or Water. The counter cycle is
  Fire beats Wind, Wind beats Water, Water beats Fire.
- Your attunement is the element of the last card you played.
  An attack whose element beats the rival attunement deals +2 damage
  and shows a COUNTER +2 badge before you play it.
- Card kinds: attack, shield, heal, and shift (change your attunement
  and draw or gain energy). Many cards carry a small rider, so a hand
  can combine in more than one way: shift to set up a counter, shield
  before a big turn, or hold a heal until it matters.
- The rival plays one card at a time so you can read every choice.
  Later rivals value counters, hold heals, and shift on purpose.
- Win a match to face the next keeper. Beat all three to become
  Champion. Lose and you can retry the same match or restart.

Controls: click a card to select it, click again to play it. Keys 1 to 7
select a card, Enter plays it, E or Space ends the turn, M mutes.
Sound is synthesized with WebAudio and starts after your first input.

## Run it

Serve the game locally with Node 22:

    node serve.ts

Then open http://localhost:8080 in a desktop browser. The game is
plain static files under game/ and plays fully offline: no network
request, no external assets, fonts, images, or libraries. All art is
CSS and inline SVG, all sound is synthesized.

Hand the entry in (copies game/ and screenshots/ and writes the dossier):

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

## Structure

- main.ts: hand-in program, copies game/ and screenshots/ to the
  output directory and writes dossier.json via vendor/makefun-game.ts.
- serve.ts: tiny local static server for game/.
- game/index.html: title, duel table, and win/loss screens.
- game/style.css: night market table, lanterns, and card faces.
- game/src/cards.js: elements, counter cycle, card library, decks.
- game/src/state.js: match rules, energy, shields, attunement, riders.
- game/src/ai.js: the three rival brains, from careless to counter-aware.
- game/src/render.js: cards, hands, HUD, cycle panel, combat floaters.
- game/src/audio.js: WebAudio synth for deals, hits, counters, wins.
- game/src/main.js: screens, mouse and keyboard input, turn flow,
  and the fixed screenshot states (?shot=cover, title, duel, victory).
- screenshots/: four real Chromium renders, the first is the cover.
- shots.json: the screenshot states used to take them.
