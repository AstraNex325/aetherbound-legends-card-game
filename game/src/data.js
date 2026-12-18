// Aetherbound Legends — all static game data: 8 factions, 128 cards,
// 16 campaign rivals in 4 acts, 10 puzzles, weather, achievements.
// Card tuple: [name, cost, atk, hp, kind, keywords, effect, rarity]
// kind: c creature, s spell, r relic, t terrain. Rarity 0..3.
export const FACTIONS = [
  { id:'ember',   name:'Ember Covenant', icon:'♨', color:'#ff7a3c', dark:'#5a1e08', hero:'Sera Emberlyn',  power:'Cinder Bolt',   powerText:'Deal 1 damage to any target.', powerFx:'dmg:1' },
  { id:'tide',    name:'Tidebound Court',icon:'≈', color:'#38b6d9', dark:'#07384a', hero:'Maris Vane',    power:'Moonlit Tide',  powerText:'Heal 2 and draw a card.', powerFx:'healDraw' },
  { id:'verdant', name:'Verdant Wilds',  icon:'❧', color:'#5fc95e', dark:'#173d14', hero:'Rowan Thistledown', power:'Seedling', powerText:'Summon a 1/2 Sproutling.', powerFx:'summon:sprout:1' },
  { id:'storm',   name:'Stormspire Pact',icon:'ϟ', color:'#b78cff', dark:'#2c1450', hero:'Kaia Stormveil', power:'Arc Lash',     powerText:'Deal 1 damage to a random enemy creature and the enemy hero.', powerFx:'arc' },
  { id:'umbral',  name:'Umbral Veil',    icon:'☾', color:'#9a6bff', dark:'#1d1038', hero:'Nyx Corvane',   power:'Soul Sip',      powerText:'Drain 1 life from the enemy hero.', powerFx:'drain:1' },
  { id:'radiant', name:'Radiant Dawn',   icon:'☀', color:'#ffd75e', dark:'#57430a', hero:'Aurel Dawnshield', power:'Dawn Mend',  powerText:'Restore 3 health to your hero.', powerFx:'heal:3' },
  { id:'frost',   name:'Frosthold Clan', icon:'❄', color:'#9fe4ff', dark:'#123a4d', hero:'Bjorn Frostmane', power:'Rime Touch',  powerText:'Freeze an enemy creature and deal 1 damage to it.', powerFx:'rime' },
  { id:'iron',    name:'Iron Legion',    icon:'⚒', color:'#d8a05a', dark:'#3d2a10', hero:'Bruna Ironhart', power:'Bulwark',      powerText:'Gain 3 armor.', powerFx:'armor:3' },
];
export const KEYWORDS = {
  Guard:'Enemies must attack Guard creatures first.',
  Rush:'Can attack creatures the turn it is played.',
  Swift:'Can attack anything the turn it is played.',
  Shield:'Negates the first damage it takes.',
  Venom:'Destroys any creature it damages.',
  Lifesteal:'Damage it deals heals your hero.',
  Pierce:'Excess combat damage hits the enemy hero.',
  Ward:'Cannot be targeted by enemy spells or powers.',
  Echo:'Triggers an effect when it dies.',
  Surge:'Triggers an effect when played.',
  Fury:'Can attack twice each turn.',
  Stealth:'Cannot be attacked or targeted until it attacks.',
  Thorns:'Attackers take damage back.',
  Regenerate:'Heals at the start of your turn.',
  Frostbite:'Freezes creatures it damages.',
  Inspire:'When played, your other creatures gain +1 attack.',
  Combo:'Stronger if it is not your first card this turn.',
  Resonance:'Stronger if your previous card shared its faction.',
  Aegis:'When played, your hero gains armor.',
  Relic:'A lasting passive artifact. One of each per hero.',
  Terrain:'Reshapes the battlefield for both heroes until replaced.',
};
const F = {
ember: [
 ['Cinder Imp',1,2,1,'c','Swift','',0],['Ember Squire',1,1,2,'c','Resonance','',0],
 ['Ashfang Hound',2,3,2,'c','Rush','',0],['Cinderfall',2,0,0,'s','','dmg:3',0],
 ['Flame Acolyte',2,2,3,'c','Surge','dmgHero:1',0],['Magma Golem',3,3,4,'c','Thorns:1','',1],
 ['Pyre Dancer',3,4,2,'c','Swift,Combo,Resonance','',1],['Scorched Earth',3,0,0,'t','','terrain:ember',1],
 ['Blast Furnace Heart',3,0,0,'r','','relic:spelldmg',1],['Emberwyrm',5,5,4,'c','Swift,Pierce','',2],
 ['Wildfire',4,0,0,'s','','dmgFoeAll:2',2],['Cinder Titan',6,6,7,'c','Guard,Thorns:2','',2],
 ['Pyraxis, Cinder Tyrant',8,8,8,'c','Swift,Pierce,Surge','dmgAll:2',3],
],
tide: [
 ['Tide Sprite',1,1,2,'c','Ward','',0],['Pearl Diver',2,2,2,'c','Surge','draw:1',0],
 ['Reef Guardian',2,1,4,'c','Guard','',0],['Riptide',2,0,0,'s','','dmg:2draw:1',0],
 ['Wavecaller',3,2,4,'c','Resonance,Surge','heal:2',1],['Coral Colossus',4,3,6,'c','Guard,Regenerate:1','',1],
 ['Drowned Court',3,0,0,'t','','terrain:tide',1],['Moonpearl Crown',3,0,0,'r','','relic:powercheap',1],
 ['Kraken Tentacle',4,4,5,'c','Frostbite','',1],['Tsunami',6,0,0,'s','','dmgAll:3',2],
 ['Leviathan Pup',5,5,6,'c','Guard','',2],['Stormtide Oracle',4,3,5,'c','Surge,Ward','draw:2',2],
 ['Vesskar, Drowned Queen',8,7,9,'c','Guard,Regenerate:2,Surge','heal:6',3],
],
verdant: [
 ['Sproutling Keeper',1,1,3,'c','Surge','summon:sprout:1',0],['Thornpaw Cub',2,3,2,'c','Thorns:1','',0],
 ['Mossback Elder',3,2,5,'c','Regenerate:1','',0],['Wild Growth',2,0,0,'s','','buffAll:1:1',0],
 ['Canopy Archer',3,3,3,'c','Surge','dmg:1',1],['Verdant Wilds',3,0,0,'t','','terrain:verdant',1],
 ['Heartwood Idol',3,0,0,'r','','relic:hp1',1],['Briar Matriarch',4,4,5,'c','Thorns:2,Inspire','',1],
 ['Pack Leader',4,4,4,'c','Surge,Inspire','summon:wolf:1',2],['Ancient Treant',6,5,9,'c','Guard,Regenerate:2','',2],
 ['Nature\'s Wrath',5,0,0,'s','','dmgFoeAll:3heal:3',2],['Spore Druid',4,3,4,'c','Echo','summon:sprout:2',1],
 ['Orun, Verdant Colossus',9,9,11,'c','Guard,Regenerate:2,Surge','buffAll:1:1',3],
],
storm: [
 ['Spark Imp',1,2,1,'c','Swift','',0],['Zephyr Rogue',2,2,2,'c','Stealth,Combo','',0],
 ['Lightning Bolt',2,0,0,'s','','dmg:3',0],['Storm Herald',3,3,3,'c','Surge','dmg:1',0],
 ['Gale Dancer',3,3,2,'c','Fury','',1],['Tempest Spire',3,0,0,'t','','terrain:storm',1],
 ['Cyclone Charm',2,0,0,'r','','relic:discount',1],['Thunder Roc',4,4,4,'c','Swift','',1],
 ['Chain Lightning',4,0,0,'s','','chain:3',2],['Skybreaker',5,5,5,'c','Fury,Pierce','',2],
 ['Storm Giant',7,7,7,'c','Guard,Surge','dmgAll:1',2],['Windstep Assassin',4,4,3,'c','Stealth,Venom','',2],
 ['Kaia\'s Tempest Dragon',8,8,7,'c','Swift,Fury','',3],
],
umbral: [
 ['Shade Rat',1,1,1,'c','Stealth,Echo','dmgHero:1',0],['Grave Caller',2,2,2,'c','Echo','summon:skeleton:1',0],
 ['Soul Drain',3,0,0,'s','','drain:3',0],['Nightblade',3,3,2,'c','Stealth,Lifesteal','',1],
 ['Crypt Warden',3,2,4,'c','Guard,Lifesteal','',1],['Umbral Veil',3,0,0,'t','','terrain:umbral',1],
 ['Soul Lantern',3,0,0,'r','','relic:soulheal',1],['Widow Assassin',4,3,3,'c','Venom,Stealth','',2],
 ['Death\'s Embrace',4,0,0,'s','','kill',2],['Bone Reaper',5,5,5,'c','Lifesteal,Echo','draw:1',2],
 ['Nightmare Steed',4,4,3,'c','Swift,Lifesteal','',1],['Crypt Lord',6,6,6,'c','Guard,Echo','summon:skeleton:2',2],
 ['Nyx, Mother of Shades',8,7,8,'c','Stealth,Lifesteal,Surge','drain:3',3],
],
radiant: [
 ['Dawn Squire',1,1,2,'c','Shield','',0],['Sun Cleric',2,2,3,'c','Surge','heal:3',0],
 ['Radiant Knight',3,3,3,'c','Shield,Guard','',0],['Holy Smite',2,0,0,'s','','dmg:2heal:2',0],
 ['Dawn Paladin',4,4,4,'c','Shield,Lifesteal','',1],['Radiant Dawn',3,0,0,'t','','terrain:radiant',1],
 ['Sunforged Reliquary',3,0,0,'r','','relic:regenhero',1],['Seraphim Guard',5,4,6,'c','Guard,Shield','',2],
 ['Judgement',5,0,0,'s','','dmgFoeAll:3',2],['Lightbringer',4,3,5,'c','Inspire,Shield','',1],
 ['Dawn Herald',3,2,4,'c','Surge,Inspire','armor:2',1],['Celestial Stag',6,6,6,'c','Swift,Shield','',2],
 ['Aurel, the First Dawn',8,8,9,'c','Shield,Guard,Surge','heal:8',3],
],
frost: [
 ['Frost Imp',1,2,1,'c','Frostbite','',0],['Ice Shard',1,0,0,'s','','dmg:2',0],
 ['Snowguard',2,1,4,'c','Guard,Frostbite','',0],['Rime Archer',3,3,3,'c','Surge','freezeDmg:1',1],
 ['Glacier Golem',4,3,6,'c','Guard,Shield','',1],['Frosthold',3,0,0,'t','','terrain:frost',1],
 ['Winter\'s Heart',3,0,0,'r','','relic:frosttrap',1],['Blizzard',5,0,0,'s','','freezeAll:1',2],
 ['Frost Wyrm',6,6,6,'c','Frostbite,Swift','',2],['Avalanche Yeti',5,5,7,'c','Guard','',1],
 ['Ice Revenant',4,4,4,'c','Shield,Echo','freezeRandom',1],['Frozen Titan',7,7,9,'c','Guard,Frostbite','',2],
 ['Bjorn\'s World Serpent',9,9,9,'c','Frostbite,Pierce,Surge','freezeAll:1',3],
],
iron: [
 ['Iron Recruit',1,1,3,'c','Guard','',0],['Forge Smith',2,2,3,'c','Surge','armor:2',0],
 ['Shieldbearer',2,1,5,'c','Guard,Aegis:2','',0],['Battle Shout',2,0,0,'s','','buffAll:1:0armor:2',0],
 ['Iron Legionnaire',3,3,4,'c','Guard','',0],['Iron Legion Forge',3,0,0,'t','','terrain:iron',1],
 ['Legion Standard',3,0,0,'r','','relic:armorup',1],['Siege Golem',5,5,7,'c','Guard,Pierce','',2],
 ['War Chaplain',4,3,5,'c','Aegis:3,Inspire','',1],['Anvil Strike',3,0,0,'s','','dmg:4',1],
 ['Ironclad Rhino',4,4,6,'c','Pierce,Guard','',1],['Legion Champion',6,6,7,'c','Guard,Shield','',2],
 ['Bruna, Ironheart Marshal',8,7,10,'c','Guard,Shield,Surge','buffAll:1:1',3],
],
neutral: [
 ['Wandering Swordsman',2,3,2,'c','','',0],['Village Militia',1,2,1,'c','','',0],
 ['Battle Medic',2,1,3,'c','Surge','heal:3',0],['Sellsword',3,4,3,'c','Combo','',0],
 ['Stone Golem',4,3,6,'c','Guard','',0],['Wandering Bard',3,2,4,'c','Surge,Inspire','draw:1',1],
 ['Mercenary Captain',4,4,4,'c','Inspire','',1],['War Wolf',2,2,2,'c','Swift','',0],
 ['Apothecary',2,2,2,'c','Surge','draw:1',0],['Shield Wall',3,0,0,'s','','armor:6draw:1',0],
 ['Second Wind',2,0,0,'s','','heal:5',0],['Tactical Retreat',1,0,0,'s','','draw:2',1],
 ['Aether Conflux',3,0,0,'t','','terrain:aether',1],['Grand Bazaar',3,0,0,'t','','terrain:bazaar',1],
 ['Aether Crystal',2,0,0,'r','','relic:crystal',1],['War Banner',3,0,0,'r','','relic:might',1],
 ['Dragon Whelp',3,3,3,'c','Swift','',1],['Ogre Brute',5,6,5,'c','','',1],
 ['Arcane Scholar',3,2,4,'c','Surge,Ward','draw:1',1],['Assassin\'s Mark',2,0,0,'s','','dmg:3',1],
 ['Giant Spider',4,3,5,'c','Venom,Guard','',1],['Phoenix Egg',2,0,3,'c','Echo','summon:phoenix:1',2],
 ['Clockwork Knight',5,5,6,'c','Shield,Guard','',2],['Ancient Dragon',9,9,9,'c','Swift,Pierce','',3],
],
};
export const CARDS = [];
const PREFIX = { ember:'e', tide:'t', verdant:'v', storm:'s', umbral:'u', radiant:'r', frost:'f', iron:'i', neutral:'n' };
for (const [faction, list] of Object.entries(F)) {
  list.forEach((c, i) => CARDS.push({
    id: PREFIX[faction] + String(i + 1).padStart(2, '0'), faction,
    name: c[0], cost: c[1], atk: c[2], hp: c[3], kind: c[4],
    kw: c[5] ? c[5].split(',') : [], fx: c[6], rarity: c[7],
  }));
}
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const TOKENS = {
  sprout:   { id:'sprout',   name:'Sproutling', cost:1, atk:1, hp:2, kind:'c', kw:[], fx:'', rarity:0, faction:'verdant' },
  wolf:     { id:'wolf',     name:'Thorn Wolf', cost:2, atk:2, hp:2, kind:'c', kw:['Swift'], fx:'', rarity:0, faction:'verdant' },
  skeleton: { id:'skeleton', name:'Skeleton',   cost:1, atk:1, hp:1, kind:'c', kw:[], fx:'', rarity:0, faction:'umbral' },
  imp:      { id:'imp',      name:'Cinder Imp', cost:1, atk:2, hp:1, kind:'c', kw:['Swift'], fx:'', rarity:0, faction:'ember' },
  phoenix:  { id:'phoenix',  name:'Phoenix',    cost:5, atk:5, hp:4, kind:'c', kw:['Swift'], fx:'', rarity:2, faction:'ember' },
  wisp:     { id:'wisp',     name:'Aether Wisp',cost:1, atk:1, hp:1, kind:'c', kw:['Ward'], fx:'', rarity:0, faction:'storm' },
};
export const RELIC_TEXT = {
  spelldmg:'Your spells deal +1 damage.', powercheap:'Your hero power costs 1 less.',
  hp1:'Your creatures enter with +1 health.', discount:'Your first card each turn costs 1 less.',
  soulheal:'When an enemy creature dies, heal 1.', regenhero:'Heal your hero for 1 each turn.',
  frosttrap:'The first enemy creature played each turn is Frozen.', armorup:'Gain 2 armor each turn.',
  crystal:'Start with an extra mana crystal.', might:'Your creatures have +1 attack.',
};
export const TERRAIN_TEXT = {
  ember:'Ember Wastes — all creatures have +1 attack.',
  tide:'Drowned Court — spells cost 1 less.',
  verdant:'Verdant Wilds — all creatures Regenerate 1.',
  storm:'Tempest Spire — all creatures have Rush.',
  umbral:'Umbral Veil — all creatures have Lifesteal.',
  radiant:'Radiant Dawn — both heroes heal 1 each turn.',
  frost:'Frosthold — non-Frost creatures have −1 attack.',
  iron:'Legion Forge — all creatures have Guard.',
  aether:'Aether Conflux — hero powers cost 1 less.',
  bazaar:'Grand Bazaar — both heroes draw an extra card each turn.',
};
export const WEATHERS = [
  { id:'clear', name:'Clear Skies', icon:'☀', text:'No weather effect.' },
  { id:'embers', name:'Ember Rain', icon:'♨', text:'At round start, each hero takes 1.' },
  { id:'mist', name:'Veil Mist', icon:'☾', text:'Creatures cost 1 less this round.' },
  { id:'gale', name:'Howling Gale', icon:'ϟ', text:'All creatures have +1 attack this round.' },
  { id:'bloom', name:'Bloom Season', icon:'❧', text:'All creatures Regenerate 1 this round.' },
  { id:'frostfall', name:'Frostfall', icon:'❄', text:'A random creature is Frozen each round.' },
];
export const ACTS = [
  { name:'Act I — The Ember Wastes', scene:'ember', blurb:'Cinder and ash. The Covenant tests every traveller.' },
  { name:'Act II — The Drowned Court', scene:'tide', blurb:'Beneath the moonlit tide, the Court keeps its bargains.' },
  { name:'Act III — The Verdant Wilds', scene:'verdant', blurb:'The forest remembers every axe. It answers in kind.' },
  { name:'Act IV — The Shattered Sky', scene:'spire', blurb:'Above the world, the Aetherbound Warden awaits.' },
];
// trait: startArmor / extraCard / presetTerrain / presetRelic / boss mechanic code
export const RIVALS = [
  { name:'Pell the Ashfoot', faction:'ember', hp:24, tier:0, trait:'', quote:'Warm up, traveller. The wastes are cold tonight.' },
  { name:'Sister Cindrel', faction:'ember', hp:26, tier:0, trait:'armor:2', quote:'Every flame begins as a confession.' },
  { name:'Garrick Forgehand', faction:'iron', hp:28, tier:1, trait:'armor:4', quote:'Iron does not blink. Neither do I.' },
  { name:'Pyraxis, Cinder Tyrant', faction:'ember', hp:34, tier:2, boss:'scorch', quote:'Kneel, or burn standing. I am not particular.' },
  { name:'Maris Vane', faction:'tide', hp:28, tier:1, trait:'extraCard', quote:'The tide brought you here. It will not take you back.' },
  { name:'Bjorn Frostmane', faction:'frost', hp:30, tier:1, trait:'terrain:frost', quote:'Winter is patient. I am not.' },
  { name:'Nyx Corvane', faction:'umbral', hp:30, tier:2, trait:'relic:soulheal', quote:'Your shadow arrived before you did. It is nervous.' },
  { name:'Vesskar, Drowned Queen', faction:'tide', hp:38, tier:2, boss:'drowned', quote:'All rivers end in my court, little legend.' },
  { name:'Rowan Thistledown', faction:'verdant', hp:30, tier:2, trait:'terrain:verdant', quote:'Mind the roots. They mind you.' },
  { name:'Kaia Stormveil', faction:'storm', hp:32, tier:2, trait:'extraCard', quote:'Hear that? The sky is clearing its throat.' },
  { name:'Aurel Dawnshield', faction:'radiant', hp:34, tier:2, trait:'relic:regenhero', quote:'Dawn is a promise. I keep mine.' },
  { name:'Orun, Verdant Colossus', faction:'verdant', hp:42, tier:3, boss:'colossus', quote:'…' },
  { name:'Bruna Ironhart', faction:'iron', hp:36, tier:3, trait:'armor:6', quote:'Sixteen duels. Sixteen dents in this shield. None through.' },
  { name:'The Pale Cartographer', faction:'frost', hp:36, tier:3, trait:'terrain:frost', quote:'I have mapped every way you lose. Shall we visit one?' },
  { name:'Sera Emberlyn', faction:'ember', hp:38, tier:3, trait:'relic:spelldmg', quote:'You climbed all this way to be a footnote?' },
  { name:'Kaelith, Warden of the Shattered Sky', faction:'storm', hp:46, tier:3, boss:'warden', quote:'The sky broke once. I will not let it break again.' },
];
export const BOSS_TEXT = {
  scorch:'Boss — Cinder Tyrant: scorches your hero for 1 each of his turns; summons a Cinder Imp every 3rd turn.',
  drowned:'Boss — Drowned Queen: heals 2 each of her turns and begins behind two Reef Guardians.',
  colossus:'Boss — Verdant Colossus: his creatures have +1/+1 and a Sproutling grows each of his turns.',
  warden:'Boss — Sky Warden: the weather shifts every round, his hero power is free, and below half health his creatures gain +2 attack.',
};
// Puzzle: find lethal this turn. board entries [cardId, atk, hp, ready]
export const PUZZLES = [
  { name:'First Blood', foeHp:4, mana:3, hand:['e04'], yours:[['n01',3,2,true]], foes:[], hint:'Your swordsman is ready. Cinderfall finishes the job.' },
  { name:'Through the Guard', foeHp:5, mana:6, hand:['u09','e04'], yours:[['s01',2,1,true]], foes:[['t03',1,4,false]], hint:'Destroy the Guard, then strike and burn.' },
  { name:'Piercing Truth', foeHp:2, mana:5, hand:['e10'], yours:[], foes:[['n05',3,3,false]], hint:'Pierce sends the excess through. Swift lets it swing now.' },
  { name:'Combo Season', foeHp:7, mana:6, hand:['n12','s02','e07'], yours:[['n02',2,1,true]], foes:[], hint:'Cheap cards first: Combo wakes the Pyre Dancer.' },
  { name:'Frozen Assets', foeHp:5, mana:6, hand:['f04','e04'], yours:[['f01',2,1,true]], foes:[['i03',1,5,false]], hint:'Freeze the Guard — frozen Guards do not block.' },
  { name:'Venom Garden', foeHp:6, mana:3, hand:['e04'], yours:[['u08',3,3,true],['v02',3,2,true]], foes:[['v10',5,9,false]], hint:'Venom fells any wall. Then burn.' },
  { name:'Resonance Choir', foeHp:10, mana:6, hand:['e01','e02','e07'], yours:[['e05',2,3,true]], foes:[], hint:'Chain Ember cards: Resonance and Combo stack.' },
  { name:'The Long Winter', foeHp:8, mana:7, hand:['f08','f02'], yours:[['f09',6,6,true]], foes:[['i02',2,3,false],['i03',1,5,false]], hint:'Blizzard freezes the whole wall. Guards included.' },
  { name:'Soul Arithmetic', foeHp:9, mana:7, hand:['u03','e04'], yours:[['u04',3,2,true]], foes:[], hint:'Drain, burn, and a blade in the dark. Count to nine.' },
  { name:"Legend's Exam", foeHp:11, mana:10, hand:['e04','s13','n12'], yours:[['n08',2,2,true],['v05',3,3,true]], foes:[['r08',4,6,false]], hint:'Everything you have learned: draw, summon, strike twice.' },
];
export const ACHIEVEMENTS = [
  ['first_win','First Legend','Win any duel.'],['campaign_4','Ashes to Ashes','Defeat Pyraxis, the Cinder Tyrant.'],
  ['campaign_8','Courtier','Defeat Vesskar, the Drowned Queen.'],['campaign_12','Forest Friend','Defeat Orun, the Verdant Colossus.'],
  ['campaign_16','Aetherbound','Defeat Kaelith and mend the sky.'],['draft_9','Arena Champion','Win 9 Draft Arena duels in one run.'],
  ['sealed_win','Sealed Fate','Win a Sealed duel.'],['daily_win','Creature of Habit','Win a Daily Duel.'],
  ['endless_5','Wave Rider','Survive 5 Endless waves.'],['puzzle_10','Puzzle Master','Solve all 10 lethal puzzles.'],
  ['tourney_win','Grand Champion','Win the Tournament of Legends.'],['survival_8','Unbroken','Survive 8 Survival rounds.'],
  ['collector_64','Collector','See 64 different cards in the codex collection.'],['combo_4','Fourfold Combo','Play 4 cards in one turn.'],
  ['overkill','Overkill','Deal 10+ damage to a hero in one blow.'],
];
export const RARITY = ['Common','Rare','Epic','Legendary'];
export function cardText(c) {
  const parts = []; // keywords render as badges
  const fx = c.fx || '';
  const say = (re, fn) => { const m = fx.match(re); if (m) parts.push(fn(m)); };
  if (c.kind === 'r') parts.push(RELIC_TEXT[fx.replace('relic:','')] || '');
  if (c.kind === 't') parts.push(TERRAIN_TEXT[fx.replace('terrain:','')] || '');
  say(/dmg:(\d+)/, m => `Deal ${m[1]} damage.`);
  say(/dmgAll:(\d+)/, m => `Deal ${m[1]} to ALL creatures.`);
  say(/dmgFoeAll:(\d+)/, m => `Deal ${m[1]} to all enemy creatures.`);
  say(/dmgHero:(\d+)/, m => `Deal ${m[1]} to the enemy hero.`);
  say(/heal:(\d+)/, m => `Restore ${m[1]} health.`);
  say(/draw:(\d+)/, m => `Draw ${m[1]} card${m[1] > 1 ? 's' : ''}.`);
  say(/armor:(\d+)/, m => `Gain ${m[1]} armor.`);
  say(/drain:(\d+)/, m => `Drain ${m[1]} life from the enemy hero.`);
  say(/summon:(\w+):(\d+)/, m => `Summon ${m[2]} ${TOKENS[m[1]].name}${m[2] > 1 ? 's' : ''}.`);
  say(/buffAll:(\d+):(\d+)/, m => `Your creatures gain +${m[1]}/+${m[2]}.`);
  say(/chain:(\d+)/, m => `Deal ${m[1]} damage, split among random enemies.`);
  say(/freezeAll:(\d+)/, m => `Freeze all enemy creatures, deal ${m[1]} to each.`);
  say(/freezeDmg:(\d+)/, m => `Freeze a creature and deal ${m[1]} to it.`);
  if (fx.includes('kill')) parts.push('Destroy a creature.');
  if (fx.includes('freezeRandom')) parts.push('Freeze a random enemy creature.');
  if (c.kw.some(k => k.startsWith('Echo')) && fx) parts.unshift('Echo:');
  if (c.kw.some(k => k.startsWith('Surge')) && fx) parts.unshift('Surge:');
  return parts.filter(Boolean).join(' ');
}
export function kwName(k) { return k.split(':')[0]; }
export function kwVal(k) { const v = k.split(':')[1]; return v ? +v : 0; }
