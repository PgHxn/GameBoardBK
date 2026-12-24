// Kartu Deploy: didapat 1x tiap pemain melewati DEPLOY. Dipakai di giliran pemilik.
// Semua pemain punya peluang & bonus yang sama (tidak ada bantuan khusus untuk yang tertinggal).

const { COLOR_GROUPS } = require('./boardData');

const MAX_HAND = 3;
const OFFER_SIZE = 2;     // pilihan kartu tiap lewat DEPLOY
const REROLLS_PER_OFFER = 2; // jatah acak ulang, dipakai bersama oleh semua pilihan
const TIER_ODDS = [
  { tier: 'blue', chance: 0.6 },
  { tier: 'purple', chance: 0.3 },
  { tier: 'gold', chance: 0.1 }
];
const TIER_INFO = {
  blue: { label: 'Biru', rarity: 'Umum', color: '#1d4ed8', tint: '#dbeafe' },
  purple: { label: 'Ungu', rarity: 'Langka', color: '#6d28d9', tint: '#ede9fe' },
  gold: { label: 'Emas', rarity: 'Epik', color: '#854d0e', tint: '#fef3c7' }
};

const ANY = ['waiting_roll', 'in_jail_choice', 'buy_decision', 'can_end_turn'];
const PRE = ['waiting_roll'];
const FREE = ['waiting_roll', 'can_end_turn'];

// target: none | opponent | opp_property | opp_property_free | own_container | own_upgradable | die | opponent_steps
const CARD_DEFS = [
  // ---------- BIRU ----------
  { id: 'cashback_api', tier: 'blue', name: 'Cashback API', desc: 'Dapat +100 TKN.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'crowdfunding', tier: 'blue', name: 'Crowdfunding', desc: 'Tiap lawan memberimu 25 TKN.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'ddos_ringan', tier: 'blue', name: 'DDoS Ringan', desc: '1 lawan membayar 75 TKN ke Coffee Pot.', target: 'opponent', phases: ANY, when: 'Kapan saja' },
  { id: 'price_bump', tier: 'blue', name: 'Price Bump', desc: 'Sewa propertimu +25% sampai giliranmu berikutnya.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'sudo_step', tier: 'blue', name: 'Sudo Step', desc: 'Total dadu +1.', target: 'none', phases: PRE, noJail: true, when: 'Sebelum roll' },
  { id: 'rollback_step', tier: 'blue', name: 'Rollback Step', desc: 'Total dadu -1.', target: 'none', phases: PRE, noJail: true, when: 'Sebelum roll' },
  { id: 'kode_promo', tier: 'blue', name: 'Kode Promo', desc: 'Beli properti diskon 15% giliran ini.', target: 'none', phases: ['waiting_roll', 'buy_decision'], when: 'Sebelum / saat beli' },
  { id: 'patch_cepat', tier: 'blue', name: 'Patch Cepat', desc: 'Sewa yang kamu bayar -25% giliran ini.', target: 'none', phases: PRE, when: 'Sebelum roll' },
  { id: 'retry', tier: 'blue', name: 'Retry', desc: 'Pajak giliran ini cuma setengah.', target: 'none', phases: PRE, when: 'Sebelum roll' },
  { id: 'hotfix_gratis', tier: 'blue', name: 'Hotfix Gratis', desc: 'Keluar Debug Room tanpa bayar.', target: 'none', phases: ['in_jail_choice'], onlyJail: true, when: 'Di Debug Room' },

  // ---------- UNGU ----------
  { id: 'surge_pricing', tier: 'purple', name: 'Surge Pricing', desc: 'Sewa propertimu x1,5 sampai giliranmu berikutnya.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'memory_leak', tier: 'purple', name: 'Memory Leak', desc: '1 lawan membayar 200 TKN ke Coffee Pot.', target: 'opponent', phases: ANY, when: 'Kapan saja' },
  { id: 'force_quit', tier: 'purple', name: 'Force Quit', desc: '1 lawan cuma lempar 1 dadu di gilirannya berikutnya.', target: 'opponent', phases: ANY, when: 'Kapan saja' },
  { id: 'server_down', tier: 'purple', name: 'Server Down', desc: '1 properti lawan tidak menarik sewa selama 1 putaran.', target: 'opp_property_free', phases: ANY, when: 'Kapan saja' },
  { id: 'cache_hit', tier: 'purple', name: 'Cache Hit', desc: 'Sewa yang kamu bayar -50% giliran ini (diskon maks 250 TKN).', target: 'none', phases: PRE, when: 'Sebelum roll' },
  { id: 'safe_mode', tier: 'purple', name: 'Safe Mode', desc: 'Lempar 1 dadu saja giliran ini.', target: 'none', phases: PRE, noJail: true, when: 'Sebelum roll' },
  { id: 'ci_cd', tier: 'purple', name: 'CI/CD', desc: 'Bangun Container diskon 50% giliran ini.', target: 'none', phases: FREE, when: 'Sebelum bangun' },
  { id: 'refactor', tier: 'purple', name: 'Refactor', desc: 'Jual 1 Container milikmu dengan harga penuh.', target: 'own_container', phases: FREE, when: 'Sebelum / sesudah roll' },
  { id: 'venture_funding', tier: 'purple', name: 'Venture Funding', desc: 'Dapat +200 TKN.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'pull_request', tier: 'purple', name: 'Pull Request', desc: 'Tiap lawan memberimu 50 TKN.', target: 'none', phases: ANY, when: 'Kapan saja' },

  // ---------- EMAS ----------
  { id: 'root_access', tier: 'gold', name: 'Root Access', desc: 'Sewa propertimu x2 sampai giliranmu berikutnya.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'zero_day', tier: 'gold', name: 'Zero Day', desc: '1 lawan kehilangan 25% saldo (maks 500 TKN) ke Coffee Pot.', target: 'opponent', phases: ANY, when: 'Kapan saja' },
  { id: 'load_balancer', tier: 'gold', name: 'Load Balancer', desc: 'Geser 1 lawan maju 1-3 petak. Dia kena efek petak itu.', target: 'opponent_steps', phases: FREE, when: 'Sebelum / sesudah roll' },
  { id: 'hostile_takeover', tier: 'gold', name: 'Hostile Takeover', desc: 'Beli paksa 1 properti lawan tanpa Container, harga 2x.', target: 'opp_property', phases: FREE, when: 'Sebelum / sesudah roll' },
  { id: 'cherry_pick', tier: 'gold', name: 'Cherry Pick', desc: 'Pilih angka salah satu dadu.', target: 'die', phases: PRE, noJail: true, when: 'Sebelum roll' },
  { id: 'remote_deploy', tier: 'gold', name: 'Remote Deploy', desc: 'Upgrade 1 propertimu tanpa harus menginjaknya.', target: 'own_upgradable', phases: FREE, when: 'Sebelum / sesudah roll' },
  { id: 'firewall', tier: 'gold', name: 'Firewall', desc: 'Sewa giliran ini gratis.', target: 'none', phases: PRE, when: 'Sebelum roll' },
  { id: 'backup_restore', tier: 'gold', name: 'Backup Restore', desc: 'Otomatis aktif saat akan bangkrut: saldo jadi 200 TKN.', target: 'none', phases: [], auto: true, when: 'Otomatis' },
  { id: 'unicorn_round', tier: 'gold', name: 'Unicorn Round', desc: 'Dapat +350 TKN.', target: 'none', phases: ANY, when: 'Kapan saja' },
  { id: 'git_revert', tier: 'gold', name: 'Git Revert', desc: 'Kembalikan sewa/pajak terakhir yang kamu bayar (maks 500 TKN).', target: 'none', phases: ANY, when: 'Kapan saja' }
];

const extra = require('./deployCardsExtra')({
  ANY, PRE, FREE, MAX_HAND, COLOR_GROUPS,
  drain: (...a) => drain(...a),
  resolveOpponent: (...a) => resolveOpponent(...a),
  opponentsOf: (...a) => opponentsOf(...a),
  getCardDef: id => getCardDef(id)
});
CARD_DEFS.push(...extra.defs);

const DEF_BY_ID = new Map(CARD_DEFS.map(d => [d.id, d]));
const BACKUP_RESTORE_BALANCE = 200;

function getCardDef(id) {
  return DEF_BY_ID.get(id) || null;
}

function freshTurnFlags() {
  return {
    cardUsed: false,
    diceMod: 0,
    oneDie: false,
    forceDie: null,
    rentDiscountPct: 0,
    rentDiscountCap: null,
    rentFree: false,
    taxHalf: false,
    buyDiscountPct: 0,
    buildDiscountPct: 0
  };
}

function pickTier(rand = Math.random()) {
  let acc = 0;
  for (const { tier, chance } of TIER_ODDS) {
    acc += chance;
    if (rand < acc) return tier;
  }
  return 'blue';
}

function pickCardId(tier, rand = Math.random()) {
  const pool = CARD_DEFS.filter(d => d.tier === tier);
  return pool[Math.floor(rand * pool.length)].id;
}

// Kartu acak setingkat yang tidak sama dengan kartu di daftar exclude.
function pickOtherCardId(tier, exclude = []) {
  const pool = CARD_DEFS.filter(d => d.tier === tier && !exclude.includes(d.id));
  return pool[Math.floor(Math.random() * pool.length)].id;
}

function opponentsOf(engine, player) {
  return engine.getActivePlayers().filter(p => p.id !== player.id);
}

function resolveOpponent(engine, player, payload) {
  const target = engine.getPlayer(payload.targetId);
  if (!target || target.bankrupt || target.id === player.id) {
    return { error: 'Pilih 1 lawan yang masih main.' };
  }
  return { target };
}

// Ambil token dari pemain; tidak pernah melebihi saldo positif, jadi tidak bisa bikin bangkrut di luar giliran.
function drain(engine, target, amount, label, toPot = true) {
  const actual = Math.min(Math.max(0, Math.floor(amount)), Math.max(0, target.tokens));
  if (actual > 0) {
    engine.changeTokens(target, -actual, label);
    if (toPot && engine.state.settings.freeParkingPot) engine.state.coffeePot += actual;
  }
  return actual;
}

function setRentBuff(player, mult, label) {
  if ((player.rentMult || 1) >= mult) {
    return { ok: false, error: `Buff sewa yang sama atau lebih tinggi sedang aktif (x${player.rentMult}).` };
  }
  player.rentMult = mult;
  return { ok: true, detail: `${label}: sewa propertimu x${mult} sampai giliranmu berikutnya.` };
}

function gain(engine, player, amount, card) {
  engine.changeTokens(player, amount, `Kartu ${card.name}`);
  return { ok: true, detail: `+${amount} TKN masuk ke dompet.` };
}

function collectFromAll(engine, player, amount, card) {
  let total = 0;
  for (const other of opponentsOf(engine, player)) {
    const paid = Math.min(amount, Math.max(0, other.tokens));
    if (paid > 0) {
      engine.changeTokens(other, -paid, `Kartu ${card.name} (untuk ${player.name})`);
      total += paid;
    }
  }
  if (total > 0) engine.changeTokens(player, total, `Kartu ${card.name}`);
  return { ok: true, detail: total > 0 ? `Terkumpul +${total} TKN dari lawan.` : 'Semua lawan kehabisan token, tidak ada yang terkumpul.' };
}

function drainTarget(engine, player, card, payload, amount) {
  const r = resolveOpponent(engine, player, payload);
  if (r.error) return { ok: false, error: r.error };
  const paid = drain(engine, r.target, amount, `Kartu ${card.name} dari ${player.name}`);
  return { ok: true, detail: `${r.target.name} kehilangan ${paid} TKN${engine.state.settings.freeParkingPot ? ' (masuk Coffee Pot)' : ''}.` };
}

const EFFECTS = {
  cashback_api: (e, p, c) => gain(e, p, 100, c),
  venture_funding: (e, p, c) => gain(e, p, 200, c),
  unicorn_round: (e, p, c) => gain(e, p, 350, c),
  crowdfunding: (e, p, c) => collectFromAll(e, p, 25, c),
  pull_request: (e, p, c) => collectFromAll(e, p, 50, c),

  ddos_ringan: (e, p, c, pl) => drainTarget(e, p, c, pl, 75),
  memory_leak: (e, p, c, pl) => drainTarget(e, p, c, pl, 200),
  zero_day: (e, p, c, pl) => {
    const r = resolveOpponent(e, p, pl);
    if (r.error) return { ok: false, error: r.error };
    const amount = Math.min(500, Math.floor(Math.max(0, r.target.tokens) * 0.25));
    const paid = drain(e, r.target, amount, `Kartu ${c.name} dari ${p.name}`);
    return { ok: true, detail: `${r.target.name} kehilangan ${paid} TKN (25% saldo, maks 500).` };
  },

  price_bump: (e, p) => setRentBuff(p, 1.25, 'Price Bump'),
  surge_pricing: (e, p) => setRentBuff(p, 1.5, 'Surge Pricing'),
  root_access: (e, p) => setRentBuff(p, 2, 'Root Access'),

  sudo_step: e => { e.state.turnFlags.diceMod += 1; return { ok: true, detail: 'Total dadu berikutnya +1.' }; },
  rollback_step: e => { e.state.turnFlags.diceMod -= 1; return { ok: true, detail: 'Total dadu berikutnya -1.' }; },
  safe_mode: e => { e.state.turnFlags.oneDie = true; return { ok: true, detail: 'Giliran ini hanya melempar 1 dadu.' }; },
  cherry_pick: (e, p, c, pl) => {
    const v = Math.floor(Number(pl.value));
    if (!Number.isInteger(v) || v < 1 || v > 6) return { ok: false, error: 'Pilih angka dadu 1-6.' };
    e.state.turnFlags.forceDie = v;
    return { ok: true, detail: `Satu dadu dikunci di angka ${v}.` };
  },

  kode_promo: e => { e.state.turnFlags.buyDiscountPct = 15; return { ok: true, detail: 'Beli properti diskon 15% giliran ini.' }; },
  patch_cepat: e => { e.state.turnFlags.rentDiscountPct = 25; e.state.turnFlags.rentDiscountCap = null; return { ok: true, detail: 'Sewa yang kamu bayar -25% giliran ini.' }; },
  cache_hit: e => { e.state.turnFlags.rentDiscountPct = 50; e.state.turnFlags.rentDiscountCap = 250; return { ok: true, detail: 'Sewa yang kamu bayar -50% giliran ini (diskon maks 250 TKN).' }; },
  firewall: e => { e.state.turnFlags.rentFree = true; return { ok: true, detail: 'Sewa giliran ini gratis.' }; },
  retry: e => { e.state.turnFlags.taxHalf = true; return { ok: true, detail: 'Pajak giliran ini cuma setengah.' }; },
  ci_cd: e => { e.state.turnFlags.buildDiscountPct = 50; return { ok: true, detail: 'Bangun Container diskon 50% giliran ini.' }; },

  hotfix_gratis: (e, p) => {
    p.inJail = false;
    p.jailTurns = 0;
    p.jailQuizAttempts = 0;
    e.state.phase = 'waiting_roll';
    return { ok: true, detail: `${p.name} bebas dari Debug Room tanpa bayar. Silakan roll dadu!` };
  },

  force_quit: (e, p, c, pl) => {
    const r = resolveOpponent(e, p, pl);
    if (r.error) return { ok: false, error: r.error };
    r.target.oneDieNext = true;
    return { ok: true, detail: `${r.target.name} hanya melempar 1 dadu di gilirannya berikutnya.` };
  },

  server_down: (e, p, c, pl) => {
    const tileId = Number(pl.tileId);
    const tile = e.tiles[tileId];
    const prop = e.state.properties[tileId];
    if (!tile || !prop || !prop.ownerId || prop.ownerId === p.id) return { ok: false, error: 'Pilih properti milik lawan.' };
    const owner = e.getPlayer(prop.ownerId);
    if (!owner || owner.bankrupt) return { ok: false, error: 'Pemilik properti itu sudah tidak main.' };
    prop.frozenUntilTurn = e.state.turnNumber + e.getActivePlayers().length;
    return { ok: true, detail: `${tile.name} milik ${owner.name} tidak menarik sewa selama 1 putaran.` };
  },

  refactor: (e, p, c, pl) => {
    const tileId = Number(pl.tileId);
    const tile = e.tiles[tileId];
    const prop = e.state.properties[tileId];
    if (!tile || !prop || prop.ownerId !== p.id || prop.level <= 0) return { ok: false, error: 'Pilih propertimu yang punya Container.' };
    prop.level -= 1;
    e.changeTokens(p, tile.buildCost, `Kartu ${c.name}: jual upgrade ${tile.name}`);
    return { ok: true, detail: `Container di ${tile.name} dijual penuh +${tile.buildCost} TKN.` };
  },

  remote_deploy: (e, p, c, pl) => {
    const tileId = Number(pl.tileId);
    const check = e.canUpgradeProperty(p.id, tileId, { remote: true });
    if (!check.ok) return { ok: false, error: check.error };
    const { tile, prop } = check;
    const cost = e.getBuildCost(p, tile);
    e.changeTokens(p, -cost, `Kartu ${c.name}: upgrade ${tile.name}`);
    prop.level += 1;
    const label = prop.level === 5 ? 'Data Center' : `Container Lv.${prop.level}`;
    return { ok: true, detail: `${tile.name} naik ke ${label} (-${cost} TKN) tanpa perlu diinjak.` };
  },

  hostile_takeover: (e, p, c, pl) => {
    const tileId = Number(pl.tileId);
    const tile = e.tiles[tileId];
    const prop = e.state.properties[tileId];
    if (!tile || !prop || !prop.ownerId || prop.ownerId === p.id) return { ok: false, error: 'Pilih properti milik lawan.' };
    const owner = e.getPlayer(prop.ownerId);
    if (!owner || owner.bankrupt) return { ok: false, error: 'Pemilik properti itu sudah tidak main.' };
    if (prop.level > 0) return { ok: false, error: 'Properti dengan Container tidak bisa diambil alih.' };
    if (prop.mortgaged) return { ok: false, error: 'Properti yang digadai tidak bisa diambil alih.' };
    const price = tile.price * 2;
    if (p.tokens < price) return { ok: false, error: `Token tidak cukup (butuh ${price} TKN).` };
    e.changeTokens(p, -price, `Kartu ${c.name}: ambil alih ${tile.name}`);
    e.changeTokens(owner, price, `Kartu ${c.name}: ${tile.name} diambil ${p.name}`);
    prop.ownerId = p.id;
    return { ok: true, detail: `${tile.name} direbut dari ${owner.name} seharga ${price} TKN.` };
  },

  load_balancer: (e, p, c, pl) => {
    const r = resolveOpponent(e, p, pl);
    if (r.error) return { ok: false, error: r.error };
    const steps = Math.floor(Number(pl.steps));
    if (!Number.isInteger(steps) || steps < 1 || steps > 3) return { ok: false, error: 'Pilih geser 1, 2, atau 3 petak.' };
    if (r.target.inJail) return { ok: false, error: `${r.target.name} sedang di Debug Room, tidak bisa digeser.` };
    e.applyRemoteMove(r.target, steps);
    return { ok: true, detail: `${r.target.name} digeser maju ${steps} petak ke ${e.tiles[r.target.position]?.name || 'petak lain'}.` };
  },

  git_revert: (e, p, c) => {
    const last = p.lastPayment;
    if (!last || last.amount <= 0) return { ok: false, error: 'Belum ada pembayaran sewa/pajak yang bisa dikembalikan.' };
    const refund = Math.min(500, last.amount);
    e.changeTokens(p, refund, `Kartu ${c.name}: refund ${last.kind === 'tax' ? 'pajak' : 'sewa'}`);
    p.lastPayment = null;
    return { ok: true, detail: `Pembayaran terakhir dikembalikan +${refund} TKN.` };
  }
};

function applyCard(engine, player, def, payload = {}) {
  const fn = EFFECTS[def.id] || extra.effects[def.id];
  if (!fn) return { ok: false, error: 'Efek kartu belum tersedia.' };
  return fn(engine, player, def, payload || {});
}

// ---------- AI Bot ----------
function richestOpponent(engine, bot, minTokens = 100) {
  return opponentsOf(engine, bot)
    .filter(o => o.tokens >= minTokens)
    .sort((a, b) => b.tokens - a.tokens)[0] || null;
}

function bestOppProperty(engine, bot, { freeOnly = false } = {}) {
  let best = null;
  for (const tile of engine.tiles) {
    const prop = engine.state.properties[tile.id];
    if (!prop || !prop.ownerId || prop.ownerId === bot.id || prop.mortgaged) continue;
    const owner = engine.getPlayer(prop.ownerId);
    if (!owner || owner.bankrupt) continue;
    if (!freeOnly && prop.level > 0) continue;
    const score = (prop.level || 0) * 100 + tile.price;
    if (!best || score > best.score) best = { tile, prop, owner, score };
  }
  return best;
}

function ownedProps(engine, bot, fn) {
  return engine.tiles.filter(t => {
    const prop = engine.state.properties[t.id];
    return prop && prop.ownerId === bot.id && fn(t, prop);
  });
}

function planLoadBalancer(engine, bot) {
  let best = null;
  for (const target of opponentsOf(engine, bot)) {
    if (target.inJail) continue;
    for (let steps = 1; steps <= 3; steps++) {
      const pos = (target.position + steps) % 40;
      const tile = engine.tiles[pos];
      const prop = engine.state.properties[pos];
      let score = 0;
      if (tile.type === 'go_to_jail') score = 4;
      else if (tile.type === 'tax') score = Math.floor((tile.amount || 0) / 50);
      else if (prop && prop.ownerId === bot.id && !prop.mortgaged) score = Math.floor(engine.calculateRent(pos) / 40);
      if (target.position + steps >= 40) score -= 4;
      if (!best || score > best.score) best = { score, targetId: target.id, steps };
    }
  }
  return best && best.score >= 2 ? { targetId: best.targetId, steps: best.steps } : null;
}

// Hasil: { card, payload } atau null. Bot memakai kartu bila efeknya jelas menguntungkan,
// atau bila tangan penuh agar tidak ada kartu yang mubazir.
function planBotCard(engine, bot) {
  const phase = engine.state.phase;
  const flags = engine.state.turnFlags;
  if (!engine.state.settings.enableCards || flags.cardUsed || !bot.cards.length) return null;
  const handFull = bot.cards.length >= MAX_HAND;
  const owned = ownedProps(engine, bot, () => true);

  for (const card of bot.cards) {
    const def = getCardDef(card.id);
    if (!def || def.auto || !def.phases.includes(phase)) continue;
    if (def.noJail && bot.inJail) continue;
    if (def.onlyJail && !bot.inJail) continue;
    let payload = null;
    const opp = richestOpponent(engine, bot);

    switch (def.id) {
      case 'cashback_api': case 'venture_funding': case 'unicorn_round':
        payload = {}; break;
      case 'crowdfunding': case 'pull_request':
        if (opponentsOf(engine, bot).some(o => o.tokens > 100)) payload = {}; break;
      case 'ddos_ringan': case 'memory_leak': case 'zero_day':
        if (opp) payload = { targetId: opp.id }; break;
      case 'force_quit': {
        const t = opponentsOf(engine, bot).find(o => !o.inJail);
        if (t && (handFull || Math.random() < 0.5)) payload = { targetId: t.id };
        break;
      }
      case 'server_down': {
        const b = bestOppProperty(engine, bot, { freeOnly: true });
        if (b && (b.prop.level > 0 || handFull)) payload = { tileId: b.tile.id };
        break;
      }
      case 'price_bump': case 'surge_pricing': case 'root_access': {
        const mult = def.id === 'price_bump' ? 1.25 : def.id === 'surge_pricing' ? 1.5 : 2;
        if (owned.length >= 1 && (bot.rentMult || 1) < mult) payload = {};
        break;
      }
      case 'patch_cepat': case 'cache_hit': case 'firewall':
        if (handFull || opponentsOf(engine, bot).some(o => ownedProps(engine, o, () => true).length >= 3)) payload = {};
        break;
      case 'retry':
        if (handFull) payload = {};
        break;
      case 'kode_promo': {
        const tile = engine.tiles[bot.position];
        if (phase === 'buy_decision' && tile.price >= 150) payload = {};
        else if (phase === 'waiting_roll' && handFull) payload = {};
        break;
      }
      case 'ci_cd':
        if (phase === 'can_end_turn' && engine.canUpgradeProperty(bot.id, bot.position).ok
          && bot.tokens >= (engine.tiles[bot.position].buildCost || 0) + 100) payload = {};
        break;
      case 'refactor': {
        if (bot.tokens < 0) {
          const t = ownedProps(engine, bot, (_, pr) => pr.level > 0)[0];
          if (t) payload = { tileId: t.id };
        }
        break;
      }
      case 'remote_deploy': {
        const t = ownedProps(engine, bot, (tile, pr) => tile.type === 'property' && pr.level < 5 && !pr.mortgaged
          && bot.tokens >= engine.getBuildCost(bot, tile) + 300)[0];
        if (t) payload = { tileId: t.id };
        break;
      }
      case 'hostile_takeover': {
        const b = bestOppProperty(engine, bot);
        if (b && b.tile.group && bot.tokens >= b.tile.price * 2 + 300) {
          const groupInfo = COLOR_GROUPS[b.tile.group];
          const mineInGroup = (groupInfo?.members || []).filter(id => engine.state.properties[id]?.ownerId === bot.id).length;
          if (groupInfo && mineInGroup === groupInfo.members.length - 1) payload = { tileId: b.tile.id };
        }
        break;
      }
      case 'git_revert':
        if (bot.lastPayment && bot.lastPayment.amount >= 120) payload = {};
        break;
      case 'load_balancer':
        payload = planLoadBalancer(engine, bot);
        break;
      case 'hotfix_gratis':
        payload = {}; break;
      case 'sudo_step': case 'safe_mode':
        if (handFull) payload = {};
        break;
      case 'rollback_step':
        if (handFull) payload = {};
        break;
      case 'cherry_pick':
        if (handFull) payload = { value: 1 + Math.floor(Math.random() * 6) };
        break;
      default:
        payload = extra.botPayload(engine, bot, def, handFull);
        break;
    }
    if (payload) return { card, payload };
  }
  return null;
}

module.exports = {
  MAX_HAND,
  OFFER_SIZE,
  REROLLS_PER_OFFER,
  pickOtherCardId,
  TIER_ODDS,
  TIER_INFO,
  CARD_DEFS,
  BACKUP_RESTORE_BALANCE,
  getCardDef,
  freshTurnFlags,
  pickTier,
  pickCardId,
  applyCard,
  planBotCard
};
