// Aetherbound Legends — battle engine. Pure logic, no DOM.
import { CARD, CARDS, TOKENS, FACTIONS, WEATHERS, kwName, kwVal } from './data.js';

let UID = 1;
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function shuffle(arr, rng) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
export function buildDeck(faction, tier, rng, size = 30) {
  const pool = CARDS.filter(c => c.faction === faction || c.faction === 'neutral');
  const bag = [];
  for (const c of pool) {
    let w = c.faction === faction ? 3 : 2;
    if (c.rarity === 3) w = tier >= 2 ? 1 : 0;
    if (c.rarity === 2) w = tier >= 1 ? 2 : 1;
    if (c.kind === 't' || c.kind === 'r') w = Math.min(w, 1);
    for (let i = 0; i < w; i++) bag.push(c.id);
  }
  shuffle(bag, rng);
  const deck = [], counts = {};
  for (const id of bag) {
    const max = CARD[id].rarity === 3 ? 1 : 2;
    if ((counts[id] || 0) >= max) continue;
    counts[id] = (counts[id] || 0) + 1; deck.push(id);
    if (deck.length >= size) break;
  }
  return shuffle(deck, rng);
}
function mkPlayer(cfg) {
  return {
    name: cfg.name, faction: cfg.faction, hp: cfg.hp ?? 30, maxHp: cfg.hp ?? 30,
    armor: cfg.armor || 0, mana: 0, maxMana: cfg.startMana || 0,
    deck: [...(cfg.deck || [])], hand: [], board: [], relics: [...(cfg.relics || [])],
    powerUsed: false, fatigue: 0, cardsThisTurn: 0, lastFaction: null,
    isAI: !!cfg.isAI, boss: cfg.boss || null, heroPower: cfg.heroPower || null,
  };
}
export function newBattle(cfg) {
  const rng = mulberry(cfg.seed ?? 12345);
  const st = {
    rng, turn: 0, active: 0, players: [mkPlayer(cfg.you), mkPlayer(cfg.foe)],
    terrain: cfg.terrain || null, weather: cfg.weather ? WEATHERS[1 + Math.floor(rng() * 5)] : WEATHERS[0],
    weatherOn: !!cfg.weather, log: [], events: [], over: false, winner: null,
    mode: cfg.mode || 'duel', meta: cfg.meta || {}, maxTurns: 80,
  };
  if (cfg.trait) applyTrait(st, 1, cfg.trait);
  for (const p of st.players) if (p.relics.includes('crystal')) p.maxMana += 1;
  drawCards(st, 0, cfg.you.hand ? 0 : 3);
  drawCards(st, 1, cfg.foe.hand ? 0 : 4);
  if (cfg.you.hand) st.players[0].hand = [...cfg.you.hand];
  if (cfg.foe.hand) st.players[1].hand = [...cfg.foe.hand];
  if (cfg.you.board) for (const b of cfg.you.board) summon(st, 0, b[0], { atk: b[1], hp: b[2], ready: b[3] });
  if (cfg.foe.board) for (const b of cfg.foe.board) summon(st, 1, b[0], { atk: b[1], hp: b[2], ready: b[3] });
  if (cfg.foe.boss === 'drowned') { summon(st, 1, 't03', {}); summon(st, 1, 't03', {}); }
  startTurn(st, 0, true);
  return st;
}
function applyTrait(st, pi, trait) {
  const p = st.players[pi];
  if (trait.startsWith('armor:')) p.armor += +trait.split(':')[1];
  if (trait === 'extraCard') p.extraStart = true;
  if (trait.startsWith('terrain:')) st.terrain = trait.split(':')[1];
  if (trait.startsWith('relic:')) p.relics.push(trait.split(':')[1]);
}
export function log(st, msg) { st.log.unshift(msg); if (st.log.length > 30) st.log.pop(); st.events.push(msg); }
export function factionOf(id) { return FACTIONS.find(f => f.id === id); }
export function hasKw(st, pi, c, name) {
  if (c.kw.some(k => kwName(k) === name)) return true;
  const t = st.terrain;
  if (t === 'storm' && name === 'Rush') return true;
  if (t === 'umbral' && name === 'Lifesteal') return true;
  if (t === 'iron' && name === 'Guard') return true;
  if (t === 'verdant' && name === 'Regenerate') return true;
  if (st.weather.id === 'bloom' && name === 'Regenerate') return true;
  return false;
}
export function kwAmount(c, name) { const k = c.kw.find(k => kwName(k) === name); return k ? kwVal(k) : 0; }
export function effAtk(st, pi, c) {
  let a = c.atk;
  if (st.terrain === 'ember') a += 1;
  if (st.terrain === 'frost' && c.faction !== 'frost') a -= 1;
  if (st.weather.id === 'gale') a += 1;
  if (st.players[pi].relics.includes('might')) a += 1;
  const foe = st.players[pi];
  if (foe.boss === 'warden' && foe.hp <= foe.maxHp / 2) a += 2;
  return Math.max(0, a);
}
export function cardCost(st, pi, card) {
  let cost = card.cost;
  if (st.terrain === 'tide' && card.kind === 's') cost -= 1;
  if (st.weather.id === 'mist' && card.kind === 'c') cost -= 1;
  const p = st.players[pi];
  if (p.relics.includes('discount') && p.cardsThisTurn === 0) cost -= 1;
  return Math.max(0, cost);
}
export function powerCost(st, pi) {
  const p = st.players[pi];
  if (p.boss === 'warden') return 0;
  let c = 2;
  if (p.relics.includes('powercheap')) c -= 1;
  if (st.terrain === 'aether') c -= 1;
  return Math.max(0, c);
}
export function drawCards(st, pi, n) {
  const p = st.players[pi];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) { p.fatigue++; damageHero(st, pi, p.fatigue, null); log(st, `${p.name} takes ${p.fatigue} fatigue.`); continue; }
    if (p.hand.length >= 10) { p.deck.pop(); continue; }
    p.hand.push(p.deck.pop());
  }
}
export function summon(st, pi, cardId, opts = {}) {
  const p = st.players[pi];
  if (p.board.length >= 7) return null;
  const base = CARD[cardId] || TOKENS[cardId];
  if (!base) return null;
  const c = {
    uid: UID++, cardId, name: base.name, faction: base.faction, cost: base.cost,
    atk: opts.atk ?? base.atk, hp: opts.hp ?? base.hp, maxHp: opts.hp ?? base.hp,
    kw: [...base.kw], fx: base.fx, rarity: base.rarity,
    ready: !!opts.ready, attacksLeft: opts.ready ? (base.kw.includes('Fury') ? 2 : 1) : 0,
    frozen: false, shieldUp: base.kw.includes('Shield'), stealthOn: base.kw.includes('Stealth'),
    summonedTurn: st.turn,
  };
  if (p.relics.includes('hp1') && !opts.hp) { c.hp += 1; c.maxHp += 1; }
  if (p.boss === 'colossus' && !opts.hp) { c.atk += 1; c.hp += 1; c.maxHp += 1; }
  p.board.push(c);
  const foe = st.players[1 - pi];
  if (foe.relics.includes('frosttrap') && !foe.frosttrapUsed && st.active === pi && st.turn > 0) {
    foe.frosttrapUsed = true; c.frozen = true; log(st, `Winter's Heart freezes ${c.name}.`);
  }
  return c;
}
export function findCreature(st, uid) {
  for (let pi = 0; pi < 2; pi++) { const c = st.players[pi].board.find(x => x.uid === uid); if (c) return { c, pi }; }
  return null;
}
export function damageHero(st, pi, amount, sourcePi) {
  if (amount <= 0 || st.over) return;
  const p = st.players[pi];
  const absorbed = Math.min(p.armor, amount);
  p.armor -= absorbed; p.hp -= (amount - absorbed);
  if (sourcePi !== null && sourcePi !== undefined) st.lastHit = { amount, by: sourcePi };
  checkOver(st);
}
export function healHero(st, pi, amount) { const p = st.players[pi]; p.hp = Math.min(p.maxHp, p.hp + amount); }
export function damageCreature(st, pi, c, amount, opts = {}) {
  if (amount <= 0) return 0;
  if (c.shieldUp) { c.shieldUp = false; log(st, `${c.name}'s Shield absorbs the blow.`); return 0; }
  c.hp -= amount;
  if (opts.venom) c.hp = Math.min(c.hp, 0);
  if (opts.frostbite && c.hp > 0) c.frozen = true;
  return amount;
}
function checkOver(st) {
  const [a, b] = st.players;
  if (a.hp <= 0 && b.hp <= 0) { st.over = true; st.winner = -1; }
  else if (b.hp <= 0) { st.over = true; st.winner = 0; }
  else if (a.hp <= 0) { st.over = true; st.winner = 1; }
}
export function sweepDeaths(st) {
  let again = true;
  while (again && !st.over) {
    again = false;
    for (let pi = 0; pi < 2; pi++) {
      const dead = st.players[pi].board.filter(c => c.hp <= 0);
      if (!dead.length) continue;
      again = true;
      st.players[pi].board = st.players[pi].board.filter(c => c.hp > 0);
      for (const c of dead) {
        log(st, `${c.name} falls.`);
        if (st.players[1 - pi].relics.includes('soulheal')) healHero(st, 1 - pi, 1);
        if (c.kw.some(k => kwName(k) === 'Echo') && c.fx) applyFx(st, pi, c.fx, null, c);
      }
    }
    checkOver(st);
  }
}
function spellBonus(st, pi, isSpell) { return isSpell && st.players[pi].relics.includes('spelldmg') ? 1 : 0; }
export function applyFx(st, pi, fx, target, source) {
  if (!fx) return;
  const foe = 1 - pi, isSpell = source && source.kind === 's';
  const bonus = spellBonus(st, pi, isSpell);
  const m = (re) => fx.match(re);
  let x;
  if ((x = m(/dmgFoeAll:(\d+)/))) for (const c of [...st.players[foe].board]) damageCreature(st, foe, c, +x[1] + bonus);
  else if ((x = m(/dmgAll:(\d+)/))) for (let q = 0; q < 2; q++) for (const c of [...st.players[q].board]) damageCreature(st, q, c, +x[1] + bonus);
  if ((x = m(/freezeAll:(\d+)/))) for (const c of [...st.players[foe].board]) { c.frozen = true; damageCreature(st, foe, c, +x[1] + bonus); }
  if ((x = m(/chain:(\d+)/))) {
    let n = +x[1] + bonus;
    while (n-- > 0 && !st.over) {
      const targets = [...st.players[foe].board.filter(c => c.hp > 0).map(c => ({ t: 'c', c })), { t: 'h' }];
      const pick = targets[Math.floor(st.rng() * targets.length)];
      if (pick.t === 'h') damageHero(st, foe, 1, pi); else damageCreature(st, foe, pick.c, 1);
      sweepDeaths(st);
    }
  }
  if (fx === 'kill' && target?.type === 'creature') { const f = findCreature(st, target.uid); if (f) f.c.hp = Math.min(f.c.hp, 0); }
  if ((x = m(/freezeDmg:(\d+)/)) && target?.type === 'creature') { const f = findCreature(st, target.uid); if (f) { f.c.frozen = true; damageCreature(st, f.pi, f.c, +x[1] + bonus); } }
  else if ((x = m(/(?:^|[^A-Za-z])dmg:(\d+)/)) && target) {
    if (target.type === 'hero') damageHero(st, target.pi, +x[1] + bonus, pi);
    else { const f = findCreature(st, target.uid); if (f) damageCreature(st, f.pi, f.c, +x[1] + bonus); }
  }
  if ((x = m(/dmgHero:(\d+)/))) damageHero(st, foe, +x[1] + bonus, pi);
  if ((x = m(/drain:(\d+)/))) { damageHero(st, foe, +x[1], pi); healHero(st, pi, +x[1]); }
  if ((x = m(/heal:(\d+)/))) healHero(st, pi, +x[1]);
  if (fx.includes('healDraw')) { healHero(st, pi, 2); drawCards(st, pi, 1); }
  if ((x = m(/draw:(\d+)/))) drawCards(st, pi, +x[1]);
  if ((x = m(/armor:(\d+)/))) st.players[pi].armor += +x[1];
  if ((x = m(/summon:(\w+):(\d+)/))) for (let i = 0; i < +x[2]; i++) summon(st, pi, x[1], {});
  if ((x = m(/buffAll:(\d+):(\d+)/))) for (const c of st.players[pi].board) { c.atk += +x[1]; c.hp += +x[2]; c.maxHp += +x[2]; }
  if (fx.includes('freezeRandom')) { const b = st.players[foe].board; if (b.length) b[Math.floor(st.rng() * b.length)].frozen = true; }
  if (fx === 'arc') { const b = st.players[foe].board; if (b.length) damageCreature(st, foe, b[Math.floor(st.rng() * b.length)], 1); damageHero(st, foe, 1, pi); }
  if (fx === 'rime' && target?.type === 'creature') { const f = findCreature(st, target.uid); if (f) { f.c.frozen = true; damageCreature(st, f.pi, f.c, 1); } }
  sweepDeaths(st); checkOver(st);
}
export function needsTarget(card) {
  if (card.kind === 's' && /(^|[^A-Za-z])dmg:\d/.test(card.fx)) return 'any';
  if (card.fx === 'kill' || /freezeDmg/.test(card.fx)) return 'creature';
  return null;
}
export function legalTargets(st, pi, kind) {
  const out = [];
  for (let q = 0; q < 2; q++) for (const c of st.players[q].board)
    if (!(q !== pi && (hasKw(st, q, c, 'Ward') || c.stealthOn))) out.push({ type: 'creature', uid: c.uid, pi: q });
  if (kind === 'any') { out.push({ type: 'hero', pi: 0 }, { type: 'hero', pi: 1 }); }
  return out;
}
export function playCard(st, pi, handIdx, target) {
  const p = st.players[pi];
  const card = CARD[p.hand[handIdx]];
  if (!card || st.over || st.active !== pi) return false;
  const cost = cardCost(st, pi, card);
  if (cost > p.mana) return false;
  if (card.kind === 'c' && p.board.length >= 7) return false;
  if (card.kind === 'r' && p.relics.includes(card.fx.replace('relic:', ''))) return false;
  p.mana -= cost;
  p.hand.splice(handIdx, 1);
  const combo = p.cardsThisTurn > 0;
  const resonance = p.lastFaction === card.faction && card.faction !== 'neutral';
  p.cardsThisTurn++;
  log(st, `${p.name} plays ${card.name}.`);
  if (card.kind === 'c') {
    const c = summon(st, pi, card.id, {});
    if (c) {
      if (combo && card.kw.includes('Combo')) { c.atk += 1; c.hp += 1; c.maxHp += 1; log(st, `Combo! ${c.name} gains +1/+1.`); }
      if (resonance && card.kw.includes('Resonance')) { c.atk += 1; c.hp += 1; c.maxHp += 1; log(st, `Resonance! ${c.name} gains +1/+1.`); }
      if (hasKw(st, pi, c, 'Swift') || hasKw(st, pi, c, 'Rush')) { c.ready = true; c.attacksLeft = c.kw.includes('Fury') ? 2 : 1; }
      if (c.kw.includes('Inspire')) for (const o of p.board) if (o !== c) o.atk += 1;
      const aegis = kwAmount(c, 'Aegis'); if (aegis) p.armor += aegis;
      if (c.kw.some(k => kwName(k) === 'Surge') && card.fx) applyFx(st, pi, card.fx, target, card);
    }
  } else if (card.kind === 's') applyFx(st, pi, card.fx, target, card);
  else if (card.kind === 'r') { const rid = card.fx.replace('relic:', ''); p.relics.push(rid); if (rid === 'crystal') { p.maxMana = Math.min(10, p.maxMana + 1); p.mana += 1; } log(st, `${p.name} attunes ${card.name}.`); }
  else if (card.kind === 't') { st.terrain = card.fx.replace('terrain:', ''); log(st, `The battlefield becomes ${card.name}.`); }
  p.lastFaction = card.faction;
  sweepDeaths(st); checkOver(st);
  return true;
}
export function canAttack(st, pi, c) {
  return st.active === pi && !st.over && c.ready && c.attacksLeft > 0 && !c.frozen && effAtk(st, pi, c) > 0;
}
export function attackTargets(st, pi, c) {
  const foe = 1 - pi;
  const guards = st.players[foe].board.filter(x => hasKw(st, foe, x, 'Guard') && !x.frozen && !x.stealthOn);
  const rushOnly = c.summonedTurn === st.turn && !hasKw(st, pi, c, 'Swift') && hasKw(st, pi, c, 'Rush');
  if (guards.length) return guards.map(x => ({ type: 'creature', uid: x.uid, pi: foe }));
  const out = st.players[foe].board.filter(x => !x.stealthOn).map(x => ({ type: 'creature', uid: x.uid, pi: foe }));
  if (!rushOnly) out.push({ type: 'hero', pi: foe });
  return out;
}
export function attack(st, pi, uid, target) {
  const found = findCreature(st, uid);
  if (!found || found.pi !== pi) return false;
  const c = found.c;
  if (!canAttack(st, pi, c)) return false;
  if (!attackTargets(st, pi, c).some(t => t.type === target.type && t.uid === target.uid && t.pi === target.pi)) return false;
  const foe = 1 - pi;
  c.attacksLeft--; c.stealthOn = false;
  const atk = effAtk(st, pi, c);
  log(st, `${c.name} attacks ${target.type === 'hero' ? st.players[foe].name : findCreature(st, target.uid).c.name}.`);
  if (target.type === 'hero') {
    damageHero(st, foe, atk, pi);
    if (hasKw(st, pi, c, 'Lifesteal')) healHero(st, pi, atk);
  } else {
    const d = findCreature(st, target.uid).c;
    const defAtk = effAtk(st, foe, d);
    const dealt = damageCreature(st, foe, d, atk, { venom: hasKw(st, pi, c, 'Venom'), frostbite: hasKw(st, pi, c, 'Frostbite') });
    if (hasKw(st, pi, c, 'Lifesteal') && dealt) healHero(st, pi, dealt);
    if (hasKw(st, pi, c, 'Pierce') && d.hp <= 0 && dealt > 0) {
      const realExcess = atk - Math.max(0, d.hp + dealt);
      if (realExcess > 0) damageHero(st, foe, realExcess, pi);
    }
    damageCreature(st, pi, c, defAtk, { venom: hasKw(st, foe, d, 'Venom'), frostbite: hasKw(st, foe, d, 'Frostbite') });
    const thorns = kwAmount(d, 'Thorns'); if (thorns) damageCreature(st, pi, c, thorns);
    if (hasKw(st, foe, d, 'Lifesteal') && defAtk) healHero(st, foe, defAtk);
  }
  sweepDeaths(st); checkOver(st);
  return true;
}
export function heroPower(st, pi, target) {
  const p = st.players[pi];
  if (st.over || st.active !== pi || p.powerUsed) return false;
  const cost = powerCost(st, pi);
  if (cost > p.mana) return false;
  const fac = factionOf(p.faction);
  const fx = p.heroPower || fac.powerFx;
  p.mana -= cost; p.powerUsed = true;
  log(st, `${p.name} uses ${fac.power}.`);
  applyFx(st, pi, fx, target, null);
  return true;
}
export function powerNeedsTarget(faction) {
  return faction === 'ember' ? 'any' : faction === 'frost' ? 'creature' : null;
}
export function startTurn(st, pi, first = false) {
  st.active = pi;
  if (pi === 0) st.turn++;
  const p = st.players[pi];
  p.maxMana = Math.min(10, p.maxMana + (first && pi === 0 ? 1 : 1));
  if (first) p.maxMana = Math.max(p.maxMana, 1);
  p.mana = p.maxMana;
  p.powerUsed = false; p.cardsThisTurn = 0; p.lastFaction = null;
  st.players[1 - pi].frosttrapUsed = false;
  for (const c of p.board) {
    if (c.frozen) { c.frozen = false; c.ready = false; c.attacksLeft = 0; }
    else { c.ready = true; c.attacksLeft = c.kw.includes('Fury') ? 2 : 1; }
    const regen = kwAmount(c, 'Regenerate') || (hasKw(st, pi, c, 'Regenerate') ? 1 : 0);
    if (regen) c.hp = Math.min(c.maxHp, c.hp + regen);
  }
  if (!first) drawCards(st, pi, 1 + (st.terrain === 'bazaar' ? 1 : 0));
  if (p.relics.includes('regenhero')) healHero(st, pi, 1);
  if (p.relics.includes('armorup')) p.armor += 2;
  if (st.terrain === 'radiant') healHero(st, pi, 1);
  if (p.boss === 'scorch' && !first) { damageHero(st, 1 - pi, 1, pi); if (st.turn % 3 === 0) summon(st, pi, 'imp', {}); }
  if (p.boss === 'drowned' && !first) healHero(st, pi, 2);
  if (p.boss === 'colossus' && !first) summon(st, pi, 'sprout', {});
  if (pi === 0 && !first && st.weatherOn) {
    const warden = st.players.some(x => x.boss === 'warden');
    if (warden || st.turn % 2 === 0) {
      st.weather = WEATHERS[1 + Math.floor(st.rng() * 5)];
      log(st, `Weather shifts: ${st.weather.name}.`);
      if (st.weather.id === 'embers') { damageHero(st, 0, 1, null); damageHero(st, 1, 1, null); }
      if (st.weather.id === 'frostfall') {
        const all = [...st.players[0].board, ...st.players[1].board];
        if (all.length) all[Math.floor(st.rng() * all.length)].frozen = true;
      }
    }
  }
  if (st.turn > st.maxTurns) { st.over = true; st.winner = st.players[0].hp >= st.players[1].hp ? 0 : 1; }
  sweepDeaths(st); checkOver(st);
}
export function endTurn(st, pi) {
  if (st.over || st.active !== pi) return false;
  log(st, `${st.players[pi].name} ends their turn.`);
  startTurn(st, 1 - pi);
  return true;
}
