// DOM rendering for Lantern Duel: cards, hands, HUD, cycle panel,
// avatars and floating combat numbers. Rules live in state.js.

import { ELEMENTS, KIND_LABEL, counters, elementSigil } from './cards.js';
import { RIVALS } from './state.js';

const $ = (id) => document.getElementById(id);

// ---------- small pieces ----------

export function energyPips(energy, maxEnergy) {
  let html = '<span class="pips-label">Energy</span>';
  for (let i = 0; i < Math.max(maxEnergy, energy); i++) {
    html += `<span class="pip${i < energy ? ' full' : ''}"></span>`;
  }
  html += `<span class="pips-num">${energy}</span>`;
  return html;
}

export function attunementChip(elementId, label) {
  if (!elementId) return `<span class="attune-none">${label}: no element yet</span>`;
  const el = ELEMENTS[elementId];
  return `<span class="attune-dot" style="background:${el.color}">${elementSigil(elementId, 16)}</span>`
    + `${label}: <b style="color:${el.color}">${el.name}</b>`;
}

// The counter cycle, shown on the title screen and beside the table.
export function cycleHtml(compact = false) {
  const step = (from, to) => `
    <span class="cycle-step" style="--c:${ELEMENTS[from].color}">
      ${elementSigil(from, compact ? 22 : 28)}<b>${ELEMENTS[from].name}</b>
    </span><span class="cycle-arrow">beats</span>
    <span class="cycle-step" style="--c:${ELEMENTS[to].color}">
      ${elementSigil(to, compact ? 22 : 28)}<b>${ELEMENTS[to].name}</b>
    </span>`;
  return `
    <div class="cycle-title">Counter cycle: +2 damage</div>
    <div class="cycle-row">${step('fire', 'wind')}</div>
    <div class="cycle-row">${step('wind', 'water')}</div>
    <div class="cycle-row">${step('water', 'fire')}</div>
    <p class="cycle-note">Attack with an element that beats your rival's attunement (their last element played) for +2 damage.</p>`;
}

// Original lantern-keeper faces, drawn as simple SVG shapes.
export function avatarSvg(face, hue) {
  const eyes = '<circle cx="38" cy="52" r="4" fill="#241407"/><circle cx="62" cy="52" r="4" fill="#241407"/>'
    + '<path d="M42 66 Q50 71 58 66" stroke="#241407" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const lantern = `<rect x="24" y="26" width="52" height="56" rx="24" fill="${hue}"/>`
    + '<rect x="24" y="26" width="52" height="56" rx="24" fill="url(#glow)" opacity="0.35"/>'
    + '<path d="M34 28 V80 M50 26 V82 M66 28 V80" stroke="rgba(60,25,0,.35)" stroke-width="3"/>'
    + '<rect x="38" y="18" width="24" height="9" rx="3" fill="#5a3418"/>'
    + '<rect x="40" y="82" width="20" height="7" rx="3" fill="#5a3418"/>';
  const extras = {
    moth: '<ellipse cx="14" cy="44" rx="15" ry="24" fill="#bff3dd" opacity="0.85" transform="rotate(-24 14 44)"/>'
      + '<ellipse cx="86" cy="44" rx="15" ry="24" fill="#bff3dd" opacity="0.85" transform="rotate(24 86 44)"/>'
      + '<path d="M42 20 Q34 6 26 4 M58 20 Q66 6 74 4" stroke="#0c5c40" stroke-width="4" fill="none" stroke-linecap="round"/>',
    witch: '<path d="M50 2 L78 34 H22 Z" fill="#173a5e"/><rect x="14" y="32" width="72" height="8" rx="4" fill="#0d4a7d"/>'
      + '<circle cx="50" cy="14" r="5" fill="#cfe9ff"/>',
    lord: '<path d="M28 26 L18 4 L40 18 M72 26 L82 4 L60 18" fill="#5a1602"/>'
      + '<path d="M34 20 L42 8 L50 18 L58 8 L66 20 Z" fill="#ffcf4d"/>',
    keeper: '<path d="M22 44 Q24 14 50 12 Q76 14 78 44 L70 44 Q68 24 50 23 Q32 24 30 44 Z" fill="#3d2b5c"/>'
      + '<circle cx="50" cy="15" r="5" fill="#ffcf4d"/>',
  };
  return `<svg viewBox="0 0 100 96" aria-hidden="true">
    <defs><radialGradient id="glow" cx="50%" cy="45%"><stop offset="0%" stop-color="#fff6d8"/><stop offset="100%" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>
    ${extras[face] || ''}${lantern}${eyes}</svg>`;
}

// ---------- cards ----------

const KIND_ICON = { attack: '✦', shield: '⛨', heal: '✚', shift: '⟳' };

// One face-up card. opts: {playable, selected, counter, keyHint, small}
export function cardElement(card, opts = {}) {
  const el = ELEMENTS[card.element];
  const node = document.createElement(opts.button ? 'button' : 'div');
  node.className = `card el-${card.element} kind-${card.kind}`
    + (opts.playable ? ' playable' : '')
    + (opts.selected ? ' selected' : '')
    + (opts.dim ? ' dim' : '')
    + (opts.small ? ' small' : '')
    + (opts.dealt ? ' dealt' : '');
  node.dataset.uid = card.uid;
  if (opts.button) node.type = 'button';
  const valueBadge = card.kind === 'shift'
    ? `<span class="card-value shift-value">${elementSigil(card.element, 34)}</span>`
    : `<span class="card-value">${card.value}</span>`;
  node.innerHTML = `
    <span class="cost-gem" title="Energy cost">${card.cost}</span>
    ${opts.counter ? '<span class="counter-badge">COUNTER +2</span>' : ''}
    <span class="card-art">${elementSigil(card.element, opts.small ? 44 : 58)}</span>
    ${valueBadge}
    <span class="card-name">${card.name}</span>
    <span class="card-kind" style="color:${el.deep}">${elementSigil(card.element, 15)} ${el.name} · ${KIND_LABEL[card.kind]} ${KIND_ICON[card.kind]}</span>
    <span class="card-text">${card.text}</span>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}`;
  return node;
}

// A face-down rival card back with the lantern mark.
export function cardBackElement(index) {
  const node = document.createElement('div');
  node.className = 'card-back';
  node.style.setProperty('--tilt', `${(index - 2) * 4}deg`);
  node.innerHTML = '<span class="back-lantern"></span>';
  return node;
}

// ---------- whole screens ----------

export function renderTitleExtras() {
  $('title-cycle').innerHTML = cycleHtml();
  $('ladder-preview').innerHTML = RIVALS.map((rival, i) => `
    <div class="ladder-rival">
      <div class="ladder-avatar">${avatarSvg(rival.face, rival.hue)}</div>
      <div><b>${i + 1}. ${rival.name}</b><span>${rival.hp} HP · ${rival.title}</span></div>
    </div>`).join('');
}

function renderFighter(prefix, duelist, attuneLabel) {
  const pct = Math.max(0, Math.round((duelist.hp / duelist.maxHp) * 100));
  $(`${prefix}-hp-fill`).style.width = `${pct}%`;
  $(`${prefix}-hp-text`).textContent = `${duelist.hp} / ${duelist.maxHp} HP`;
  const shield = $(`${prefix}-shield`);
  shield.classList.toggle('hidden', duelist.shield <= 0);
  shield.textContent = `⛨ ${duelist.shield} shield`;
  $(`${prefix}-attune`).innerHTML = attunementChip(duelist.attunement, attuneLabel);
  $(`${prefix}-energy`).innerHTML = energyPips(duelist.energy, duelist.maxEnergy);
  $(`${prefix}-deck-count`).textContent = `${duelist.deck.length} in deck`;
}

// Redraw the whole table from state. selectedUid is the highlighted card.
export function renderDuel(state, selectedUid) {
  const { player, rival, rivalSpec } = state;
  $('rival-name').textContent = rivalSpec.name;
  $('match-tag').textContent = `Match ${state.matchIndex + 1} of 3`;
  $('rival-avatar').innerHTML = avatarSvg(rivalSpec.face, rivalSpec.hue);
  $('player-avatar').innerHTML = avatarSvg('keeper', '#ffcf4d');
  renderFighter('rival', rival, 'Attunement');
  renderFighter('player', player, 'Attunement');

  const rivalHand = $('rival-hand');
  rivalHand.innerHTML = '';
  rival.hand.forEach((card, i) => rivalHand.appendChild(cardBackElement(i)));
  $('rival-hand-label').textContent = `Rival hand: ${rival.hand.length} cards`;

  const hand = $('player-hand');
  hand.dataset.count = String(player.hand.length);
  hand.innerHTML = '';
  player.hand.forEach((card, i) => {
    const playable = state.turn === 'player' && !state.busy && !state.over && card.cost <= player.energy;
    hand.appendChild(cardElement(card, {
      button: true,
      playable,
      dim: state.turn === 'player' && card.cost > player.energy,
      selected: card.uid === selectedUid,
      counter: counters(card.element, rival.attunement) && card.kind === 'attack',
      keyHint: i + 1,
    }));
  });

  renderPlayedSlot('rival-played', rival.lastPlayed, 'Rival last played');
  renderPlayedSlot('player-played', player.lastPlayed, 'You last played');

  $('cycle-panel').innerHTML = cycleHtml(true);
  $('counter-tip').innerHTML = counterTipHtml(state);
  $('duel-log').innerHTML = state.log.slice(-5).map((line) => `<li>${line}</li>`).join('');

  const banner = $('turn-banner');
  if (state.over === 'player') banner.textContent = 'Rival lantern snuffed!';
  else if (state.over === 'rival') banner.textContent = 'Your lantern fades...';
  else if (state.turn === 'player') banner.textContent = `Your turn · round ${state.turnNumber}`;
  else banner.textContent = `${rivalSpec.name} is thinking...`;
  banner.classList.toggle('rival-turn', state.turn === 'rival' && !state.over);

  $('btn-end-turn').disabled = state.turn !== 'player' || state.busy || Boolean(state.over);
}

function renderPlayedSlot(id, card, label) {
  const slot = $(id);
  slot.innerHTML = `<span class="slot-label">${label}</span>`;
  if (card) slot.appendChild(cardElement(card, { small: true }));
  else slot.innerHTML += '<div class="slot-empty">no card yet</div>';
}

// A readable hint: which element counters the rival right now.
function counterTipHtml(state) {
  const attunement = state.rival.attunement;
  if (!attunement) return 'The rival has no attunement yet. Any attack lands for its printed value.';
  const beater = Object.values(ELEMENTS).find((el) => el.beats === attunement);
  return `Rival is attuned to <b style="color:${ELEMENTS[attunement].color}">${ELEMENTS[attunement].name}</b>. `
    + `Play <b style="color:${beater.color}">${beater.name}</b> attacks to counter for +2.`;
}

// Floating combat text over the table. x/y are percent positions.
export function spawnFloater(text, className, xPct, yPct, hold = false) {
  const node = document.createElement('div');
  node.className = `floater ${className}${hold ? ' hold' : ''}`;
  node.textContent = text;
  node.style.left = `${xPct}%`;
  node.style.top = `${yPct}%`;
  $('floaters').appendChild(node);
  if (!hold) setTimeout(() => node.remove(), 1500);
  return node;
}

export function clearFloaters() {
  $('floaters').innerHTML = '';
}
