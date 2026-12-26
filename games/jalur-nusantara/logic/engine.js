const crypto = require('crypto');
const { CITIES, ROUTES, MISSIONS } = require('./map');

const COLORS = ['merah', 'biru', 'hijau', 'kuning', 'ungu'];
const WILD = 'kapal';
const POINTS = { 1: 1, 2: 2, 3: 4, 4: 7 };
const TRAINS = 15;
const MARKET_SIZE = 5;
const MAX_PLAYERS = 4;
const LONGEST_BONUS = 8;
const STYLES = [
  // Sengaja berbeda dari warna kartu/jalur supaya jalur yang sudah direbut langsung terlihat.
  { color: '#171717', symbol: '●' }, { color: '#db2777', symbol: '■' },
  { color: '#ea580c', symbol: '▲' }, { color: '#0d9488', symbol: '◆' }
];

const shuffle = list => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

// Jarak terpendek antar kota. cost(route) = null berarti jalur tidak bisa dilewati.
function shortestPath(from, to, cost) {
  const dist = { [from]: 0 };
  const via = {};
  const open = new Set([from]);
  while (open.size) {
    let city = null;
    for (const c of open) if (city === null || dist[c] < dist[city]) city = c;
    open.delete(city);
    for (const r of ROUTES) {
      if (r.a !== city && r.b !== city) continue;
      const step = cost(r);
      if (step === null) continue;
      const next = r.a === city ? r.b : r.a;
      if (dist[next] === undefined || dist[city] + step < dist[next]) {
        dist[next] = dist[city] + step;
        via[next] = { route: r, prev: city };
        open.add(next);
      }
    }
  }
  if (dist[to] === undefined) return null;
  const routes = [];
  for (let c = to; c !== from; c = via[c].prev) routes.push(via[c].route);
  return { length: dist[to], routes };
}

const MISSION_POOL = MISSIONS.map(([a, b], id) => {
  const length = shortestPath(a, b, r => r.len).length;
  return { id, a, b, length, value: length + 2 };
});

const ok = () => ({ ok: true });
const fail = error => ({ ok: false, error });

class JalurEngine {
  constructor(onChange, { botDelay = 1200 } = {}) {
    this.onChange = onChange;
    this.botDelay = botDelay;
    this.players = [];
    this.botTimer = null;
    this.resetBoard();
  }

  resetBoard() {
    clearTimeout(this.botTimer);
    this.phase = 'lobby';
    this.owners = {}; // routeId -> playerId
    this.deck = [];
    this.discard = [];
    this.market = [];
    this.turn = 0;
    this.drawn = 0;
    this.finalTurns = null;
    this.passStreak = 0;
    this.results = null;
    this.lastEvent = '';
  }

  // ---------- Lobby ----------
  join({ name, token } = {}) {
    const known = token && this.players.find(p => p.token === token);
    if (known) {
      known.connected = true;
      this.emit();
      return { ok: true, playerId: known.id, token: known.token };
    }
    if (this.phase !== 'lobby') return fail('Permainan sudah berjalan.');
    if (this.players.length >= MAX_PLAYERS) return fail('Ruangan penuh (maksimal 4 pemain).');
    const clean = String(name || '').trim().slice(0, 14);
    if (!clean) return fail('Isi nama dulu.');
    if (this.players.some(p => p.name.toLowerCase() === clean.toLowerCase())) return fail('Nama sudah dipakai.');
    const player = this.createPlayer(clean, false);
    this.emit();
    return { ok: true, playerId: player.id, token: player.token };
  }

  createPlayer(name, isBot) {
    const style = STYLES.find(s => !this.players.some(p => p.symbol === s.symbol));
    const player = {
      id: crypto.randomUUID(), token: crypto.randomUUID(), name, isBot, connected: true,
      color: style.color, symbol: style.symbol, hand: {}, missions: [], trains: TRAINS, score: 0
    };
    this.players.push(player);
    return player;
  }

  addBot() {
    if (this.phase !== 'lobby') return fail('Permainan sudah berjalan.');
    if (this.players.length >= MAX_PLAYERS) return fail('Ruangan penuh.');
    let n = 1;
    while (this.players.some(p => p.name === `Bot ${n}`)) n++;
    this.createPlayer(`Bot ${n}`, true);
    this.emit();
    return ok();
  }

  removePlayer(id) {
    if (this.phase !== 'lobby') return fail('Tidak bisa mengeluarkan pemain saat bermain.');
    this.players = this.players.filter(p => p.id !== id);
    this.emit();
    return ok();
  }

  setConnected(id, connected) {
    const p = this.players.find(x => x.id === id);
    if (!p) return;
    p.connected = connected;
    this.emit();
  }

  start() {
    if (this.phase !== 'lobby') return fail('Permainan sudah berjalan.');
    if (this.players.length < 2) return fail('Minimal 2 pemain.');
    this.resetBoard();
    this.phase = 'playing';
    this.deck = shuffle([
      ...COLORS.flatMap(c => Array(12).fill(c)),
      ...Array(14).fill(WILD)
    ]);
    const long = shuffle(MISSION_POOL.filter(m => m.length >= 6));
    const short = shuffle(MISSION_POOL.filter(m => m.length < 6));
    for (const p of this.players) {
      p.hand = Object.fromEntries([...COLORS, WILD].map(c => [c, 0]));
      p.trains = TRAINS;
      p.score = 0;
      for (let i = 0; i < 4; i++) p.hand[this.deck.pop()]++;
      p.missions = [long.pop(), short.pop()].filter(Boolean);
    }
    this.fillMarket();
    this.turn = crypto.randomInt(this.players.length);
    this.lastEvent = `${this.current().name} jalan duluan.`;
    this.emit();
    return ok();
  }

  // Kembali ke lobby dengan pemain yang sama.
  reset({ clearPlayers = false } = {}) {
    this.resetBoard();
    if (clearPlayers) this.players = [];
    for (const p of this.players) Object.assign(p, { hand: {}, missions: [], trains: TRAINS, score: 0 });
    this.emit();
    return ok();
  }

  // ---------- Kartu ----------
  drawFromDeck() {
    if (!this.deck.length) this.deck = shuffle(this.discard.splice(0));
    return this.deck.pop() || null;
  }

  fillMarket() {
    while (this.market.length < MARKET_SIZE) {
      const card = this.drawFromDeck();
      if (!card) break;
      this.market.push(card);
    }
  }

  current() { return this.players[this.turn]; }

  checkTurn(id) {
    if (this.phase !== 'playing') return fail('Permainan belum berjalan.');
    if (this.current().id !== id) return fail('Belum giliranmu.');
    return null;
  }

  // source: indeks kartu terbuka (0-4) atau 'deck'
  draw(id, source) {
    const bad = this.checkTurn(id);
    if (bad) return bad;
    const p = this.current();
    let card;
    if (source === 'deck') {
      card = this.drawFromDeck();
    } else if (Number.isInteger(source) && this.market[source]) {
      card = this.market.splice(source, 1)[0];
      this.fillMarket();
    }
    if (!card) return fail('Kartu tidak tersedia.');
    p.hand[card]++;
    this.drawn++;
    this.passStreak = 0;
    this.lastEvent = `${p.name} mengambil kartu (${this.drawn}/2).`;
    if (this.drawn >= 2 || (!this.market.length && !this.deck.length && !this.discard.length)) this.nextTurn();
    this.emit();
    return ok();
  }

  // Kartu yang dipakai untuk membayar jalur, atau null bila tidak cukup.
  payment(p, route, wanted) {
    const minWild = route.sea ? 1 : 0;
    if (p.trains < route.len || p.hand[WILD] < minWild) return null;
    let color = route.color;
    if (color === 'abu') {
      color = COLORS.includes(wanted) ? wanted : [...COLORS].sort((a, b) => p.hand[b] - p.hand[a])[0];
    }
    const useColor = Math.min(p.hand[color], route.len - minWild);
    const useWild = route.len - useColor;
    return useWild <= p.hand[WILD] ? { color, useColor, useWild } : null;
  }

  claim(id, routeId, color) {
    const bad = this.checkTurn(id);
    if (bad) return bad;
    if (this.drawn) return fail('Kamu sudah mengambil kartu, selesaikan ambil kartunya.');
    const route = ROUTES[routeId];
    if (!route) return fail('Jalur tidak ada.');
    if (this.owners[route.id]) return fail('Jalur sudah diambil.');
    const p = this.current();
    const pay = this.payment(p, route, color);
    if (!pay) return fail(route.sea ? 'Kartu tidak cukup. Jalur laut butuh minimal 1 kartu kapal.' : 'Kartu atau gerbong tidak cukup.');
    p.hand[pay.color] -= pay.useColor;
    p.hand[WILD] -= pay.useWild;
    this.discard.push(...Array(pay.useColor).fill(pay.color), ...Array(pay.useWild).fill(WILD));
    this.fillMarket();
    this.owners[route.id] = p.id;
    p.trains -= route.len;
    p.score += POINTS[route.len];
    this.passStreak = 0;
    this.lastEvent = `${p.name} merebut ${CITIES[route.a][0]} – ${CITIES[route.b][0]} (+${POINTS[route.len]}).`;
    this.nextTurn();
    this.emit();
    return ok();
  }

  // Dipakai saat tidak ada aksi yang bisa dilakukan, atau host melewati pemain yang terputus.
  pass(id) {
    const bad = this.checkTurn(id);
    if (bad) return bad;
    this.lastEvent = `${this.current().name} melewati giliran.`;
    this.passStreak++;
    this.nextTurn();
    this.emit();
    return ok();
  }

  nextTurn() {
    this.drawn = 0;
    if (this.finalTurns !== null) {
      this.finalTurns--;
    } else if (this.current().trains <= 2) {
      this.finalTurns = this.players.length;
      this.lastEvent += ' Gerbong hampir habis: semua pemain dapat 1 giliran terakhir.';
    }
    const maxTrains = Math.max(...this.players.map(p => p.trains));
    const noRouteLeft = !ROUTES.some(r => !this.owners[r.id] && r.len <= maxTrains);
    if (this.finalTurns === 0 || noRouteLeft || this.passStreak >= this.players.length * 2) {
      this.finish();
      return;
    }
    this.turn = (this.turn + 1) % this.players.length;
  }

  // ---------- Skor ----------
  missionDone(p, m) {
    return Boolean(shortestPath(m.a, m.b, r => (this.owners[r.id] === p.id ? r.len : null)));
  }

  longestRoute(p) {
    const mine = ROUTES.filter(r => this.owners[r.id] === p.id);
    const used = new Set();
    const walk = city => mine.reduce((best, r) => {
      if (used.has(r.id) || (r.a !== city && r.b !== city)) return best;
      used.add(r.id);
      const total = r.len + walk(r.a === city ? r.b : r.a);
      used.delete(r.id);
      return Math.max(best, total);
    }, 0);
    return mine.reduce((best, r) => Math.max(best, walk(r.a), walk(r.b)), 0);
  }

  finish() {
    if (this.phase !== 'playing') return;
    this.phase = 'finished';
    clearTimeout(this.botTimer);
    const longest = this.players.map(p => this.longestRoute(p));
    const top = Math.max(...longest);
    this.results = this.players.map((p, i) => {
      const missions = p.missions.map(m => ({ ...m, done: this.missionDone(p, m) }));
      const mission = missions.reduce((sum, m) => sum + (m.done ? m.value : -m.value), 0);
      const bonus = top > 0 && longest[i] === top ? LONGEST_BONUS : 0;
      return {
        id: p.id, name: p.name, color: p.color, symbol: p.symbol, route: p.score,
        mission, bonus, longest: longest[i], total: p.score + mission + bonus, missions
      };
    }).sort((a, b) => b.total - a.total);
  }

  // ---------- Bot ----------
  botMove() {
    const p = this.current();
    if (this.phase !== 'playing' || !p.isBot) return;
    const free = ROUTES.filter(r => !this.owners[r.id] && r.len <= p.trains);
    let targets = [];
    for (const m of p.missions) {
      if (this.missionDone(p, m)) continue;
      const path = shortestPath(m.a, m.b, r => {
        if (this.owners[r.id] === p.id) return 0;
        return this.owners[r.id] ? null : r.len;
      });
      if (path && path.length <= p.trains) targets.push(...path.routes.filter(r => !this.owners[r.id]));
    }
    const handSize = Object.values(p.hand).reduce((a, b) => a + b, 0);
    const pool = targets.length && handSize < 12 ? targets : free;
    const best = pool.filter(r => this.payment(p, r)).sort((a, b) => b.len - a.len)[0];
    if (best && !this.drawn) {
      this.claim(p.id, best.id);
      return;
    }
    const wanted = new Set(targets.map(r => r.color));
    if (targets.some(r => r.sea) && !p.hand[WILD]) wanted.add(WILD);
    const index = this.market.findIndex(c => wanted.has(c));
    const res = this.draw(p.id, index >= 0 ? index : 'deck');
    if (!res.ok) {
      const other = this.draw(p.id, 0);
      if (!other.ok) this.pass(p.id);
    }
  }

  scheduleBot() {
    clearTimeout(this.botTimer);
    if (this.phase === 'playing' && this.current().isBot) {
      this.botTimer = setTimeout(() => this.botMove(), this.botDelay);
    }
  }

  emit() {
    this.scheduleBot();
    this.onChange();
  }

  // Kartu dan misi hanya dikirim ke pemiliknya.
  stateFor(viewerId) {
    const me = this.players.find(p => p.id === viewerId);
    return {
      phase: this.phase,
      owners: this.owners,
      turnId: this.phase === 'playing' ? this.current().id : null,
      drawn: this.drawn,
      finalTurns: this.finalTurns,
      lastEvent: this.lastEvent,
      results: this.results,
      market: this.phase === 'playing' ? this.market : [],
      deckCount: this.deck.length + this.discard.length,
      players: this.players.map(p => ({
        id: p.id, name: p.name, color: p.color, symbol: p.symbol, isBot: p.isBot, connected: p.connected,
        trains: p.trains, score: p.score, cards: Object.values(p.hand).reduce((a, b) => a + b, 0)
      })),
      me: me ? {
        id: me.id,
        hand: me.hand,
        missions: me.missions.map(m => ({ ...m, done: this.phase !== 'lobby' && this.missionDone(me, m) })),
        claimable: this.phase === 'playing' && this.current().id === me.id && !this.drawn
          ? ROUTES.filter(r => !this.owners[r.id]).flatMap(r => {
            const colors = r.color === 'abu' ? COLORS : [r.color];
            const pays = colors.map(c => this.payment(me, r, c)).filter(Boolean);
            // Pilihan yang hanya memakai kartu kapal cukup muncul sekali.
            const unique = pays.filter((x, i) => pays.findIndex(y => (y.useColor ? y.color : '') === (x.useColor ? x.color : '')) === i);
            return unique.map(pay => ({ routeId: r.id, ...pay, points: POINTS[r.len] }));
          })
          : []
      } : null
    };
  }
}

module.exports = { JalurEngine, COLORS };
