// Aetherbound Legends — all DOM rendering (HTML strings + delegation).
import { CARDS, CARD, FACTIONS, RIVALS, ACTS, PUZZLES, ACHIEVEMENTS, KEYWORDS, RARITY, RELIC_TEXT, TERRAIN_TEXT, cardText, kwName } from './data.js';
import { effAtk, cardCost, powerCost, canAttack, factionOf } from './engine.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND = { c: 'Creature', s: 'Spell', r: 'Relic', t: 'Terrain' };
const RAR_COLOR = ['#9ca3af', '#7dd3fc', '#c084fc', '#f5c542'];
export function facStyle(faction) {
  const f = FACTIONS.find(x => x.id === faction);
  return f ? `--fc:${f.color};--fd:${f.dark}` : '--fc:#c9a86a;--fd:#4a3a1a';
}
export function facIcon(faction) { return FACTIONS.find(x => x.id === faction)?.icon || '✧'; }
export function cardHTML(card, opts = {}) {
  const cls = ['card', 'r' + card.rarity, opts.cls || ''].join(' ');
  const kw = card.kw.map(k => `<span class="kw">${esc(kwName(k))}${k.includes(':') ? ' ' + k.split(':')[1] : ''}</span>`).join('');
  const stats = card.kind === 'c' ? `<div class="atk">${opts.atk ?? card.atk}</div><div class="hp ${opts.hurt ? 'hurt' : ''}">${opts.hp ?? card.hp}</div>` : '';
  const art = card.kind === 's' ? '✦' : card.kind === 'r' ? '◆' : card.kind === 't' ? '▲' : facIcon(card.faction);
  return `<button class="${cls}" style="${facStyle(card.faction)}" ${opts.action ? `data-action="${opts.action}"` : ''} title="${esc(card.name)} — ${esc(cardText(card))}">
    <div class="cost">${opts.cost ?? card.cost}</div><div class="rar" style="color:${RAR_COLOR[card.rarity]}">◆</div>
    <div class="art">${art}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctype">${KIND[card.kind]} · ${card.faction === 'neutral' ? 'Neutral' : factionOf(card.faction).name.split(' ')[0]} · ${RARITY[card.rarity]}</div>
    ${kw ? `<div class="kw-badges">${kw}</div>` : ''}
    <div class="ctext">${esc(cardText(card))}</div>${stats}</button>`;
}
function minionHTML(st, pi, c, ctx) {
  const atk = effAtk(st, pi, c);
  const mine = pi === ctx.vp && ctx.interactive;
  const ready = mine && canAttack(st, pi, c);
  const targetable = ctx.sel?.targets?.some(t => t.type === 'creature' && t.uid === c.uid);
  const selected = ctx.sel?.kind === 'attacker' && ctx.sel.uid === c.uid;
  const kw = c.kw.map(k => `<span class="kw">${esc(kwName(k))}${k.includes(':') ? ' ' + k.split(':')[1] : ''}</span>`).join('');
  const stateIc = c.frozen ? '❄' : c.shieldUp ? '🛡' : c.stealthOn ? '☾' : '';
  return `<button class="minion ${ready ? 'ready' : ''} ${selected ? 'selected' : ''} ${targetable ? 'targetable' : ''} ${c.frozen ? 'frozen' : ''} ${c.stealthOn ? 'stealth' : ''}"
    style="${facStyle(c.faction)}" data-action="minion:${c.uid}" title="${esc(c.name)} — ${esc(cardText(CARD[c.cardId] || c))}">
    ${stateIc ? `<div class="state-ic">${stateIc}</div>` : ''}
    <div class="art">${facIcon(c.faction)}</div>
    <div class="mname">${esc(c.name)}</div>
    ${kw ? `<div class="kw-badges">${kw}</div>` : ''}
    <div class="atk">${atk}</div><div class="hp ${c.hp < c.maxHp ? 'hurt' : ''}">${c.hp}</div></button>`;
}
function portraitHTML(st, pi, ctx) {
  const p = st.players[pi], f = factionOf(p.faction);
  const targetable = ctx.sel?.targets?.some(t => t.type === 'hero' && t.pi === pi);
  const crystals = Array.from({ length: p.maxMana }, (_, i) => `<div class="crystal ${i < p.mana ? 'on' : ''}"></div>`).join('');
  const relics = p.relics.map(r => `<div class="relic-ic" title="${esc(RELIC_TEXT[r] || r)}">◆</div>`).join('');
  return `<button class="portrait ${targetable ? 'targetable' : ''} ${st.active === pi && !st.over ? 'active-turn' : ''}" style="${facStyle(p.faction)}" data-action="hero:${pi}">
    <div class="face">${f.icon}</div>
    <div><div class="pname">${esc(p.name)}</div><div class="pfac">${f.name} · ${f.power}</div>
    <div class="vitals"><span class="hpv">♥ ${p.hp}/${p.maxHp}</span>${p.armor ? `<span class="arm">🛡 ${p.armor}</span>` : ''}
    <span class="deckv">Deck ${p.deck.length} · Hand ${p.hand.length}</span></div>
    <div class="mana-row">${crystals}<span>${p.mana}/${p.maxMana}</span>${relics ? `<span class="relic-row">${relics}</span>` : ''}</div></div></button>`;
}
export function battleHTML(app) {
  const st = app.battle, vp = app.vp, fp = 1 - vp;
  const me = st.players[vp], foe = st.players[fp];
  const ctx = { vp, sel: app.sel, interactive: app.interactive };
  const f = factionOf(me.faction);
  const hand = me.hand.map((id, i) => {
    const card = CARD[id], cost = cardCost(st, vp, card);
    const playable = ctx.interactive && cost <= me.mana && (card.kind !== 'c' || me.board.length < 7);
    return cardHTML(card, { cost, action: `hand:${i}`, cls: `${playable ? 'playable' : 'unplayable'} ${app.sel?.kind === 'card' && app.sel.idx === i ? 'selected' : ''}` });
  }).join('');
  const backs = foe.hand.map(() => `<div class="card-back">✦</div>`).join('');
  const boss = foe.boss ? `<div class="boss-bar">${esc(app.bossText || '')}</div>` : '';
  const bracket = app.meta?.bracket ? `<div class="chip">🏆 ${esc(app.meta.bracket)}</div>` : '';
  const powerUsable = ctx.interactive && !me.powerUsed && powerCost(st, vp) <= me.mana;
  const combo = me.cardsThisTurn > 0 ? `Combo active · ${me.cardsThisTurn} card${me.cardsThisTurn > 1 ? 's' : ''} played${me.lastFaction && me.lastFaction !== 'neutral' ? ` · Resonance: ${factionOf(me.lastFaction).name.split(' ')[0]}` : ''}` : 'Play a card, attack with glowing creatures, then end your turn.';
  return `<div class="battle">
    <div class="battle-top">
      <span class="btitle">${esc(app.battleTitle)}</span>
      <span class="chip">Turn ${st.turn}</span>
      ${st.weatherOn ? `<span class="chip weather" title="${esc(st.weather.text)}">${st.weather.icon} ${st.weather.name}</span>` : ''}
      ${st.terrain ? `<span class="chip terrain" title="${esc(TERRAIN_TEXT[st.terrain])}">▲ ${esc(TERRAIN_TEXT[st.terrain].split(' — ')[0])}</span>` : ''}
      ${bracket}
      <span class="spacer"></span>
      <button class="icon-btn" data-action="mute">${app.save.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <button class="icon-btn" data-action="concede">Concede</button>
    </div>
    ${boss}
    <div class="hero-row-b">${portraitHTML(st, fp, ctx)}<div class="hand-backs">${backs}</div></div>
    <div class="board-row">${foe.board.length ? foe.board.map(c => minionHTML(st, fp, c, ctx)).join('') : '<div class="board-empty">— enemy battlefield —</div>'}</div>
    <div class="center-bar"><div class="line"></div><div class="logline">${esc(st.log[0] || 'The duel begins.')}</div><div class="line"></div></div>
    <div class="board-row">${me.board.length ? me.board.map(c => minionHTML(st, vp, c, ctx)).join('') : '<div class="board-empty">— your battlefield: play creatures from your hand —</div>'}</div>
    <div class="combo-note">${ctx.interactive ? esc(app.sel ? app.sel.hint : combo) : (st.over ? '' : `${esc(foe.name)} is thinking…`)}</div>
    <div class="hand-row">
      ${portraitHTML(st, vp, ctx)}
      <button class="power-btn ${powerUsable ? 'usable' : 'spent'}" style="${facStyle(me.faction)}" data-action="power" title="${esc(f.powerText)}">
        <span class="pic">${f.icon}</span><span class="pname2">${f.power}</span><span class="pcost">${me.powerUsed ? 'used' : powerCost(st, vp) + ' mana'}</span></button>
      <div class="hand">${hand || '<div class="board-empty">— empty hand —</div>'}</div>
      <button class="end-btn" data-action="end" ${ctx.interactive ? '' : 'disabled'}>End<br>Turn</button>
    </div>
  </div>${app.result ? resultHTML(app) : ''}${app.passScreen ? passHTML(app) : ''}`;
}
function resultHTML(app) {
  const r = app.result;
  return `<div class="overlay"><div class="result-box ${r.win ? '' : 'lose'}">
    <h2>${r.win ? 'VICTORY' : r.draw ? 'DRAW' : 'DEFEAT'}</h2>
    ${r.stars ? `<div class="stars-big">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>` : ''}
    <p>${esc(r.text)}</p>${r.sub ? `<p>${esc(r.sub)}</p>` : ''}
    <div class="result-btns">
      ${r.primary ? `<button class="big-btn" data-action="result:primary">${esc(r.primary)}</button>` : ''}
      <button class="back-btn" data-action="result:lobby">Return to Lobby</button>
    </div></div></div>`;
}
function passHTML(app) {
  return `<div class="overlay"><div class="result-box"><h2>PASS &amp; PLAY</h2>
    <p>Hand the keyboard to <b>${esc(app.passScreen)}</b>.<br>Your hand stays hidden until you are ready.</p>
    <div class="result-btns"><button class="big-btn" data-action="pass:ready">I am ${esc(app.passScreen)} — show my hand</button></div></div></div>`;
}
const MODES = [
  ['campaign', '⚔', 'Campaign Odyssey', '4 acts · 16 rivals · 4 bosses with real mechanics. Earn stars, unlock the Shattered Sky.', '#7a2a10', '#2a0d05'],
  ['draft', '♠', 'Draft Arena', 'Pick 1 of 3, eighteen times. Choose relics, brave battle / rest / shop nodes. 9 wins crown you.', '#5e2a7a', '#1d0a2e'],
  ['sealed', '✉', 'Sealed Vault', 'Crack 6 packs, claim a legendary, forge a deck from your pool and duel a rival vault.', '#24507a', '#0a1c33'],
  ['daily', '☀', 'Daily Duel', 'One date-seeded rival, weather and deck — the same trial for every legend today.', '#a85a1e', '#3a1c08'],
  ['endless', '∞', 'Endless Waves', 'Escalating rivals, running score. Surviving a wave mends you into the next.', '#0f5e5e', '#052a2c'],
  ['puzzle', '♟', 'Lethal Puzzles', '10 set boards, one turn each. Find the exact kill — every point counts.', '#14607f', '#06283d'],
  ['tournament', '🏆', 'Tournament of Legends', 'Eight names enter. Quarter-final, semi-final, final. One Grand Champion.', '#8a6414', '#33240a'],
  ['survival', '♥', 'Survival', 'Your health carries between rounds. Choose boons, outlast the dark. How deep can you go?', '#7a1420', '#2c050c'],
  ['hotseat', '⚑', 'Two-Player Hotseat', 'Pass-and-play duels on one keyboard, with a privacy screen between turns.', '#2e6b24', '#0e2c0c'],
];
export function lobbyHTML(app) {
  const s = app.save;
  const stars = s.campaign.reduce((a, b) => a + b, 0);
  const beaten = s.campaign.filter(x => x > 0).length;
  const prog = {
    campaign: `${beaten}/16 rivals beaten · ★ ${stars}/48`,
    draft: s.draftBest ? `Best run: ${s.draftBest} wins` : 'No run yet — 9 wins to glory',
    sealed: s.sealedWins ? `${s.sealedWins} sealed win${s.sealedWins > 1 ? 's' : ''}` : '6 packs await',
    daily: s.daily.date === app.today ? (s.daily.won ? '✓ Won today' : 'Attempted today — retry?') : 'New trial today',
    endless: s.best.endless ? `Best: wave ${s.best.endless}` : 'How long can you last?',
    puzzle: `${s.puzzlesSolved.length}/10 solved`,
    tournament: s.tourneyWins ? `🏆 ${s.tourneyWins}× Grand Champion` : 'The bracket awaits',
    survival: s.best.survival ? `Best: round ${s.best.survival}` : 'Health carries over',
    hotseat: 'Grab a friend',
  };
  const heroes = FACTIONS.map(f => `<button class="hero-chip ${s.faction === f.id ? 'sel' : ''}" style="--fc:${f.color};--fd:${f.dark}" data-action="hero:${f.id}" title="${esc(f.power)}: ${esc(f.powerText)}">
    <span class="ic">${f.icon}</span><span>${f.hero.split(' ')[0]}<small>${f.name.split(' ')[0]} · ${f.power}</small></span></button>`).join('');
  const tiles = MODES.map(([id, ic, name, desc, m1, m2]) => `<button class="mode-tile" style="--m1:${m1};--m2:${m2}" data-action="mode:${id}">
    <span class="mic">${ic}</span><h3>${name}</h3><p>${desc}</p><div class="prog">${prog[id]}</div></button>`).join('');
  return `<div class="lobby">
    <div class="title-row">
      <div><div class="game-title display">AETHERBOUND LEGENDS</div>
      <div class="game-sub">9 modes · 16 rivals · 4 bosses · 128 cards · 10 relics · 10 terrain · 21 keywords · 8 factions — weather, terrain &amp; resonance, fully offline.</div></div>
      <div class="title-stats"><b>${s.stats.wins}</b> wins · <b>${s.stats.games}</b> duels<br><b>${s.seenCards.length}</b>/128 cards collected · <b>${s.achievements.length}</b>/${ACHIEVEMENTS.length} achievements</div>
    </div>
    <div class="hero-row"><span class="lbl">Your hero</span>${heroes}</div>
    <div class="mode-grid">${tiles}</div>
    <div class="lobby-foot">
      <button class="foot-btn" data-action="nav:codex">📖 Codex &amp; Collection</button>
      <button class="foot-btn" data-action="nav:achievements">🏅 Achievements</button>
      <button class="foot-btn" data-action="nav:help">? How to Play</button>
      <button class="foot-btn" data-action="mute">${s.muted ? '🔇' : '🔊'}</button>
      <span class="hint">Keyboard: 1–9 play cards · E end turn · Esc cancel · H help</span>
    </div></div>${app.help ? helpHTML() : ''}`;
}
export function campaignHTML(app) {
  const s = app.save;
  const acts = ACTS.map((act, ai) => {
    const rivals = RIVALS.slice(ai * 4, ai * 4 + 4).map((r, ri) => {
      const idx = ai * 4 + ri, unlocked = idx === 0 || s.campaign[idx - 1] > 0;
      const f = factionOf(r.faction);
      return `<button class="rival-card" style="${facStyle(r.faction)}" data-action="rival:${idx}" ${unlocked ? '' : 'disabled'}>
        <div class="rn">${unlocked ? esc(r.name) : '???'}${r.boss ? '<span class="boss-tag">BOSS</span>' : ''}</div>
        <div class="rf">${f.icon} ${f.name} · ♥ ${r.hp}</div>
        <div class="rq">“${esc(r.quote)}”</div>
        <div class="stars">${'★'.repeat(s.campaign[idx])}${'☆'.repeat(3 - s.campaign[idx])}</div></button>`;
    }).join('');
    return `<div class="act-block"><h3>${act.name}</h3><div class="blurb">${act.blurb}</div><div class="rival-row">${rivals}</div></div>`;
  }).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Campaign Odyssey</h2><div class="sub">Defeat each rival to unlock the next. Stars: win with 20+ health for ★★★.</div></div></div>${acts}</div>`;
}
export function puzzlesHTML(app) {
  const s = app.save;
  const rows = PUZZLES.map((p, i) => `<button class="rival-card" style="${facStyle(['ember','storm','ember','storm','frost','umbral','ember','frost','umbral','radiant'][i])}" data-action="puzzle:${i}">
    <div class="rn">${i + 1}. ${esc(p.name)} ${s.puzzlesSolved.includes(i) ? '✓' : ''}</div>
    <div class="rf">Enemy ♥ ${p.foeHp} · ${p.mana} mana · one turn</div>
    <div class="rq">${esc(p.hint)}</div></button>`).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Lethal Puzzles</h2><div class="sub">${s.puzzlesSolved.length}/10 solved. One turn, exact lethal — ending your turn fails the puzzle.</div></div></div>
    <div class="rival-row" style="grid-template-columns:repeat(2,1fr)">${rows}</div></div>`;
}
export function codexHTML(app) {
  const s = app.save, filter = app.codexFilter || 'all';
  const filters = [['all', 'All 128'], ...FACTIONS.map(f => [f.id, `${f.icon} ${f.name.split(' ')[0]}`]), ['neutral', '✧ Neutral']]
    .map(([id, label]) => `<button class="filter-btn ${filter === id ? 'sel' : ''}" data-action="filter:${id}">${label}</button>`).join('');
  const cards = CARDS.filter(c => filter === 'all' || c.faction === filter)
    .map(c => cardHTML(c, { cls: 'mini' + (s.seenCards.includes(c.id) ? '' : ' unseen') })).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Codex &amp; Collection</h2><div class="sub">${s.seenCards.length}/128 collected (dimmed cards are still unseen in battle) · 8 factions · creatures, spells, relics &amp; terrain · 21 keywords</div></div></div>
    <div class="filter-row">${filters}</div><div class="codex-grid">${cards}</div></div>`;
}
export function achievementsHTML(app) {
  const s = app.save;
  const grid = ACHIEVEMENTS.map(([id, name, desc]) => `<div class="ach ${s.achievements.includes(id) ? 'got' : ''}">
    <div class="an">${s.achievements.includes(id) ? '🏅' : '🔒'} ${name}</div><div class="ad">${desc}</div></div>`).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Achievements</h2><div class="sub">${s.achievements.length}/${ACHIEVEMENTS.length} earned · ${s.stats.wins} wins in ${s.stats.games} duels · ${s.stats.cardsPlayed} cards played</div></div></div>
    <div class="ach-grid">${grid}</div></div>`;
}
export function helpHTML() {
  const kw = Object.entries(KEYWORDS).map(([k, v]) => `<div><b>${k}</b> — ${v}</div>`).join('');
  return `<div class="overlay"><div class="result-box help-box"><h2>How to Play</h2>
    <p>Reduce the rival hero to 0 health. Each turn you gain a mana crystal (up to 10), draw a card, and may play cards, use your hero power (2 mana), and attack with ready creatures (glowing green). Click a card to play it; targeted cards and attackers then ask you to click a target. <b>Guard</b> creatures must be attacked first.</p>
    <ul><li><b>Combo</b> cards grow if they are not your first card this turn; <b>Resonance</b> rewards chaining your faction.</li>
    <li><b>Terrain</b> reshapes the field for both heroes; <b>Relics</b> are lasting passives; <b>Weather</b> shifts as rounds pass.</li>
    <li>Keys: <b>1–9</b> hand cards, <b>E</b> end turn, <b>Esc</b> cancel, <b>H</b> help.</li></ul>
    <div class="kw-table">${kw}</div>
    <div class="result-btns"><button class="big-btn" data-action="help:close">To Battle!</button></div></div></div>`;
}
export function pickHTML(app) {
  const d = app.pick;
  const cards = d.options.map((id, i) => cardHTML(CARD[id], { action: `pick:${i}` })).join('');
  const curve = d.curve ? `<div class="curve">${d.curve.map(n => `<div class="bar" style="height:${8 + n * 9}px"><span>${n || ''}</span></div>`).join('')}</div>
    <div class="curve-lbl">${d.curve.map((_, i) => `<span>${i === 7 ? '7+' : i}</span>`).join('')}</div>` : '';
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Abandon</button>
    <div><h2>${esc(d.title)}</h2><div class="sub">${esc(d.sub)}</div></div></div>
    <div class="pick-row">${cards}</div>${curve}
    <div class="pick-note">${esc(d.note || '')}</div></div>`;
}
export function choiceHTML(app) {
  const d = app.choice;
  const nodes = d.nodes ? `<div class="node-row">${d.nodes.map(n => `<div class="node-chip ${n.state}">${n.icon} ${esc(n.label)}</div>`).join('')}</div>` : '';
  const opts = d.options.map((o, i) => `<button class="rival-card" style="${facStyle(o.faction || app.save.faction)};min-width:230px" data-action="choice:${i}">
    <div class="rn">${o.icon || ''} ${esc(o.name)}</div><div class="rq">${esc(o.desc)}</div></button>`).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>${esc(d.title)}</h2><div class="sub">${esc(d.sub)}</div></div></div>${nodes}
    <div class="pick-row">${opts}</div><div class="pick-note">${esc(d.note || '')}</div></div>`;
}
export function sealedHTML(app) {
  const d = app.sealed;
  const packs = d.pool.map(id => cardHTML(CARD[id], { cls: 'mini' })).join('');
  const legends = d.legends.map((id, i) => cardHTML(CARD[id], { action: `sealed:legend:${i}`, cls: d.chosenLegend === i ? 'selected' : '' })).join('');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Sealed Vault</h2><div class="sub">Six packs opened — ${d.pool.length} cards in your pool. Claim one legendary, then forge your deck and duel.</div></div>
    <span style="flex:1"></span><button class="big-btn" data-action="sealed:duel" ${d.chosenLegend === null ? 'disabled style="opacity:.5"' : ''}>Forge Deck &amp; Duel →</button></div>
    <h3 class="display" style="color:#ffe9b0;margin-bottom:8px">Claim a legendary</h3>
    <div class="pick-row" style="justify-content:flex-start">${legends}</div>
    <h3 class="display" style="color:#ffe9b0;margin:16px 0 4px">Your pool</h3>
    <div class="pack-grid">${packs}</div></div>`;
}
export function tournamentHTML(app) {
  const t = app.tourney;
  const slot = (name, cls = '') => `<div class="bslot ${cls}">${esc(name)}</div>`;
  const qf = t.names.map((n, i) => slot(n, i === 0 ? 'you' : (t.eliminated.includes(n) ? 'out' : ''))).join('');
  const sf = [slot(t.sf[0] || 'Winner QF1', t.sf[0] === 'You' ? 'you' : ''), slot(t.sf[1] || 'Winner QF2'), slot(t.sf[2] || 'Winner QF3'), slot(t.sf[3] || 'Winner QF4')].join('');
  const fin = [slot(t.fin[0] || 'Semi-final winner', t.fin[0] === 'You' ? 'you' : ''), slot(t.fin[1] || 'Semi-final winner')].join('');
  const champ = slot(t.champion || '🏆 Grand Champion', t.champion === 'You' ? 'you' : '');
  return `<div class="screen"><div class="screen-head"><button class="back-btn" data-action="back">← Lobby</button>
    <div><h2>Tournament of Legends</h2><div class="sub">${esc(t.status)}</div></div>
    <span style="flex:1"></span>${t.nextLabel ? `<button class="big-btn" data-action="tourney:next">${esc(t.nextLabel)} →</button>` : ''}</div>
    <div class="bracket">
      <div class="bcol"><h4>Quarter-finals</h4>${qf}</div>
      <div class="bcol"><h4>Semi-finals</h4>${sf}</div>
      <div class="bcol"><h4>Final</h4>${fin}</div>
      <div class="bcol"><h4>Champion</h4>${champ}</div>
    </div>
    <div class="pick-note">Rivals grow stronger each round — and the final is played under shifting weather on a living battlefield.</div></div>`;
}
