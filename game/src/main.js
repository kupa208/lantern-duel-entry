// Lantern Duel controller: screens, input, turn flow, rival turns,
// combat floaters and the fixed screenshot states (?shot=cover and kin).

import { cardById, seededRng } from './cards.js';
import { RIVALS, createMatch, describeEvent, playCard, startTurn } from './state.js';
import { chooseRivalCard } from './ai.js';
import { clearFloaters, renderDuel, renderTitleExtras, spawnFloater } from './render.js';
import { isMuted, playSound, setMuted, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
let rng = seededRng(seed);

let screen = 'title';
let state = null;
let selectedUid = null;
let matchToken = 0;
let stats = freshStats();

function freshStats() {
  return { counters: 0, damageDealt: 0, cardsPlayed: 0, matchesWon: 0 };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Keep the 1280 by 720 stage fitted to any desktop window.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);

function showScreen(name) {
  screen = name;
  for (const id of ['title', 'duel', 'end']) {
    $(`screen-${id}`).classList.toggle('hidden', id !== name);
  }
}

// ---------- match flow ----------

function startLadder() {
  stats = freshStats();
  rng = seededRng(seed + Math.floor(Math.random() * 100000));
  startMatch(0);
}

function startMatch(matchIndex) {
  matchToken += 1;
  state = createMatch(matchIndex, rng);
  selectedUid = null;
  clearFloaters();
  showScreen('duel');
  renderDuel(state, selectedUid);
  playSound('deal');
}

function logEvent(event) {
  state.log.push(describeEvent(state, event));
  if (state.log.length > 30) state.log.splice(0, state.log.length - 30);
}

// Floating numbers and sounds for one played card.
function presentEvent(event) {
  const foeIsRival = event.side === 'player';
  const foeY = foeIsRival ? 16 : 84;
  const ownY = foeIsRival ? 84 : 16;
  if (event.card.kind === 'attack') {
    if (event.damage > 0) {
      spawnFloater(
        event.counter ? `-${event.damage} COUNTER!` : `-${event.damage}`,
        event.counter ? 'counter-hit' : 'damage', 50, foeY,
      );
      playSound(event.counter ? 'counter' : 'hit');
      if (event.damage >= 6) {
        const table = document.querySelector('.table');
        table.classList.remove('shake');
        void table.offsetWidth;
        table.classList.add('shake');
      }
    } else if (event.blocked > 0) {
      spawnFloater(`Blocked ${event.blocked}`, 'blocked', 50, foeY);
      playSound('shield');
    }
  } else if (event.card.kind === 'shield') {
    spawnFloater(`+${event.shieldGained} shield`, 'shield', 50, ownY);
    playSound('shield');
  } else if (event.card.kind === 'heal') {
    spawnFloater(event.healed > 0 ? `+${event.healed} HP` : 'Full HP', 'heal', 50, ownY);
    playSound('heal');
  } else if (event.card.kind === 'shift') {
    spawnFloater(`Attune: ${event.card.element}`, 'shield', 50, ownY);
    playSound('shift');
  }
  if (event.side === 'player') {
    stats.cardsPlayed += 1;
    stats.damageDealt += event.damage;
    if (event.counter) stats.counters += 1;
  }
}

async function finishMatchIfOver(token) {
  if (!state.over) return false;
  renderDuel(state, null);
  const won = state.over === 'player';
  if (won) stats.matchesWon = Math.max(stats.matchesWon, state.matchIndex + 1);
  playSound(won ? 'win' : 'lose');
  await sleep(1250);
  if (token !== matchToken) return true;
  showEndScreen(won);
  return true;
}

function showEndScreen(won) {
  const champion = won && state.matchIndex === RIVALS.length - 1;
  const rival = state.rivalSpec;
  $('end-kicker').textContent = champion
    ? 'All three lanterns are yours'
    : won ? `Match ${state.matchIndex + 1} won` : `Match ${state.matchIndex + 1} lost`;
  const title = $('end-title');
  title.textContent = champion ? 'CHAMPION' : won ? 'VICTORY' : 'DEFEAT';
  title.classList.toggle('loss', !won);
  $('end-text').innerHTML = champion
    ? 'The Ember Lord bows and the whole night market glows for you.<br>You read every element and countered them all.'
    : won
      ? `${rival.name} sets down the lantern and smiles. “Well read, keeper.”<br>Next seat: ${RIVALS[state.matchIndex + 1].name}, ${RIVALS[state.matchIndex + 1].hp} HP.`
      : `${rival.name} snuffs your lantern, gently. “Watch my attunement,<br>and counter it. Again?” Your light is not out yet.`;
  $('end-stats').innerHTML = `
    <div class="end-stat"><b>${stats.matchesWon} / 3</b><span>Rivals beaten</span></div>
    <div class="end-stat"><b>${stats.counters}</b><span>Counters landed</span></div>
    <div class="end-stat"><b>${stats.damageDealt}</b><span>Damage dealt</span></div>
    <div class="end-stat"><b>${state.turnNumber}</b><span>Rounds this match</span></div>`;
  $('btn-next').textContent = champion
    ? 'Play the ladder again'
    : won ? `Face ${RIVALS[state.matchIndex + 1].name}` : `Retry vs ${rival.name}`;
  showScreen('end');
}

function endScreenNext() {
  if (!state) { startLadder(); return; }
  const won = state.over === 'player';
  if (won && state.matchIndex < RIVALS.length - 1) startMatch(state.matchIndex + 1);
  else if (won) startLadder();
  else startMatch(state.matchIndex);
}

// ---------- player actions ----------

async function playPlayerCard(uid) {
  if (screen !== 'duel' || !state || state.busy || state.turn !== 'player' || state.over) return;
  const token = matchToken;
  const event = playCard(state, 'player', uid, rng);
  if (!event) return;
  selectedUid = null;
  playSound('play');
  renderDuel(state, selectedUid);
  presentEvent(event);
  logEvent(event);
  renderDuel(state, selectedUid);
  await finishMatchIfOver(token);
}

async function endPlayerTurn() {
  if (screen !== 'duel' || !state || state.busy || state.turn !== 'player' || state.over) return;
  const token = matchToken;
  state.busy = true;
  selectedUid = null;
  state.log.push('You end your turn.');
  startTurn(state, 'rival', rng);
  renderDuel(state, null);
  playSound('turn');
  await sleep(780);

  // The rival plays one card at a time so each choice can be read.
  while (token === matchToken && !state.over) {
    const card = chooseRivalCard(state, rng);
    if (!card) break;
    const event = playCard(state, 'rival', card.uid, rng);
    if (!event) break;
    playSound('play');
    renderDuel(state, null);
    presentEvent(event);
    logEvent(event);
    renderDuel(state, null);
    await sleep(920);
  }
  if (token !== matchToken) return;
  if (await finishMatchIfOver(token)) return;

  state.busy = false;
  startTurn(state, 'player', rng);
  state.log.push(`Round ${state.turnNumber}. Your move, keeper.`);
  renderDuel(state, null);
  playSound('deal');
}

function selectCard(uid) {
  selectedUid = uid;
  playSound('select');
  renderDuel(state, selectedUid);
}

// ---------- input ----------

$('player-hand').addEventListener('click', (event) => {
  unlockAudio();
  const node = event.target.closest('.card');
  if (!node || !state || state.turn !== 'player' || state.busy) return;
  const card = state.player.hand.find((c) => c.uid === node.dataset.uid);
  if (!card || card.cost > state.player.energy) return;
  if (selectedUid === card.uid) playPlayerCard(card.uid);
  else selectCard(card.uid);
});

$('btn-start').addEventListener('click', () => { unlockAudio(); startLadder(); });
$('btn-end-turn').addEventListener('click', () => { unlockAudio(); endPlayerTurn(); });
$('btn-next').addEventListener('click', () => { unlockAudio(); endScreenNext(); });
$('btn-restart').addEventListener('click', () => { unlockAudio(); startLadder(); });
$('btn-mute').addEventListener('click', () => {
  setMuted(!isMuted());
  $('btn-mute').textContent = isMuted() ? 'Sound: off' : 'Sound: on';
});

document.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (key === 'm') { $('btn-mute').click(); return; }
  if (screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startLadder(); return; }
  if (screen === 'end') {
    if (key === 'enter') endScreenNext();
    else if (key === 'r') startLadder();
    return;
  }
  if (screen !== 'duel' || !state) return;
  if (key >= '1' && key <= '7') {
    const card = state.player.hand[Number(key) - 1];
    if (card && state.turn === 'player' && !state.busy && card.cost <= state.player.energy) selectCard(card.uid);
  } else if (key === 'enter') {
    if (selectedUid) playPlayerCard(selectedUid);
  } else if (key === 'e' || key === ' ') {
    event.preventDefault();
    endPlayerTurn();
  }
});

// ---------- fixed screenshot states ----------

let shotUid = 0;
function shotCard(id) {
  shotUid += 1;
  return { ...cardById(id), uid: `shot-${id}-${shotUid}` };
}

// A rich mid-duel table: counter on offer, shields up, log alive.
function setupShotCover() {
  rng = seededRng(seed);
  state = createMatch(1, rng);
  stats = { counters: 2, damageDealt: 17, cardsPlayed: 6, matchesWon: 1 };
  state.turnNumber = 4;
  Object.assign(state.player, {
    hp: 14, shield: 4, energy: 3, attunement: 'fire',
    hand: ['paper-kite', 'storm-ribbon', 'shell-lantern', 'hearth-glow', 'ember-dart'].map(shotCard),
    lastPlayed: shotCard('lantern-flare'),
  });
  Object.assign(state.rival, {
    hp: 11, shield: 3, energy: 1, attunement: 'water',
    hand: ['mist-needle', 'cool-spring', 'gust-pin', 'cinder-ward'].map(shotCard),
    lastPlayed: shotCard('tide-lance'),
  });
  state.log = [
    'Sella plays Tide Lance. 5 damage lands.',
    'You play Lantern Flare. Shield eats 2, 3 damage lands.',
    'Rival attunement is Water. Wind counters it.',
  ];
  selectedUid = state.player.hand[0].uid;
  showScreen('duel');
  renderDuel(state, selectedUid);
  spawnFloater('COUNTER +2!', 'counter-hit', 50, 24, true);
}

// A different moment: the Ember Lord, low health both sides, big hit shown.
function setupShotDuel() {
  rng = seededRng(seed + 7);
  state = createMatch(2, rng);
  stats = { counters: 4, damageDealt: 31, cardsPlayed: 11, matchesWon: 2 };
  state.turnNumber = 7;
  Object.assign(state.player, {
    hp: 9, shield: 5, energy: 2, attunement: 'wind',
    hand: ['moonlit-surge', 'breeze-veil', 'cool-spring', 'gust-pin', 'rekindle', 'mist-needle'].map(shotCard),
    lastPlayed: shotCard('paper-kite'),
  });
  Object.assign(state.rival, {
    hp: 8, shield: 0, energy: 0, attunement: 'fire',
    hand: ['phoenix-wick', 'cinder-ward', 'ember-dart'].map(shotCard),
    lastPlayed: shotCard('lantern-flare'),
  });
  state.log = [
    'Vey plays Lantern Flare. Shield eats 5, no damage gets through.',
    'You play Paper Kite. Counter! +2 damage. 7 damage lands.',
    'Rival attunement is Fire. Water counters it.',
  ];
  selectedUid = state.player.hand[5].uid;
  showScreen('duel');
  renderDuel(state, selectedUid);
  spawnFloater('-7 COUNTER!', 'counter-hit', 50, 24, true);
}

function setupShotEnd(won, champion) {
  rng = seededRng(seed);
  state = createMatch(champion ? 2 : 1, rng);
  state.over = won ? 'player' : 'rival';
  state.turnNumber = champion ? 8 : 6;
  stats = champion
    ? { counters: 6, damageDealt: 48, cardsPlayed: 19, matchesWon: 3 }
    : { counters: 1, damageDealt: 12, cardsPlayed: 8, matchesWon: 1 };
  showEndScreen(won);
}

// ---------- boot ----------

renderTitleExtras();
fitStage();
const shot = params.get('shot');
if (shot === 'cover') setupShotCover();
else if (shot === 'duel') setupShotDuel();
else if (shot === 'victory') setupShotEnd(true, true);
else if (shot === 'loss') setupShotEnd(false, false);
else if (shot === 'title') showScreen('title');
else showScreen('title');

if (shot) {
  requestAnimationFrame(() => setTimeout(() => { window.__shotReady = true; }, 420));
}

// Small handle for automated play-testing in a real browser.
window.__lantern = {
  get state() { return state; },
  get screen() { return screen; },
  startLadder, startMatch, endPlayerTurn, playPlayerCard,
};
