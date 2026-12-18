// Rival brain for Lantern Duel.
// Brain 1 plays almost anything. Brain 2 values damage and counters.
// Brain 3 also holds heals until hurt, shields before a countered turn,
// and shifts element to set up its own counter next turn.

import { counters } from './cards.js';
import { attackDamage } from './state.js';

// Score one card for the rival right now. Higher is better.
export function scoreCardForRival(state, card) {
  const rival = state.rival;
  const player = state.player;
  const brain = state.rivalSpec.brain;
  let score = 0;

  if (card.kind === 'attack') {
    const damage = attackDamage(card, player);
    const through = Math.max(0, damage - player.shield);
    score += through * 2 + damage;
    if (counters(card.element, player.attunement)) score += brain >= 2 ? 6 : 1;
    if (through >= player.hp) score += 100; // take the win
    if (player.shield >= damage && brain >= 3) score -= 5; // do not feed a shield
  } else if (card.kind === 'heal') {
    const missing = rival.maxHp - rival.hp;
    if (missing <= 0) score -= 20;
    else score += Math.min(card.value, missing) * (brain >= 3 ? 2.2 : 1.4);
    if (rival.hp <= 7) score += 14; // survival first
    if (brain >= 3 && missing < 3 && rival.hp > 10) score -= 6; // hold it
  } else if (card.kind === 'shield') {
    score += card.value * 1.1;
    if (rival.shield >= 8) score -= 8;
    if (rival.hp <= 9) score += 6;
    // Shielding also sets attunement: pick the element the player
    // is least likely to counter with the cards we have seen.
    if (brain >= 3 && counters(card.element, player.attunement)) score += 3;
  } else if (card.kind === 'shift') {
    score += 2;
    // Shift toward the element that counters the player's attunement,
    // so next turn's attacks land with the bonus.
    if (brain >= 2 && counters(card.element, player.attunement)) score += 5;
    if (card.bonus === 'energy-1') score += 3;
  }

  if (card.bonus === 'draw-1') score += 2.5;
  score -= card.cost * 0.6; // prefer efficient turns
  return score;
}

// Pick the rival's next card, or null to end its turn.
// Called repeatedly by the controller so plays animate one by one.
export function chooseRivalCard(state, rng) {
  const rival = state.rival;
  const affordable = rival.hand.filter((card) => card.cost <= rival.energy);
  if (affordable.length === 0) return null;
  const brain = state.rivalSpec.brain;

  if (brain === 1 && rng() < 0.45) {
    // Pip is cheerful and careless: often just plays something.
    const decent = affordable.filter((card) => scoreCardForRival(state, card) > -10);
    const pool = decent.length > 0 ? decent : affordable;
    return pool[Math.floor(rng() * pool.length)];
  }

  const ranked = affordable
    .map((card) => ({ card, score: scoreCardForRival(state, card) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];

  // A smart rival stops instead of wasting a heal at full health.
  if (best.score < -4) return null;
  // Brain 2 sometimes takes the second best line, so it stays readable.
  if (brain === 2 && ranked.length > 1 && rng() < 0.25) return ranked[1].card;
  return best.card;
}
