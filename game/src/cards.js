// Card library for Lantern Duel: three elements in a counter cycle,
// four card kinds (attack, shield, heal, shift), and deck building.

export const ELEMENTS = {
  fire:  { id: 'fire',  name: 'Fire',  beats: 'wind',  color: '#ff7a2f', deep: '#8f2d08', soft: '#ffd9b0' },
  wind:  { id: 'wind',  name: 'Wind',  beats: 'water', color: '#37d99a', deep: '#0c5c40', soft: '#c8f5e2' },
  water: { id: 'water', name: 'Water', beats: 'fire',  color: '#3fa9ff', deep: '#0d4a7d', soft: '#cfe9ff' },
};

export const COUNTER_BONUS = 2;

// True when an attacking element counters the defender's attunement.
export function counters(attackerElement, defenderElement) {
  if (!attackerElement || !defenderElement) return false;
  return ELEMENTS[attackerElement].beats === defenderElement;
}

// Inline SVG sigils so each element reads by shape as well as colour.
export function elementSigil(elementId, size = 30) {
  const paths = {
    fire: 'M15 2 C18 8 24 11 24 18 A9 9 0 1 1 6 18 C6 12 11 9 12 5 C13 8 15 9 16 10 C15 7 15 4 15 2 Z',
    water: 'M15 2 C19 9 24 14 24 19 A9 9 0 1 1 6 19 C6 14 11 9 15 2 Z',
    wind: 'M5 10 H19 A5 5 0 1 0 14 5 M3 16 H23 A5 5 0 1 1 18 21 M6 22 H15',
  };
  const stroke = elementId === 'wind'
    ? 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"'
    : 'fill="currentColor"';
  return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-hidden="true"><path d="${paths[elementId]}" ${stroke}/></svg>`;
}

export const KIND_LABEL = {
  attack: 'ATTACK',
  shield: 'SHIELD',
  heal: 'HEAL',
  shift: 'SHIFT',
};

// Every card in the game. value is damage, shield or healing by kind.
// bonus is a small rider that makes hands combine in more than one way.
export const CARD_LIBRARY = [
  // Fire: hard hits, pays off when it counters Wind.
  { id: 'ember-dart',    name: 'Ember Dart',    element: 'fire',  kind: 'attack', cost: 1, value: 3, text: 'Deal 3 damage.' },
  { id: 'lantern-flare', name: 'Lantern Flare', element: 'fire',  kind: 'attack', cost: 2, value: 5, text: 'Deal 5 damage.' },
  { id: 'phoenix-wick',  name: 'Phoenix Wick',  element: 'fire',  kind: 'attack', cost: 3, value: 7, text: 'Deal 7 damage. If it counters, draw 1.', bonus: 'counter-draw' },
  { id: 'cinder-ward',   name: 'Cinder Ward',   element: 'fire',  kind: 'shield', cost: 1, value: 4, text: 'Gain 4 shield.' },
  { id: 'hearth-glow',   name: 'Hearth Glow',   element: 'fire',  kind: 'heal',   cost: 2, value: 4, text: 'Heal 4. Gain 2 shield.', bonus: 'shield-2' },
  { id: 'rekindle',      name: 'Rekindle',      element: 'fire',  kind: 'shift',  cost: 1, value: 0, text: 'Attune to Fire. Draw 1.', bonus: 'draw-1' },
  // Water: steady shields and the biggest heals.
  { id: 'mist-needle',   name: 'Mist Needle',   element: 'water', kind: 'attack', cost: 1, value: 3, text: 'Deal 3 damage.' },
  { id: 'tide-lance',    name: 'Tide Lance',    element: 'water', kind: 'attack', cost: 2, value: 5, text: 'Deal 5 damage.' },
  { id: 'moonlit-surge', name: 'Moonlit Surge', element: 'water', kind: 'attack', cost: 3, value: 7, text: 'Deal 7 damage. If it counters, heal 2.', bonus: 'counter-heal' },
  { id: 'shell-lantern', name: 'Shell Lantern', element: 'water', kind: 'shield', cost: 1, value: 5, text: 'Gain 5 shield.' },
  { id: 'cool-spring',   name: 'Cool Spring',   element: 'water', kind: 'heal',   cost: 2, value: 5, text: 'Heal 5.' },
  { id: 'change-current', name: 'Change Current', element: 'water', kind: 'shift', cost: 1, value: 0, text: 'Attune to Water. Draw 1.', bonus: 'draw-1' },
  // Wind: cheap tricks, card draw and energy.
  { id: 'gust-pin',      name: 'Gust Pin',      element: 'wind',  kind: 'attack', cost: 1, value: 3, text: 'Deal 3 damage.' },
  { id: 'paper-kite',    name: 'Paper Kite',    element: 'wind',  kind: 'attack', cost: 2, value: 5, text: 'Deal 5 damage. Draw 1.', bonus: 'draw-1' },
  { id: 'storm-ribbon',  name: 'Storm Ribbon',  element: 'wind',  kind: 'attack', cost: 3, value: 7, text: 'Deal 7 damage. If it counters, gain 1 energy.', bonus: 'counter-energy' },
  { id: 'breeze-veil',   name: 'Breeze Veil',   element: 'wind',  kind: 'shield', cost: 1, value: 4, text: 'Gain 4 shield. Draw 1.', bonus: 'draw-1' },
  { id: 'breath-dawn',   name: 'Breath of Dawn', element: 'wind', kind: 'heal',   cost: 2, value: 4, text: 'Heal 4. Draw 1.', bonus: 'draw-1' },
  { id: 'slipstream',    name: 'Slipstream',    element: 'wind',  kind: 'shift',  cost: 1, value: 0, text: 'Attune to Wind. Gain 1 energy.', bonus: 'energy-1' },
];

const BY_ID = new Map(CARD_LIBRARY.map((card) => [card.id, card]));
export function cardById(id) {
  return BY_ID.get(id);
}

// Deck recipe: cheap cards twice, heavy cards once. 27 cards total.
const RECIPE = [
  ['ember-dart', 2], ['lantern-flare', 2], ['phoenix-wick', 1],
  ['cinder-ward', 2], ['hearth-glow', 1], ['rekindle', 1],
  ['mist-needle', 2], ['tide-lance', 2], ['moonlit-surge', 1],
  ['shell-lantern', 2], ['cool-spring', 1], ['change-current', 1],
  ['gust-pin', 2], ['paper-kite', 1], ['storm-ribbon', 1],
  ['breeze-veil', 2], ['breath-dawn', 1], ['slipstream', 1],
];

let instanceCounter = 0;

// Build a shuffled deck of card instances for one duelist.
// The rival lord leans Fire, the river witch leans Water (flavour decks).
export function buildDeck(rng, leanElement = null) {
  const deck = [];
  for (const [id, copies] of RECIPE) {
    const base = cardById(id);
    const total = copies + (leanElement === base.element && base.cost <= 2 ? 1 : 0);
    for (let i = 0; i < total; i++) {
      instanceCounter += 1;
      deck.push({ ...base, uid: `${id}-${instanceCounter}` });
    }
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic rng so screenshot states and tests repeat exactly.
export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
