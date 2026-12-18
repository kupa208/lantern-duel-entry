// Match state and rules for Lantern Duel.
// Pure logic: no DOM here, so the AI and the screen share one truth.

import { buildDeck, counters, shuffle, COUNTER_BONUS } from './cards.js';

export const MAX_HAND = 7;
export const ENERGY_PER_TURN = 3;
export const START_HAND = 5;

// The three rival keepers. Each one reads the table a little better.
export const RIVALS = [
  {
    name: 'Moth Keeper Pip',
    title: 'Keeper of the paper moths',
    hp: 20, energy: 3, startShield: 0, lean: 'wind', brain: 1,
    hue: '#37d99a', face: 'moth',
    taunt: 'Pip fans the moths. Wind is coming.',
  },
  {
    name: 'River Witch Sella',
    title: 'Witch of the slow river',
    hp: 22, energy: 3, startShield: 2, lean: 'water', brain: 2,
    hue: '#3fa9ff', face: 'witch',
    taunt: 'Sella watches your element and waits.',
  },
  {
    name: 'Ember Lord Vey',
    title: 'Lord of the last lantern',
    hp: 24, energy: 3, startShield: 4, lean: 'fire', brain: 3,
    hue: '#ff7a2f', face: 'lord',
    taunt: 'Vey counters on purpose. Shift to survive.',
  },
];

function makeDuelist(name, hp, deck) {
  return {
    name, hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: ENERGY_PER_TURN,
    deck, hand: [], discard: [], attunement: null, lastPlayed: null,
  };
}

// Start one match of the ladder. Player always takes the first turn.
export function createMatch(matchIndex, rng) {
  const rivalSpec = RIVALS[matchIndex];
  const player = makeDuelist('You', 20, buildDeck(rng));
  const rival = makeDuelist(rivalSpec.name, rivalSpec.hp, buildDeck(rng, rivalSpec.lean));
  rival.maxEnergy = rivalSpec.energy;
  rival.shield = rivalSpec.startShield;
  drawCards(player, START_HAND, rng);
  drawCards(rival, START_HAND, rng);
  player.energy = ENERGY_PER_TURN;
  return {
    matchIndex, rivalSpec, player, rival,
    turn: 'player', turnNumber: 1, busy: false, over: null,
    log: [`${rivalSpec.name} takes the far seat. ${rivalSpec.taunt}`],
  };
}

export function drawCards(duelist, count, rng) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (duelist.hand.length >= MAX_HAND) break;
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      duelist.deck = shuffle(duelist.discard.splice(0), rng);
    }
    const card = duelist.deck.pop();
    duelist.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

// Damage the card would deal right now, counter bonus included.
export function attackDamage(card, defender) {
  if (card.kind !== 'attack') return 0;
  return card.value + (counters(card.element, defender.attunement) ? COUNTER_BONUS : 0);
}

export function isCounter(card, defender) {
  return card.kind === 'attack' && counters(card.element, defender.attunement);
}

// Apply one card for `side` ('player' or 'rival').
// Returns an event describing what happened, for animation and the log.
export function playCard(state, side, uid, rng) {
  const actor = state[side];
  const foe = side === 'player' ? state.rival : state.player;
  const index = actor.hand.findIndex((card) => card.uid === uid);
  if (index === -1) return null;
  const card = actor.hand[index];
  if (card.cost > actor.energy) return null;

  actor.hand.splice(index, 1);
  actor.energy -= card.cost;
  actor.attunement = card.element;
  actor.lastPlayed = card;
  actor.discard.push(card);

  const event = {
    side, card, counter: isCounter(card, foe),
    damage: 0, blocked: 0, healed: 0, shieldGained: 0, drew: 0, energyGained: 0,
  };

  if (card.kind === 'attack') {
    const raw = attackDamage(card, foe);
    event.blocked = Math.min(foe.shield, raw);
    foe.shield -= event.blocked;
    event.damage = raw - event.blocked;
    foe.hp = Math.max(0, foe.hp - event.damage);
  } else if (card.kind === 'shield') {
    actor.shield += card.value;
    event.shieldGained = card.value;
  } else if (card.kind === 'heal') {
    event.healed = Math.min(card.value, actor.maxHp - actor.hp);
    actor.hp += event.healed;
  }

  // Card riders: the combos that reward planning a hand.
  const bonus = card.bonus;
  if (bonus === 'draw-1' || (bonus === 'counter-draw' && event.counter)) {
    event.drew = drawCards(actor, 1, rng).length;
  } else if (bonus === 'shield-2') {
    actor.shield += 2;
    event.shieldGained += 2;
  } else if (bonus === 'counter-heal' && event.counter) {
    const healed = Math.min(2, actor.maxHp - actor.hp);
    actor.hp += healed;
    event.healed += healed;
  } else if (bonus === 'energy-1' || (bonus === 'counter-energy' && event.counter)) {
    actor.energy += 1;
    event.energyGained = 1;
  }

  state.over = checkMatchEnd(state);
  return event;
}

// Begin a side's turn: refill energy, draw one card.
export function startTurn(state, side, rng) {
  const duelist = state[side];
  state.turn = side;
  if (side === 'player') state.turnNumber += 1;
  duelist.energy = duelist.maxEnergy;
  const drawn = drawCards(duelist, 1, rng);
  return drawn;
}

export function checkMatchEnd(state) {
  if (state.rival.hp <= 0) return 'player';
  if (state.player.hp <= 0) return 'rival';
  return null;
}

// One log line per played card, written for a human at the table.
export function describeEvent(state, event) {
  const who = event.side === 'player' ? 'You play' : `${state.rivalSpec.name.split(' ').pop()} plays`;
  const parts = [`${who} ${event.card.name}.`];
  if (event.card.kind === 'attack') {
    if (event.counter) parts.push(`Counter! +${COUNTER_BONUS} damage.`);
    if (event.blocked > 0) parts.push(`Shield eats ${event.blocked}.`);
    parts.push(event.damage > 0 ? `${event.damage} damage lands.` : 'No damage gets through.');
  } else if (event.card.kind === 'shield') {
    parts.push(`Shield rises to ${state[event.side].shield}.`);
  } else if (event.card.kind === 'heal') {
    parts.push(event.healed > 0 ? `Heals ${event.healed}.` : 'Already at full light.');
  } else if (event.card.kind === 'shift') {
    parts.push(`Attunement shifts to ${event.card.element}.`);
  }
  if (event.drew > 0) parts.push('Draws a card.');
  if (event.energyGained > 0) parts.push('Gains 1 energy.');
  return parts.join(' ');
}
