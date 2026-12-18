// Aetherbound Legends — app shell, modes, progression, input.
import { CARDS, CARD, FACTIONS, RIVALS, ACTS, PUZZLES, BOSS_TEXT, RELIC_TEXT } from './data.js';
import { newBattle, buildDeck, mulberry, shuffle, playCard, attack, heroPower, endTurn, needsTarget, legalTargets, attackTargets, canAttack, powerNeedsTarget, summon } from './engine.js';
import { aiStep } from './ai.js';
import { lobbyHTML, campaignHTML, puzzlesHTML, codexHTML, achievementsHTML, battleHTML, pickHTML, choiceHTML, sealedHTML, tournamentHTML, helpHTML, esc } from './render.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const today = new Date().toISOString().slice(0, 10);
const defaultSave = () => ({
  faction: 'ember', campaign: Array(16).fill(0), achievements: [], seenCards: [],
  puzzlesSolved: [], stats: { wins: 0, losses: 0, games: 0, cardsPlayed: 0 },
  best: { endless: 0, survival: 0 }, daily: { date: '', won: false },
  draftBest: 0, sealedWins: 0, tourneyWins: 0, muted: false,
});
let save = defaultSave();
try { const raw = localStorage.getItem('aetherbound-save-v1'); if (raw) save = { ...defaultSave(), ...JSON.parse(raw) }; } catch {}
const app = {
  save, today, screen: 'lobby', scene: 'lobby', battle: null, vp: 0, sel: null,
  interactive: false, result: null, resultAction: null, passScreen: null,
  battleTitle: '', bossText: '', meta: {}, ctx: null, help: false,
  codexFilter: 'all', pick: null, choice: null, sealed: null, tourney: null,
  draft: null, endless: null, survival: null, toast: null, aiTimer: null, ended: false,
};
window.__aetherbound = app;
setMuted(save.muted);
function persist() { if (!SHOT) try { localStorage.setItem('aetherbound-save-v1', JSON.stringify(save)); } catch {} }
function toast(msg) { app.toast = msg; render(); setTimeout(() => { if (app.toast === msg) { app.toast = null; render(); } }, 3400); }
function unlock(id, label) {
  if (!save.achievements.includes(id)) { save.achievements.push(id); toast(`🏅 Achievement: ${label}`); sfx.coin(); persist(); }
}
function seeCards(ids) {
  let changed = false;
  for (const id of ids) if (CARD[id] && !save.seenCards.includes(id)) { save.seenCards.push(id); changed = true; }
  if (save.seenCards.length >= 64) unlock('collector_64', 'Collector');
  if (changed) persist();
}
function render() {
  document.body.dataset.scene = app.scene;
  const el = document.getElementById('app');
  let html = '';
  if (app.screen === 'lobby') html = lobbyHTML(app);
  else if (app.screen === 'campaign') html = campaignHTML(app);
  else if (app.screen === 'puzzles') html = puzzlesHTML(app);
  else if (app.screen === 'codex') html = codexHTML(app);
  else if (app.screen === 'achievements') html = achievementsHTML(app);
  else if (app.screen === 'battle') html = battleHTML(app);
  else if (app.screen === 'pick') html = pickHTML(app);
  else if (app.screen === 'choice') html = choiceHTML(app);
  else if (app.screen === 'sealed') html = sealedHTML(app);
  else if (app.screen === 'tournament') html = tournamentHTML(app);
  if (app.help && app.screen !== 'lobby') html += helpHTML();
  if (app.toast) html += `<div class="toast">${esc(app.toast)}</div>`;
  el.innerHTML = html;
}
function go(screen, scene = 'lobby') { app.screen = screen; app.scene = scene; app.help = false; render(); }
function rngSeed() { return (Math.random() * 1e9) | 0; }
function playerCfg(extra = {}) {
  const f = FACTIONS.find(x => x.id === save.faction);
  return { name: f.hero, faction: f.id, hp: 30, deck: buildDeck(f.id, 2, mulberry(rngSeed())), ...extra };
}
function startBattle(cfg, ctx) {
  clearTimeout(app.aiTimer);
  app.battle = newBattle(cfg);
  app.ctx = ctx; app.vp = 0; app.sel = null; app.result = null; app.resultAction = null;
  app.passScreen = null; app.ended = false;
  app.battleTitle = ctx.title; app.bossText = ctx.bossText || ''; app.meta = ctx.meta || {};
  app.interactive = true;
  seeCards([...app.battle.players[0].hand, ...app.battle.players[1].board.map(c => c.cardId)]);
  go('battle', ctx.scene || 'lobby');
  sfx.turn();
}
function afterAction() {
  const st = app.battle;
  seeCards([...st.players[0].hand, ...st.players[0].board.map(c => c.cardId), ...st.players[1].board.map(c => c.cardId)]);
  if (st.lastHit && st.lastHit.amount >= 10 && st.lastHit.by === 0) unlock('overkill', 'Overkill');
  if (st.players[0].cardsThisTurn >= 4) unlock('combo_4', 'Fourfold Combo');
  render();
  if (st.over && !app.ended) { app.ended = true; setTimeout(onBattleEnd, 650); return; }
  maybeAI();
}
function maybeAI() {
  const st = app.battle;
  if (!st || st.over || SHOT || app.ctx?.hotseat || app.ctx?.puzzle !== undefined) { app.interactive = !!st && !st.over; return; }
  if (st.active === 1) {
    app.interactive = false; render();
    clearTimeout(app.aiTimer);
    app.aiTimer = setTimeout(() => {
      if (!app.battle || app.battle.over) return;
      const before = app.battle.log[0];
      aiStep(app.battle, 1);
      if (/attacks|falls/.test(app.battle.log[0] || '')) sfx.attack(); else if (app.battle.log[0] !== before) sfx.play();
      afterAction();
    }, 620);
  } else { app.interactive = true; render(); }
}
function onBattleEnd() {
  const st = app.battle, ctx = app.ctx;
  const win = st.winner === 0, draw = st.winner === -1;
  app.interactive = false;
  if (ctx.hotseat) {
    app.result = { win: true, text: `${st.players[st.winner].name} wins the hotseat duel!`, primary: 'Rematch' };
    app.resultAction = () => startHotseat();
    sfx.win(); render(); return;
  }
  save.stats.games++;
  if (win) { save.stats.wins++; unlock('first_win', 'First Legend'); } else save.stats.losses++;
  persist();
  win ? sfx.win() : sfx.lose();
  ctx.onEnd(win, draw, st);
  render();
}
function showResult(r, action) { app.result = r; app.resultAction = action; }
// ---------------- modes ----------------
function startCampaign(i) {
  const r = RIVALS[i], act = Math.floor(i / 4), rng = mulberry(rngSeed());
  startBattle({
    seed: rngSeed(), weather: act >= 1, trait: r.trait || null, mode: 'campaign',
    you: playerCfg(), foe: { name: r.name, faction: r.faction, hp: r.hp, deck: buildDeck(r.faction, r.tier, rng), isAI: true, boss: r.boss || null },
  }, {
    title: `${ACTS[act].name.split(' — ')[1]} · ${r.name}`, scene: ACTS[act].scene, bossText: r.boss ? BOSS_TEXT[r.boss] : '',
    onEnd(win, draw, st) {
      if (win) {
        const stars = st.players[0].hp >= 20 ? 3 : st.players[0].hp >= 10 ? 2 : 1;
        save.campaign[i] = Math.max(save.campaign[i], stars); persist();
        if (i === 3) unlock('campaign_4', 'Ashes to Ashes');
        if (i === 7) unlock('campaign_8', 'Courtier');
        if (i === 11) unlock('campaign_12', 'Forest Friend');
        if (i === 15) unlock('campaign_16', 'Aetherbound');
        showResult({ win, stars, text: i === 15 ? 'Kaelith lowers her blade. The sky, at last, holds.' : `${r.name} is defeated. The road onward opens.`,
          sub: `You finished on ${st.players[0].hp} health.`, primary: i < 15 ? 'Next Rival →' : 'Campaign Map' },
          () => i < 15 ? startCampaign(i + 1) : go('campaign'));
      } else showResult({ win, draw, text: `“${r.quote}”`, sub: 'Rebuild, rethink, return. The rival waits.', primary: 'Retry Duel' }, () => startCampaign(i));
    },
  });
}
function foeCfg(faction, hp, tier, name) {
  return { name: name || FACTIONS.find(f => f.id === faction).hero, faction, hp, deck: buildDeck(faction, tier, mulberry(rngSeed())), isAI: true };
}
function startDaily() {
  const seed = [...today].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  const r = RIVALS[seed % 16];
  startBattle({ seed, weather: true, you: playerCfg({ deck: buildDeck(save.faction, 2, mulberry(seed)) }),
    foe: { name: r.name, faction: r.faction, hp: 32, deck: buildDeck(r.faction, 2, mulberry(seed + 1)), isAI: true } },
  { title: `Daily Duel · ${today} · ${r.name}`, scene: 'daily', onEnd(win, draw) {
      save.daily = { date: today, won: win || save.daily.won && save.daily.date === today }; persist();
      if (win) unlock('daily_win', 'Creature of Habit');
      showResult({ win, draw, text: win ? 'Today\'s trial is yours. Come back tomorrow for a new sky.' : 'Today\'s sky was unkind. The trial resets at dawn.', primary: 'Lobby' }, () => go('lobby'));
    } });
}
function startEndless(wave = 1, hp = 30) {
  app.endless = { wave, hp };
  const faction = FACTIONS[(wave + 2) % 8].id;
  startBattle({ seed: rngSeed(), weather: wave >= 3, you: playerCfg({ hp }),
    foe: foeCfg(faction, 24 + wave * 2, Math.min(3, 1 + Math.floor(wave / 2))) },
  { title: `Endless Waves · Wave ${wave}`, scene: 'puzzle', onEnd(win, draw, st) {
      save.best.endless = Math.max(save.best.endless, win ? wave : wave - 1); persist();
      if (wave >= 5 && win) unlock('endless_5', 'Wave Rider');
      if (win) showResult({ win, text: `Wave ${wave} broken. The next is already forming…`, sub: 'Surviving mends you for 8.', primary: `Wave ${wave + 1} →` },
        () => startEndless(wave + 1, Math.min(30, st.players[0].hp + 8)));
      else showResult({ win, draw, text: `The waves close over you at wave ${wave}.`, sub: `Best: wave ${save.best.endless}.`, primary: 'Try Again' }, () => startEndless(1, 30));
    } });
}
function startSurvival(round = 1, hp = 30, deck = null, relics = []) {
  app.survival = { round, hp, deck: deck || playerCfg().deck, relics };
  const faction = FACTIONS[(round * 3 + 1) % 8].id;
  startBattle({ seed: rngSeed(), weather: round >= 4, you: playerCfg({ hp, deck: [...app.survival.deck], relics: [...relics] }),
    foe: foeCfg(faction, 26 + round * 2, Math.min(3, Math.floor(round / 2))) },
  { title: `Survival · Round ${round} · ♥ ${hp} carries over`, scene: 'survival', onEnd(win, draw, st) {
      save.best.survival = Math.max(save.best.survival, win ? round : round - 1); persist();
      if (win && round >= 8) unlock('survival_8', 'Unbroken');
      if (!win) { showResult({ win, draw, text: `You fall in round ${round}. The dark keeps the rest.`, sub: `Best: round ${save.best.survival}.`, primary: 'New Run' }, () => startSurvival(1, 30)); return; }
      const hpNow = st.players[0].hp;
      showResult({ win, text: `Round ${round} survived on ${hpNow} health. Choose a boon before the dark returns.`, primary: 'Choose Boon →' }, () => survivalBoon(round + 1, hpNow));
    } });
}
function survivalBoon(round, hp) {
  const rng = mulberry(rngSeed());
  const epics = CARDS.filter(c => c.rarity >= 2 && (c.faction === save.faction || c.faction === 'neutral'));
  const epic = epics[Math.floor(rng() * epics.length)];
  const relicCards = CARDS.filter(c => c.kind === 'r' && !app.survival.relics.includes(c.fx.replace('relic:', '')));
  const relic = relicCards[Math.floor(rng() * relicCards.length)];
  app.choice = { title: `Survival · Round ${round}`, sub: `Health carries over: ♥ ${hp}/30. Pick one boon.`,
    options: [
      { icon: '♥', name: 'Mend Wounds', desc: `Heal 10 (to ${Math.min(30, hp + 10)}).`, faction: 'radiant' },
      { icon: '◆', name: relic.name, desc: RELIC_TEXT[relic.fx.replace('relic:', '')], faction: relic.faction },
      { icon: '✦', name: `Add ${epic.name}`, desc: `A ${epic.cost}-mana ${epic.kind === 'c' ? `${epic.atk}/${epic.hp} creature` : 'card'} joins your deck for the rest of the run.`, faction: epic.faction },
    ],
    onPick(i) {
      let h = hp; const deck = [...app.survival.deck], relics = [...app.survival.relics];
      if (i === 0) h = Math.min(30, hp + 10);
      if (i === 1) relics.push(relic.fx.replace('relic:', ''));
      if (i === 2) deck.push(epic.id);
      sfx.coin(); startSurvival(round, h, deck, relics);
    } };
  go('choice', 'survival');
}
// Draft Arena
function draftOffer(rng) {
  const pool = CARDS.filter(c => c.faction === save.faction || c.faction === 'neutral');
  const bag = [];
  for (const c of pool) { const w = c.rarity === 3 ? 1 : c.rarity === 2 ? 3 : c.rarity === 1 ? 5 : 7; for (let i = 0; i < w; i++) bag.push(c.id); }
  const out = new Set();
  while (out.size < 3) out.add(bag[Math.floor(rng() * bag.length)]);
  return [...out];
}
function startDraft() {
  app.draft = { picks: [], relics: [], wins: 0, losses: 0, hp: 30, node: 0, rng: mulberry(rngSeed()) };
  draftPick();
}
function draftPick() {
  const d = app.draft, n = d.picks.length;
  if (n >= 18) return draftRelic();
  const curve = Array(8).fill(0);
  for (const id of d.picks) curve[Math.min(7, CARD[id].cost)]++;
  const fac = d.picks.filter(id => CARD[id].faction === save.faction).length;
  app.pick = { title: `Draft Arena · Pick ${n + 1} of 18`, sub: 'Choose one card for your deck. Mind your mana curve and faction mix.',
    options: draftOffer(d.rng), curve, note: `Deck so far: ${n} cards · ${fac} ${FACTIONS.find(f => f.id === save.faction).name.split(' ')[0]} · ${n - fac} Neutral. Six faction commons will round out the deck.`,
    onPick(id) { d.picks.push(id); seeCards([id]); sfx.draw(); draftPick(); } };
  go('pick', 'draft');
}
function draftRelic() {
  const d = app.draft;
  const relics = shuffle(CARDS.filter(c => c.kind === 'r'), d.rng).slice(0, 3).map(c => c.id);
  app.pick = { title: 'Draft Arena · Choose a Relic', sub: 'Your deck is forged. Attune one lasting relic before the nodes begin.',
    options: relics, note: 'Then: battle, battle, rest, battle, battle, shop… 9 wins crown you, 3 losses end the run. Health carries between battles.',
    onPick(id) { d.relics.push(CARD[id].fx.replace('relic:', '')); draftNode(); } };
  go('pick', 'draft');
}
const DRAFT_NODES = ['battle','battle','rest','battle','battle','shop','battle','battle','rest','battle','battle','shop','battle','battle','battle'];
function draftNode() {
  const d = app.draft;
  if (d.wins >= 9 || d.losses >= 3) {
    save.draftBest = Math.max(save.draftBest, d.wins); persist();
    if (d.wins >= 9) unlock('draft_9', 'Arena Champion');
    app.choice = { title: d.wins >= 9 ? '🏆 Arena Champion!' : 'The run ends', sub: `Final record: ${d.wins} wins · ${d.losses} losses.`,
      options: [{ icon: '♠', name: 'New Draft Run', desc: 'Eighteen fresh picks await.', faction: save.faction }],
      onPick: () => startDraft() };
    go('choice', 'draft'); return;
  }
  const kind = DRAFT_NODES[Math.min(d.node, DRAFT_NODES.length - 1)];
  const nodes = DRAFT_NODES.slice(0, 12).map((k, i) => ({ icon: k === 'battle' ? '⚔' : k === 'rest' ? '♥' : '◆', label: k, state: i < d.node ? 'done' : i === d.node ? 'now' : '' }));
  if (kind === 'battle') {
    const faction = FACTIONS[Math.floor(d.rng() * 8)].id;
    const commons = CARDS.filter(c => c.faction === save.faction && c.rarity === 0 && c.kind === 'c').slice(0, 6).map(c => c.id);
    const deck = shuffle([...d.picks, ...commons], mulberry(rngSeed()));
    startBattle({ seed: rngSeed(), weather: d.wins >= 4, you: playerCfg({ hp: d.hp, deck, relics: [...d.relics] }),
      foe: foeCfg(faction, 26 + d.wins, Math.min(3, Math.floor(d.wins / 3))) },
    { title: `Draft Arena · ${d.wins}W–${d.losses}L · Node ${d.node + 1}`, scene: 'draft', onEnd(win, draw, st) {
        d.node++;
        if (win) { d.wins++; d.hp = Math.min(30, st.players[0].hp + 4); } else { d.losses++; d.hp = 30; }
        save.draftBest = Math.max(save.draftBest, d.wins); persist();
        showResult({ win, draw, text: win ? `Victory ${d.wins} of 9. You mend 4 between nodes.` : `Defeat ${d.losses} of 3. You return at full health.`,
          sub: `Record: ${d.wins}W – ${d.losses}L`, primary: 'Next Node →' }, () => draftNode());
      } });
    return;
  }
  if (kind === 'rest') {
    app.choice = { title: 'Rest Node', sub: `Record ${d.wins}W–${d.losses}L · ♥ ${d.hp}/30`, nodes,
      options: [
        { icon: '♥', name: 'Rest & Mend', desc: `Heal 12 (to ${Math.min(30, d.hp + 12)}).`, faction: 'radiant' },
        { icon: '✦', name: 'Train', desc: 'Add a random Epic from your faction to your deck.', faction: save.faction },
      ], onPick(i) {
        d.node++;
        if (i === 0) d.hp = Math.min(30, d.hp + 12);
        else { const epics = CARDS.filter(c => c.rarity === 2 && c.faction === save.faction); d.picks.push(epics[Math.floor(d.rng() * epics.length)].id); }
        sfx.heal(); draftNode();
      } };
    go('choice', 'draft'); return;
  }
  const wares = draftOffer(d.rng).map(id => CARD[id].rarity < 2 ? CARDS.find(c => c.rarity === 2 && c.faction === save.faction).id : id);
  app.pick = { title: 'Shop Node', sub: `Record ${d.wins}W–${d.losses}L · the merchant offers one treasure, free to a legend.`,
    options: [...new Set(wares)].slice(0, 3), note: 'Chosen card joins your deck for the rest of the run.',
    onPick(id) { d.node++; d.picks.push(id); sfx.coin(); draftNode(); } };
  go('pick', 'draft');
}
// Sealed
function startSealed() {
  const rng = mulberry(rngSeed());
  const pool = [];
  for (let pack = 0; pack < 6; pack++) for (let i = 0; i < 5; i++) {
    const wantRare = i === 4;
    const candidates = CARDS.filter(c => (c.faction === save.faction || c.faction === 'neutral' || rng() < 0.25) && (wantRare ? c.rarity >= 1 : c.rarity <= 1));
    pool.push(candidates[Math.floor(rng() * candidates.length)].id);
  }
  const legends = shuffle(CARDS.filter(c => c.rarity === 3), rng).slice(0, 3).map(c => c.id);
  app.sealed = { pool, legends, chosenLegend: null };
  seeCards(pool);
  go('sealed', 'sealed');
}
function sealedDuel() {
  const d = app.sealed;
  const deck = shuffle([...d.pool, d.legends[d.chosenLegend]], mulberry(rngSeed()));
  const faction = FACTIONS[Math.floor(Math.random() * 8)].id;
  startBattle({ seed: rngSeed(), weather: true, you: playerCfg({ deck }), foe: foeCfg(faction, 30, 2) },
  { title: 'Sealed Vault Duel', scene: 'sealed', onEnd(win, draw) {
      if (win) { save.sealedWins++; persist(); unlock('sealed_win', 'Sealed Fate'); }
      showResult({ win, draw, text: win ? 'Your vault-forged deck prevails!' : 'The rival vault was deeper today.', primary: 'Open New Packs' }, () => startSealed());
    } });
}
// Tournament
function startTournament() {
  const rng = mulberry(rngSeed());
  const names = shuffle(RIVALS.filter(r => !r.boss).map(r => r.name), rng).slice(0, 7);
  app.tourney = { names: ['You', ...names], sf: [], fin: [], champion: null, eliminated: [], round: 0,
    status: 'Quarter-final: your first opponent awaits.', nextLabel: 'Play Quarter-final' };
  go('tournament', 'tournament');
}
function tourneyBattle() {
  const t = app.tourney, round = t.round;
  const rivalName = t.names[1 + round * 2] || RIVALS[round * 5].name;
  const rival = RIVALS.find(r => r.name === rivalName) || RIVALS[0];
  const labels = ['Quarter-final', 'Semi-final', 'FINAL'];
  startBattle({ seed: rngSeed(), weather: round === 2, terrain: round === 2 ? 'iron' : null,
    you: playerCfg(), foe: foeCfg(rival.faction, 28 + round * 4, 1 + round, rival.name) },
  { title: `Tournament · ${labels[round]} vs ${rival.name}`, scene: 'tournament',
    meta: { bracket: `${labels[round]} · ${'✓ '.repeat(round)}${round === 2 ? '· one duel from glory' : ''}` },
    onEnd(win, draw) {
      if (!win) {
        t.eliminated.push('You'); t.status = `Eliminated in the ${labels[round].toLowerCase()} by ${rival.name}.`;
        t.nextLabel = 'New Tournament'; t.round = -1;
        showResult({ win, draw, text: `${rival.name} advances. The crowd applauds your run.`, primary: 'View Bracket' }, () => go('tournament', 'tournament'));
        return;
      }
      t.eliminated.push(rival.name);
      if (round === 0) { t.sf = ['You', t.names[3], t.names[5], t.names[7]]; t.status = 'Semi-final: the field narrows.'; t.nextLabel = 'Play Semi-final'; }
      if (round === 1) { t.fin = ['You', t.names[5]]; t.status = 'The final. Weather shifts, the forge-field burns.'; t.nextLabel = 'Play the Final'; }
      if (round === 2) {
        t.champion = 'You'; t.status = '🏆 Grand Champion of the Tournament of Legends!'; t.nextLabel = 'New Tournament'; t.round = -1;
        save.tourneyWins++; persist(); unlock('tourney_win', 'Grand Champion');
        showResult({ win, text: 'Eight entered. One legend remains. The trophy is yours!', primary: 'View Bracket' }, () => go('tournament', 'tournament'));
        return;
      }
      t.round++;
      showResult({ win, text: `You advance to the ${labels[t.round].toLowerCase()}!`, primary: 'View Bracket' }, () => go('tournament', 'tournament'));
    } });
}
function startPuzzle(i) {
  const p = PUZZLES[i];
  const foeFaction = ['ember','storm','ember','storm','frost','umbral','ember','frost','umbral','radiant'][i];
  startBattle({ seed: 1000 + i, mode: 'puzzle',
    you: playerCfg({ hp: 30, startMana: p.mana - 1, hand: [...p.hand], board: p.yours, deck: Array(12).fill('n02') }),
    foe: { name: 'Puzzle Guardian', faction: foeFaction, hp: p.foeHp, deck: [], hand: [], board: p.foes, isAI: true } },
  { title: `Puzzle ${i + 1}/10 · ${p.name} · find lethal this turn`, scene: 'puzzle', puzzle: i,
    onEnd(win, draw) {
      if (win && !save.puzzlesSolved.includes(i)) { save.puzzlesSolved.push(i); persist(); if (save.puzzlesSolved.length >= 10) unlock('puzzle_10', 'Puzzle Master'); }
      showResult({ win, draw, text: win ? `Solved! ${save.puzzlesSolved.length}/10 puzzles complete.` : 'Not lethal. The Guardian resets the board.',
        sub: p.hint, primary: win && i < 9 ? 'Next Puzzle →' : 'Retry Puzzle' },
        () => startPuzzle(win && i < 9 ? i + 1 : i));
    } });
}
function startHotseat() {
  const f1 = FACTIONS.find(f => f.id === save.faction);
  const f2 = FACTIONS[(FACTIONS.indexOf(f1) + 3) % 8];
  startBattle({ seed: rngSeed(), weather: true,
    you: { name: `Player One · ${f1.hero.split(' ')[0]}`, faction: f1.id, hp: 30, deck: buildDeck(f1.id, 2, mulberry(rngSeed())) },
    foe: { name: `Player Two · ${f2.hero.split(' ')[0]}`, faction: f2.id, hp: 30, deck: buildDeck(f2.id, 2, mulberry(rngSeed())) } },
  { title: 'Two-Player Hotseat', scene: 'verdant', hotseat: true, onEnd() {} });
}
// ---------------- input ----------------
function doPlay(idx, target) {
  const st = app.battle, vp = app.vp;
  const card = CARD[st.players[vp].hand[idx]];
  if (playCard(st, vp, idx, target)) {
    if (vp === 0) { save.stats.cardsPlayed++; persist(); }
    sfx[card.kind === 'c' ? 'summon' : card.kind === 's' ? 'spell' : 'play']();
    app.sel = null; afterAction();
  }
}
function handleAction(action) {
  const [kind, arg] = action.split(/:(.+)/).filter(Boolean);
  const st = app.battle;
  if (kind === 'mute') { save.muted = !save.muted; setMuted(save.muted); persist(); render(); return; }
  if (kind === 'hero' && app.screen === 'lobby') { save.faction = arg; persist(); sfx.click(); render(); return; }
  if (kind === 'mode') {
    sfx.click();
    if (arg === 'campaign') go('campaign');
    else if (arg === 'draft') startDraft();
    else if (arg === 'sealed') startSealed();
    else if (arg === 'daily') startDaily();
    else if (arg === 'endless') startEndless(1, 30);
    else if (arg === 'puzzle') go('puzzles', 'puzzle');
    else if (arg === 'tournament') startTournament();
    else if (arg === 'survival') startSurvival(1, 30);
    else if (arg === 'hotseat') startHotseat();
    return;
  }
  if (kind === 'nav') { go(arg === 'help' ? app.screen : arg); if (arg === 'help') { app.help = true; render(); } return; }
  if (kind === 'help') { app.help = false; render(); return; }
  if (kind === 'back') { clearTimeout(app.aiTimer); go('lobby'); return; }
  if (kind === 'rival') { startCampaign(+arg); return; }
  if (kind === 'puzzle') { startPuzzle(+arg); return; }
  if (kind === 'filter') { app.codexFilter = arg; render(); return; }
  if (kind === 'pick') { const id = app.pick.options[+arg]; app.pick.onPick(id); return; }
  if (kind === 'choice') { app.choice.onPick(+arg); return; }
  if (kind === 'sealed') {
    if (arg.startsWith('legend:')) { app.sealed.chosenLegend = +arg.split(':')[1]; sfx.coin(); render(); }
    else if (arg === 'duel' && app.sealed.chosenLegend !== null) sealedDuel();
    return;
  }
  if (kind === 'tourney') { if (app.tourney.round < 0) startTournament(); else tourneyBattle(); return; }
  if (kind === 'result') {
    const fn = app.resultAction; app.result = null; app.resultAction = null;
    if (arg === 'lobby' || !fn) { clearTimeout(app.aiTimer); go('lobby'); } else fn();
    return;
  }
  if (kind === 'pass') { app.passScreen = null; app.interactive = true; render(); return; }
  if (!st || app.screen !== 'battle') return;
  if (kind === 'concede') {
    if (st.over) return;
    st.over = true; st.winner = app.ctx.hotseat ? 1 - app.vp : 1; app.ended = true; onBattleEnd(); return;
  }
  if (!app.interactive || st.over) return;
  const vp = app.vp;
  if (kind === 'hand') {
    const idx = +arg, card = CARD[st.players[vp].hand[idx]];
    if (!card) return;
    const need = needsTarget(card) || (/freezeDmg/.test(card.fx) ? 'creature' : null);
    if (need) {
      app.sel = { kind: 'card', idx, targets: legalTargets(st, vp, need), hint: `Choose a target for ${card.name} (Esc to cancel).` };
      sfx.click(); render();
    } else doPlay(idx, null);
    return;
  }
  if (kind === 'minion') {
    const uid = +arg;
    if (app.sel?.targets?.some(t => t.type === 'creature' && t.uid === uid)) { resolveTarget({ type: 'creature', uid, pi: st.players[0].board.some(c => c.uid === uid) ? 0 : 1 }); return; }
    const c = st.players[vp].board.find(x => x.uid === uid);
    if (c && canAttack(st, vp, c)) {
      app.sel = { kind: 'attacker', uid, targets: attackTargets(st, vp, c), hint: `${c.name} — choose who to attack (Esc to cancel).` };
      sfx.click(); render();
    }
    return;
  }
  if (kind === 'hero') {
    const pi = +arg;
    if (app.sel?.targets?.some(t => t.type === 'hero' && t.pi === pi)) resolveTarget({ type: 'hero', pi });
    return;
  }
  if (kind === 'power') {
    const p = st.players[vp], need = powerNeedsTarget(p.faction);
    if (p.powerUsed) return;
    if (need) {
      app.sel = { kind: 'power', targets: legalTargets(st, vp, need), hint: 'Choose a target for your hero power (Esc to cancel).' };
      render();
    } else if (heroPower(st, vp, null)) { sfx.power(); app.sel = null; afterAction(); }
    return;
  }
  if (kind === 'end') {
    app.sel = null;
    if (app.ctx.puzzle !== undefined) {
      st.over = true; st.winner = 1; app.ended = true; onBattleEnd(); return;
    }
    endTurn(st, vp); sfx.turn();
    if (app.ctx.hotseat) {
      app.vp = 1 - vp; app.interactive = false;
      app.passScreen = st.players[app.vp].name;
      render(); return;
    }
    afterAction();
  }
}
function resolveTarget(target) {
  const st = app.battle, vp = app.vp, sel = app.sel;
  if (!sel) return;
  if (sel.kind === 'card') doPlay(sel.idx, target);
  else if (sel.kind === 'attacker') {
    if (attack(st, vp, sel.uid, target)) { sfx.attack(); app.sel = null; afterAction(); }
  } else if (sel.kind === 'power') {
    if (heroPower(st, vp, target)) { sfx.power(); app.sel = null; afterAction(); }
  }
}
document.getElementById('app').addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el) handleAction(el.dataset.action);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { app.sel = null; app.help = false; render(); return; }
  if (e.key.toLowerCase() === 'h') { app.help = !app.help; render(); return; }
  if (app.screen !== 'battle' || !app.interactive) return;
  if (e.key.toLowerCase() === 'e' || e.key === ' ') { e.preventDefault(); handleAction('end'); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && app.battle.players[app.vp].hand[n - 1]) handleAction(`hand:${n - 1}`);
});
// ---------------- screenshots (deterministic staged scenes) ----------------
function stageBattle(scene, title, foeCfgShot, setup) {
  const rng = mulberry(4242);
  app.battle = newBattle({ seed: 4242, weather: true, you: playerCfg({ deck: buildDeck(save.faction, 2, rng) }), foe: foeCfgShot });
  app.ctx = { title, scene, onEnd() {} };
  app.battleTitle = title; app.vp = 0; app.interactive = true; app.sel = null; app.result = null;
  setup(app.battle);
  go('battle', scene);
}
function put(st, pi, id, ready = true) { const c = summon(st, pi, id, {}); if (c) { c.ready = ready; c.attacksLeft = ready ? (c.kw.includes('Fury') ? 2 : 1) : 0; } return c; }
if (SHOT === '1') {
  save.faction = 'ember';
  const r = RIVALS[15];
  stageBattle('spire', 'Act IV — The Shattered Sky · Kaelith, Warden of the Shattered Sky',
    { name: r.name, faction: r.faction, hp: r.hp, deck: buildDeck(r.faction, 3, mulberry(9)), isAI: true, boss: 'warden' }, st => {
      st.turn = 8; st.terrain = 'aether'; st.weather = { id: 'gale', name: 'Howling Gale', icon: 'ϟ', text: 'All creatures have +1 attack this round.' };
      app.bossText = BOSS_TEXT.warden;
      const you = st.players[0], foe = st.players[1];
      you.hp = 23; you.armor = 4; you.maxMana = 8; you.mana = 6; you.relics = ['spelldmg', 'might'];
      foe.hp = 31; foe.armor = 2; foe.maxMana = 8; foe.mana = 3; foe.relics = ['discount'];
      you.hand = ['e13', 'e10', 'e04', 'n24', 'r08', 'e07'];
      foe.hand = ['s13', 's09', 's05', 'n12', 's11'];
      put(st, 0, 'e12'); put(st, 0, 'e06'); put(st, 0, 'r05'); put(st, 0, 'n17');
      put(st, 1, 's10'); put(st, 1, 's08'); put(st, 1, 's12', false); put(st, 1, 'n21');
      st.players[1].board[2].stealthOn = true;
      st.log = ['Kaia\'s Tempest Dragon breathes lightning across the spire…'];
    });
} else if (SHOT === '2') {
  save.campaign = [3,3,2,3, 3,2,3,2, 2,0,0,0, 0,0,0,0];
  save.stats = { wins: 47, losses: 19, games: 66, cardsPlayed: 812 };
  save.seenCards = CARDS.slice(0, 96).map(c => c.id);
  save.achievements = ['first_win','campaign_4','campaign_8','daily_win','puzzle_10','collector_64','combo_4'];
  save.puzzlesSolved = [0,1,2,3,4,5,6,7];
  save.best = { endless: 7, survival: 6 }; save.draftBest = 7; save.tourneyWins = 1; save.sealedWins = 2;
  save.daily = { date: today, won: true };
  go('lobby');
} else if (SHOT === '3') {
  save.faction = 'radiant';
  stageBattle('tournament', 'Tournament FINAL vs Bruna Ironhart',
    { name: 'Bruna Ironhart', faction: 'iron', hp: 36, deck: buildDeck('iron', 3, mulberry(3)), isAI: true }, st => {
      st.turn = 9; st.terrain = 'iron'; st.weather = { id: 'bloom', name: 'Bloom Season', icon: '❧', text: 'All creatures Regenerate 1 this round.' };
      app.meta = { bracket: 'FINAL · QF ✓ SF ✓ · one duel from glory' };
      const you = st.players[0], foe = st.players[1];
      you.hp = 19; you.armor = 6; you.maxMana = 9; you.mana = 5; you.relics = ['regenhero', 'might'];
      foe.hp = 22; foe.armor = 8; foe.maxMana = 9; foe.mana = 2; foe.relics = ['armorup'];
      you.hand = ['r13', 'r09', 'r05', 'n24', 'r04', 'n10'];
      foe.hand = ['i13', 'i08', 'i10', 'n12'];
      put(st, 0, 'r08'); put(st, 0, 'r10'); put(st, 0, 'r12'); put(st, 0, 'n23');
      put(st, 1, 'i12'); put(st, 1, 'i11'); put(st, 1, 'i05'); put(st, 1, 'i09');
      st.log = ['The crowd roars — Bruna raises the Legion Standard!'];
    });
} else if (SHOT === '4') {
  save.faction = 'verdant';
  const r = RIVALS[11];
  stageBattle('verdant', 'Act III — The Verdant Wilds · Orun, Verdant Colossus',
    { name: r.name, faction: r.faction, hp: r.hp, deck: buildDeck(r.faction, 3, mulberry(5)), isAI: true, boss: 'colossus' }, st => {
      st.turn = 11; st.terrain = 'verdant'; st.weather = { id: 'clear', name: 'Clear Skies', icon: '☀', text: 'No weather effect.' };
      st.weatherOn = false;
      app.bossText = BOSS_TEXT.colossus;
      const you = st.players[0], foe = st.players[1];
      you.hp = 24; you.maxMana = 10; you.mana = 4; you.relics = ['hp1'];
      foe.hp = 0; foe.maxMana = 10; foe.mana = 0;
      you.hand = ['v13', 'v11', 'v07', 'n12'];
      foe.hand = ['v10', 'v06'];
      put(st, 0, 'v10'); put(st, 0, 'v08'); put(st, 0, 'v09');
      put(st, 1, 'v12', false);
      st.over = true; st.winner = 0; app.interactive = false;
      st.log = ['Orun, Verdant Colossus falls. The forest exhales.'];
      app.result = { win: true, stars: 3, text: 'Orun, Verdant Colossus is defeated. The road onward opens.', sub: 'You finished on 24 health · ★★★', primary: 'Next Rival →' };
    });
} else {
  go('lobby');
}
