// Aetherbound Legends — AI opponent. One visible step at a time so the
// UI can animate; the simulator simply loops steps until the turn ends.
import { CARD } from './data.js';
import { playCard, attack, heroPower, endTurn, canAttack, attackTargets, effAtk, cardCost, powerCost, needsTarget, legalTargets, powerNeedsTarget, hasKw } from './engine.js';

function cardScore(st, pi, card) {
  const foe = st.players[1 - pi];
  let s = card.cost * 2 + (card.atk || 0) + (card.hp || 0) * 0.8;
  if (card.kind === 'r' || card.kind === 't') s += 3;
  if (card.kw.includes('Guard')) s += 1.5;
  if (card.kw.includes('Swift')) s += 1;
  if (/dmgFoeAll|dmgAll|freezeAll/.test(card.fx)) s += foe.board.length * 2.2;
  if (card.fx === 'kill') s += foe.board.length ? Math.max(...foe.board.map(c => c.atk + c.hp)) : -4;
  if (/heal:/.test(card.fx) && st.players[pi].hp > 22) s -= 2;
  if (card.faction === st.players[pi].lastFaction) s += 1;
  return s;
}
function pickTarget(st, pi, card) {
  const kind = needsTarget(card);
  if (!kind) {
    if (/freezeDmg/.test(card.fx)) {
      const foes = st.players[1 - pi].board.filter(c => !c.stealthOn);
      if (!foes.length) return 'none';
      const best = foes.sort((a, b) => effAtk(st, 1 - pi, b) - effAtk(st, 1 - pi, a))[0];
      return { type: 'creature', uid: best.uid, pi: 1 - pi };
    }
    return null;
  }
  const foe = st.players[1 - pi];
  const dmg = +(card.fx.match(/dmg:(\d+)/)?.[1] || 0);
  if (card.fx === 'kill') {
    const foes = foe.board.filter(c => !hasKw(st, 1 - pi, c, 'Ward') && !c.stealthOn);
    if (!foes.length) return 'none';
    const best = foes.sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
    return { type: 'creature', uid: best.uid, pi: 1 - pi };
  }
  if (dmg >= foe.hp + foe.armor) return { type: 'hero', pi: 1 - pi };
  const killable = foe.board.filter(c => c.hp <= dmg && !c.shieldUp && !hasKw(st, 1 - pi, c, 'Ward') && !c.stealthOn)
    .sort((a, b) => effAtk(st, 1 - pi, b) - effAtk(st, 1 - pi, a));
  if (killable.length && effAtk(st, 1 - pi, killable[0]) >= 3) return { type: 'creature', uid: killable[0].uid, pi: 1 - pi };
  const guards = foe.board.filter(c => hasKw(st, 1 - pi, c, 'Guard') && !c.frozen);
  if (guards.length && guards[0].hp <= dmg + 2) return { type: 'creature', uid: guards[0].uid, pi: 1 - pi };
  return { type: 'hero', pi: 1 - pi };
}
// Performs one AI action. Returns 'acted' or 'ended'.
export function aiStep(st, pi) {
  if (st.over || st.active !== pi) return 'ended';
  const p = st.players[pi], foe = st.players[1 - pi];
  // 1) Play the best affordable card (cheap first when Combo/Resonance pay off).
  const options = p.hand.map((id, i) => ({ card: CARD[id], i }))
    .filter(o => cardCost(st, pi, o.card) <= p.mana)
    .filter(o => o.card.kind !== 'c' || p.board.length < 7)
    .filter(o => o.card.kind !== 'r' || !p.relics.includes(o.card.fx.replace('relic:', '')))
    .sort((a, b) => cardScore(st, pi, b.card) - cardScore(st, pi, a.card));
  for (const o of options) {
    const target = pickTarget(st, pi, o.card);
    if (target === 'none') continue;
    if (o.card.kind === 't' && st.terrain === o.card.fx.replace('terrain:', '')) continue;
    if (playCard(st, pi, o.i, target)) return 'acted';
  }
  // 2) Hero power when it does something useful.
  if (!p.powerUsed && powerCost(st, pi) <= p.mana) {
    const need = powerNeedsTarget(p.faction);
    let target = null, useful = true;
    if (need === 'any') target = foe.hp + foe.armor <= 1 ? { type: 'hero', pi: 1 - pi }
      : (foe.board.find(c => c.hp === 1 && !c.shieldUp) ? { type: 'creature', uid: foe.board.find(c => c.hp === 1 && !c.shieldUp).uid, pi: 1 - pi } : { type: 'hero', pi: 1 - pi });
    if (need === 'creature') {
      const foes = foe.board.filter(c => !c.frozen && effAtk(st, 1 - pi, c) >= 3);
      if (foes.length) target = { type: 'creature', uid: foes[0].uid, pi: 1 - pi }; else useful = false;
    }
    if (p.faction === 'radiant' && p.hp >= p.maxHp - 1) useful = false;
    if (p.faction === 'verdant' && p.board.length >= 7) useful = false;
    if (useful && heroPower(st, pi, target)) return 'acted';
  }
  // 3) Attacks: lethal, then good trades, then face.
  const attackers = p.board.filter(c => canAttack(st, pi, c))
    .sort((a, b) => effAtk(st, pi, b) - effAtk(st, pi, a));
  for (const c of attackers) {
    const targets = attackTargets(st, pi, c);
    const atk = effAtk(st, pi, c);
    const heroT = targets.find(t => t.type === 'hero');
    const totalFace = attackers.reduce((s, x) => s + effAtk(st, pi, x), 0);
    if (heroT && totalFace >= foe.hp + foe.armor) { attack(st, pi, c.uid, heroT); return 'acted'; }
    const trades = targets.filter(t => t.type === 'creature').map(t => {
      const d = foe.board.find(x => x.uid === t.uid);
      const kills = atk >= d.hp && !d.shieldUp;
      const survives = effAtk(st, 1 - pi, d) < c.hp || c.shieldUp;
      const value = (kills ? effAtk(st, 1 - pi, d) + d.hp : 0) + (kills && survives ? 4 : 0) - (survives ? 0 : c.atk + c.hp * 0.6);
      return { t, d, value, kills };
    }).sort((a, b) => b.value - a.value);
    const mustTrade = !heroT; // a Guard is up
    if (trades.length && (mustTrade || (trades[0].kills && trades[0].value > 1))) {
      attack(st, pi, c.uid, trades[0].t); return 'acted';
    }
    if (heroT) { attack(st, pi, c.uid, heroT); return 'acted'; }
    if (trades.length) { attack(st, pi, c.uid, trades[0].t); return 'acted'; }
  }
  endTurn(st, pi);
  return 'ended';
}
export function aiTakeTurn(st, pi) {
  let guard = 0;
  while (!st.over && st.active === pi && guard++ < 60) {
    if (aiStep(st, pi) === 'ended') break;
  }
  if (!st.over && st.active === pi) endTurn(st, pi);
}
