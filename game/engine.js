const crypto = require('crypto');
const { COLOR_GROUPS, TILES } = require('./boardData');
const { RUNTIME_CARDS, BENGKOD_CARDS, DEBUG_QUIZZES } = require('./cardsData');
const { FATE_EFFECTS, getFate, getRules, applyFateToTiles } = require('./fateData');
const {
  MAX_HAND, OFFER_SIZE, REROLLS_PER_OFFER, TIER_INFO, BACKUP_RESTORE_BALANCE,
  getCardDef, freshTurnFlags, pickTier, pickOtherCardId, applyCard, planBotCard
} = require('./deployCards');

const MAX_QUIZ_ATTEMPTS = 3;

// Status sementara akibat Kartu Deploy.
const freshCardState = () => ({
  diceDebuff: 0, deadline: false, vendorLockBy: null, doubleRent: false, loans: [], pendingLanding: false
});

const PLAYER_COLORS = [
  '#ED1B24', // Classic Red
  '#0072BB', // Classic Blue
  '#1FB25A', // Classic Green
  '#F7941D', // Classic Orange
  '#D93A96', // Classic Magenta
  '#7C3AED'  // Royal Violet
];

const BOT_PROFILES = [
  { name: 'Bot_Copilot', avatar: '♜︎' },
  { name: 'Bot_Linux',   avatar: '♞︎' },
  { name: 'Bot_Docker',  avatar: '♛︎' },
  { name: 'Bot_Rust',    avatar: '▲' },
  { name: 'Bot_Python',  avatar: '★' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function nowTime() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

class MonopolyEngine {
  constructor(onStateChange) {
    this.onStateChange = onStateChange || (() => {});
    this.botTimer = null;
    this.quizTimer = null;
    this.activeQuizAnswer = null;
    this.resetAll();
  }

  resetAll() {
    this.clearBotTimer();
    this.clearQuizTimer();
    this.activeQuizAnswer = null;
    this.runtimeDeck = shuffle(RUNTIME_CARDS);
    this.bengkodDeck = shuffle(BENGKOD_CARDS);
    this.quizPool = shuffle(DEBUG_QUIZZES);
    this.tiles = TILES;

    this.state = {
      status: 'lobby', // lobby | playing | finished
      paused: false,
      activeSaveId: null,
      activeSaveName: null,
      settings: {
        startingTokens: 1500,
        goBonus: 200,
        freeParkingPot: true,
        enableQuiz: true,
        enableFate: true,
        fateChoice: null, // efek pilihan host, dipakai kalau acak (enableFate) mati
        enableCards: true
      },
      fate: null,
      turnFlags: freshTurnFlags(),
      tierSchedule: [], // warna kartu DEPLOY ke-1, ke-2, dst. sama untuk semua pemain
      upgradeCountThisTurn: 0,
      players: [],
      properties: this.createInitialProperties(),
      turnIndex: 0,
      turnNumber: 1,
      phase: 'waiting_roll', // waiting_roll | in_jail_choice | quiz_active | buy_decision | can_end_turn
      doublesCount: 0,
      canRollAgain: false,
      boughtTileThisTurn: null,
      upgradedTileThisTurn: null,
      lastDice: null,
      lastEvent: null,
      lastCardEvent: null,
      lastMove: null,
      turnOrderReveal: null,
      coffeePot: 100,
      activeQuiz: null,
      pendingTrades: [],
      logs: [],
      winnerId: null,
      rankings: []
    };

    this.addLog('Sistem Monopoli Bengkod LAN siap. Scan QR di layar untuk bergabung!', 'system');
  }

  createInitialProperties() {
    const props = {};
    for (const tile of this.tiles) {
      if (tile.type === 'property' || tile.type === 'server' || tile.type === 'utility') {
        props[tile.id] = {
          ownerId: null,
          level: 0, // 0=tanah, 1..4=Container, 5=Data Center
          mortgaged: false,
          frozenUntilTurn: 0
        };
      }
    }
    return props;
  }

  getRules() {
    return getRules(this.state.fate?.id);
  }

  getGoBonus() {
    return this.state.settings.goBonus * this.getRules().goBonusMultiplier;
  }

  setFate(fate) {
    this.state.fate = fate ? { id: fate.id, name: fate.name, desc: fate.desc, accent: fate.accent } : null;
    this.tiles = applyFateToTiles(TILES, fate?.id);
  }

  clearBotTimer() {
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }

  clearQuizTimer() {
    if (this.quizTimer) {
      clearTimeout(this.quizTimer);
      this.quizTimer = null;
    }
  }

  armQuizTimer(ms) {
    this.clearQuizTimer();
    const quiz = this.state.activeQuiz;
    if (!quiz) return;
    quiz.endsAt = Date.now() + ms;
    quiz.remainingMs = ms;
    const pid = quiz.playerId;
    this.quizTimer = setTimeout(() => this.expireDebugQuiz(pid), ms);
  }

  emitState() {
    this.onStateChange(this.getPublicState());
  }

  getPublicState() {
    return {
      ...this.state,
      serverTime: Date.now(),
      rules: { ...this.getRules(), goBonus: this.getGoBonus() },
      tiles: this.tiles,
      colorGroups: COLOR_GROUPS
    };
  }

  addLog(text, type = 'info') {
    this.state.logs.unshift({
      id: crypto.randomBytes(4).toString('hex'),
      time: nowTime(),
      text,
      type
    });
    if (this.state.logs.length > 80) {
      this.state.logs.length = 80;
    }
  }

  setEvent(type, title, subtitle, detail = '', accent = '#38BDF8', extra = {}) {
    this.state.lastEvent = {
      id: crypto.randomBytes(4).toString('hex'),
      type,
      title,
      subtitle,
      detail,
      accent,
      timestamp: Date.now(),
      ...extra
    };
  }

  recordTransaction(player, amount, label) {
    player.transactions.unshift({
      id: crypto.randomBytes(4).toString('hex'),
      time: nowTime(),
      amount,
      label,
      balance: player.tokens
    });
    if (player.transactions.length > 50) {
      player.transactions.length = 50;
    }
  }

  changeTokens(player, delta, label) {
    player.tokens += delta;
    this.recordTransaction(player, delta, label);
  }

  getPlayer(playerId) {
    return this.state.players.find(p => p.id === playerId) || null;
  }

  getCurrentPlayer() {
    return this.state.players[this.state.turnIndex] || null;
  }

  getActivePlayers() {
    return this.state.players.filter(p => !p.bankrupt);
  }

  updateSettings(newSettings) {
    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Pengaturan hanya bisa diubah saat di Lobby.' };
    }
    const parsedTokens = Math.floor(Number(newSettings.startingTokens));
    if (Number.isFinite(parsedTokens) && parsedTokens >= 100 && parsedTokens <= 5000) {
      this.state.settings.startingTokens = parsedTokens;
    }
    if (typeof newSettings.freeParkingPot === 'boolean') {
      this.state.settings.freeParkingPot = newSettings.freeParkingPot;
    }
    if (typeof newSettings.enableQuiz === 'boolean') {
      this.state.settings.enableQuiz = newSettings.enableQuiz;
    }
    if (typeof newSettings.enableFate === 'boolean') {
      this.state.settings.enableFate = newSettings.enableFate;
    }
    if (typeof newSettings.enableCards === 'boolean') {
      this.state.settings.enableCards = newSettings.enableCards;
    }
    if (newSettings.fateChoice !== undefined) {
      this.state.settings.fateChoice = getFate(newSettings.fateChoice)?.id || null;
    }
    const { settings } = this.state;
    if (settings.enableFate || (!settings.enableCards && getRules(settings.fateChoice).goldOnly)) {
      settings.fateChoice = null;
    }
    this.emitState();
    return { ok: true };
  }

  joinPlayer({ playerId, name, avatar, color, claim = false }) {
    // Reconnect / Claim existing player
    if (playerId) {
      const existing = this.getPlayer(playerId);
      if (existing && !existing.isBot) {
        if (claim && existing.connected) {
          return { ok: false, error: 'Pemain ini sedang terhubung di perangkat lain.' };
        }
        existing.connected = true;
        this.addLog(`${existing.name} terhubung kembali.`, 'info');
        this.emitState();
        return { ok: true, player: existing, reconnected: true };
      }
    }

    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Game sudah dimulai! Tunggu ronde baru atau hubungi Host.' };
    }

    if (this.state.players.length >= 6) {
      return { ok: false, error: 'Room penuh (maksimal 6 pemain).' };
    }

    const cleanName = String(name || '').trim().slice(0, 16);
    if (!cleanName) {
      return { ok: false, error: 'Nama pemain wajib diisi.' };
    }

    const nameTaken = this.state.players.some(
      p => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (nameTaken) {
      return { ok: false, error: 'Nama sudah dipakai pemain lain.' };
    }

    const usedColors = new Set(this.state.players.map(p => p.color));
    const chosenColor = (color && !usedColors.has(color))
      ? color
      : (PLAYER_COLORS.find(c => !usedColors.has(c)) || PLAYER_COLORS[this.state.players.length % PLAYER_COLORS.length]);

    const player = {
      id: crypto.randomBytes(8).toString('hex'),
      name: cleanName,
      avatar: avatar || '♟︎',
      color: chosenColor,
      isBot: false,
      connected: true,
      tokens: this.state.settings.startingTokens,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailQuizAttempts: 0,
      jailFreeCards: 0,
      ...freshCardState(),
      cards: [],
      deployCount: 0,
      nextTier: null,
      cardOffers: [],
      rentMult: 1,
      oneDieNext: false,
      lastPayment: null,
      bankrupt: false,
      surrendered: false,
      lucky: false,
      transactions: []
    };

    this.state.players.push(player);
    this.addLog(`${player.avatar} ${player.name} bergabung ke room!`, 'join');
    this.emitState();
    return { ok: true, player, reconnected: false };
  }

  addBot() {
    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Bot hanya bisa ditambah saat di Lobby.' };
    }
    if (this.state.players.length >= 6) {
      return { ok: false, error: 'Room penuh (maksimal 6 pemain).' };
    }

    const existingNames = new Set(this.state.players.map(p => p.name));
    const profile = BOT_PROFILES.find(b => !existingNames.has(b.name)) || {
      name: `Bot_Dev${this.state.players.length + 1}`,
      avatar: '◆'
    };

    const usedColors = new Set(this.state.players.map(p => p.color));
    const chosenColor = PLAYER_COLORS.find(c => !usedColors.has(c)) || PLAYER_COLORS[0];

    const bot = {
      id: 'bot_' + crypto.randomBytes(5).toString('hex'),
      name: profile.name,
      avatar: profile.avatar,
      color: chosenColor,
      isBot: true,
      connected: true,
      tokens: this.state.settings.startingTokens,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailQuizAttempts: 0,
      jailFreeCards: 0,
      ...freshCardState(),
      cards: [],
      deployCount: 0,
      nextTier: null,
      cardOffers: [],
      rentMult: 1,
      oneDieNext: false,
      lastPayment: null,
      bankrupt: false,
      surrendered: false,
      lucky: false,
      transactions: []
    };

    this.state.players.push(bot);
    this.addLog(`${bot.avatar} ${bot.name} (AI) ditambahkan ke room.`, 'join');
    this.emitState();
    return { ok: true, player: bot };
  }

  removePlayer(playerId) {
    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Pemain hanya bisa dikeluarkan saat di Lobby.' };
    }
    const idx = this.state.players.findIndex(p => p.id === playerId);
    if (idx === -1) return { ok: false, error: 'Pemain tidak ditemukan.' };
    const [removed] = this.state.players.splice(idx, 1);
    this.addLog(`${removed.avatar} ${removed.name} keluar dari lobby.`, 'info');
    this.emitState();
    return { ok: true };
  }

  togglePlayerLuck(playerId) {
    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Pengaturan bintang hanya bisa diubah sebelum permainan dimulai.' };
    }
    const p = this.getPlayer(playerId);
    if (!p) return { ok: false, error: 'Pemain tidak ditemukan.' };
    p.lucky = !p.lucky;
    this.emitState();
    return { ok: true, lucky: p.lucky };
  }

  setPlayerConnection(playerId, connected) {
    const p = this.getPlayer(playerId);
    if (!p || p.isBot) return;
    p.connected = connected;
    this.emitState();
  }

  startGame() {
    if (this.state.status !== 'lobby') {
      return { ok: false, error: 'Game sudah berjalan.' };
    }
    if (this.state.players.length < 2) {
      return { ok: false, error: 'Minimal 2 pemain (atau tambah Bot AI) untuk memulai.' };
    }

    this.state.status = 'playing';
    this.state.paused = false;
    this.state.activeSaveId = null;
    this.state.activeSaveName = null;
    // Acak urutan bermain dengan animasi kartu acak di TV!
    this.state.players = shuffle(this.state.players);
    // Jika ada pemain berbintang (80% hoki), beri peluang 80% main duluan (#1)
    const luckyPlayers = this.state.players.filter(p => p.lucky);
    if (luckyPlayers.length > 0 && Math.random() < 0.8) {
      const chosen = luckyPlayers[Math.floor(Math.random() * luckyPlayers.length)];
      const idx = this.state.players.indexOf(chosen);
      if (idx > 0) {
        [this.state.players[0], this.state.players[idx]] = [this.state.players[idx], this.state.players[0]];
      }
    }
    // Efek khusus kartu tidak ikut diundi kalau Kartu Deploy dimatikan
    const fatePool = FATE_EFFECTS.filter(f => this.state.settings.enableCards || !f.rules.goldOnly);
    const fate = this.state.settings.enableFate
      ? fatePool[Math.floor(Math.random() * fatePool.length)]
      : getFate(this.state.settings.fateChoice);
    this.setFate(fate);
    const rules = this.getRules();
    this.state.properties = this.createInitialProperties();
    this.state.coffeePot = this.state.settings.freeParkingPot ? 100 : 0;
    this.state.turnIndex = 0;
    this.state.turnNumber = 1;
    this.state.phase = 'waiting_roll';
    this.state.doublesCount = 0;
    this.state.canRollAgain = false;
    this.state.boughtTileThisTurn = null;
    this.state.upgradedTileThisTurn = null;
    this.state.upgradeCountThisTurn = 0;
    this.state.turnFlags = freshTurnFlags();
    this.state.lastDice = null;
    this.state.lastCardEvent = null;
    this.state.lastMove = null;
    this.state.pendingTrades = [];
    this.state.winnerId = null;
    this.state.rankings = [];

    this.state.tierSchedule = [];
    for (const p of this.state.players) {
      Object.assign(p, freshCardState());
      p.deployCount = 0;
      p.cardOffers = [];
      p.nextTier = this.state.settings.enableCards ? this.tierAt(0) : null;
      p.tokens = Math.round(this.state.settings.startingTokens * rules.startingTokensMultiplier);
      p.position = 0;
      p.inJail = false;
      p.jailTurns = 0;
      p.jailQuizAttempts = 0;
      p.jailFreeCards = rules.startingJailCards;
      p.cards = [];
      p.rentMult = 1;
      p.oneDieNext = false;
      p.lastPayment = null;
      p.bankrupt = false;
      p.surrendered = false;
      p.transactions = [];
      this.recordTransaction(p, p.tokens, 'Modal Awal Bengkod Token');
    }

    this.state.turnOrderReveal = {
      id: crypto.randomBytes(5).toString('hex'),
      order: this.state.players.map((p, idx) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        isBot: p.isBot,
        rank: idx + 1
      })),
      timestamp: Date.now(),
      fate: this.state.fate,
      wheel: fate && this.state.settings.enableFate ? fatePool.map(f => ({ id: f.id, name: f.name, accent: f.accent })) : []
    };

    const first = this.getCurrentPlayer();
    if (fate) this.addLog(`MODE: ${fate.name} — ${fate.desc}`, 'system');
    this.addLog(`=== GAME DIMULAI! Urutan main diacak — ${first.name} mendapat giliran #1! ===`, 'system');
    this.setEvent(
      'game_start',
      'MONOPOLI BENGKOD DIMULAI!',
      `Giliran pertama: ${first.avatar} ${first.name}`,
      fate ? `Mode: ${fate.name} — ${fate.desc}` : 'Gunakan HP kalian untuk roll dadu dan kelola Token Bank!',
      first.color
    );
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  // --- HELPER PERHITUNGAN PROPERTI ---
  ownsFullGroup(playerId, group) {
    const groupInfo = COLOR_GROUPS[group];
    if (!groupInfo) return false;
    return groupInfo.members.every(tid => {
      const prop = this.state.properties[tid];
      return prop && prop.ownerId === playerId && !prop.mortgaged;
    });
  }

  countOwnedInGroup(playerId, group) {
    const groupInfo = COLOR_GROUPS[group];
    if (!groupInfo) return 0;
    return groupInfo.members.filter(tid => {
      const prop = this.state.properties[tid];
      return prop && prop.ownerId === playerId && !prop.mortgaged;
    }).length;
  }

  calculateRent(tileId, diceTotal = 7) {
    const tile = this.tiles[tileId];
    const prop = this.state.properties[tileId];
    if (!tile || !prop || !prop.ownerId || prop.mortgaged) return 0;
    if ((prop.frozenUntilTurn || 0) > this.state.turnNumber) return 0;
    const rent = this.calculateBaseRent(tile, prop, diceTotal);
    const owner = this.getPlayer(prop.ownerId);
    const mult = (owner && owner.rentMult > 1 ? owner.rentMult : 1) * (prop.overclocked ? 1.5 : 1);
    return mult === 1 ? rent : Math.round(rent * mult);
  }

  calculateBaseRent(tile, prop, diceTotal) {
    if (tile.type === 'property') {
      if (prop.level === 0) {
        const base = tile.rent[0];
        return this.ownsFullGroup(prop.ownerId, tile.group) ? base * 2 : base;
      }
      return tile.rent[prop.level] || tile.rent[tile.rent.length - 1];
    }

    if (tile.type === 'server') {
      const count = this.countOwnedInGroup(prop.ownerId, 'server');
      return tile.rent[Math.max(0, count - 1)] || 25;
    }

    if (tile.type === 'utility') {
      const count = this.countOwnedInGroup(prop.ownerId, 'utility');
      return Math.round(diceTotal * (count >= 2 ? 10 : 4) * this.getRules().rentMultiplier);
    }

    return 0;
  }

  getPlayerNetWorth(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return 0;
    let total = p.tokens;
    for (const tile of this.tiles) {
      const prop = this.state.properties[tile.id];
      if (prop && prop.ownerId === playerId) {
        total += prop.mortgaged ? Math.floor(tile.price / 2) : tile.price;
        if (tile.buildCost && prop.level > 0) {
          total += prop.level * tile.buildCost;
        }
      }
    }
    return total;
  }

  getLiquidationCapacity(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return 0;
    let liquid = p.tokens;
    for (const tile of this.tiles) {
      const prop = this.state.properties[tile.id];
      if (prop && prop.ownerId === playerId) {
        if (tile.buildCost && prop.level > 0) {
          liquid += prop.level * Math.floor(tile.buildCost / 2);
        }
        if (!prop.mortgaged && !this.getRules().noMortgage) {
          liquid += tile.mortgage;
        }
      }
    }
    return liquid;
  }

  // --- PAUSE, SAVE & LOAD SNAPSHOT ---
  setPaused(paused) {
    if (this.state.status !== 'playing') {
      return { ok: false, error: 'Pause hanya tersedia saat permainan sedang berjalan.' };
    }
    const next = Boolean(paused);
    if (this.state.paused === next) return { ok: true, paused: next };

    this.state.paused = next;
    if (next) {
      this.clearBotTimer();
      if (this.state.activeQuiz && this.state.activeQuiz.endsAt) {
        this.state.activeQuiz.remainingMs = Math.max(1000, this.state.activeQuiz.endsAt - Date.now());
        this.state.activeQuiz.endsAt = null;
        this.clearQuizTimer();
      }
      this.addLog('=== PERMAINAN DI-PAUSE OLEH HOST ===', 'system');
    } else {
      if (this.state.activeQuiz) {
        this.armQuizTimer(this.state.activeQuiz.remainingMs || this.getRules().quizTimeMs);
      }
      this.addLog('=== PERMAINAN DILANJUTKAN ===', 'system');
    }
    this.emitState();
    if (!next) {
      this.maybeRunBot();
    }
    return { ok: true, paused: next };
  }

  togglePause() {
    return this.setPaused(!this.state.paused);
  }

  setActiveSaveMeta(id, name) {
    this.state.activeSaveId = id || null;
    this.state.activeSaveName = name || null;
    this.emitState();
  }

  exportSnapshot() {
    if (this.state.status !== 'playing') return null;
    const clonedState = JSON.parse(JSON.stringify(this.state));
    // Saat disimpan, tandai pemain manusia belum terhubung agar mudah di-claim saat di-load lagi nanti
    clonedState.paused = true;
    if (clonedState.activeQuiz) {
      if (clonedState.activeQuiz.endsAt) clonedState.activeQuiz.remainingMs = Math.max(1000, clonedState.activeQuiz.endsAt - Date.now());
      clonedState.activeQuiz.endsAt = null;
    }
    clonedState.players = (clonedState.players || []).map(p => ({
      ...p,
      connected: Boolean(p.isBot)
    }));
    return {
      state: clonedState,
      runtimeDeck: JSON.parse(JSON.stringify(this.runtimeDeck)),
      bengkodDeck: JSON.parse(JSON.stringify(this.bengkodDeck)),
      quizPool: JSON.parse(JSON.stringify(this.quizPool)),
      activeQuizAnswer: this.activeQuizAnswer
    };
  }

  loadSnapshot(snapshot, saveMeta = {}) {
    if (!snapshot || !snapshot.state || !Array.isArray(snapshot.state.players)) {
      return { ok: false, error: 'Snapshot game tidak valid.' };
    }
    this.clearBotTimer();

    const restored = JSON.parse(JSON.stringify(snapshot.state));
    restored.status = 'playing';
    restored.paused = true; // Mulai dalam keadaan PAUSE agar pemain sempat reconnect HP
    restored.activeSaveId = saveMeta.id || null;
    restored.activeSaveName = saveMeta.name || 'Game Tersimpan';
    restored.players = restored.players.map(p => ({
      ...freshCardState(),
      cards: [],
      deployCount: 0,
      nextTier: null,
      cardOffers: [],
      rentMult: 1,
      oneDieNext: false,
      lastPayment: null,
      ...p,
      connected: Boolean(p.isBot)
    }));
    restored.turnFlags = { ...freshTurnFlags(), ...(restored.turnFlags || {}) };
    if (restored.settings && restored.settings.enableCards === undefined) restored.settings.enableCards = true;
    // Hapus animasi turnOrderReveal / lastMove lama agar tidak replay saat load
    if (restored.activeQuiz) restored.activeQuiz.endsAt = null;
    restored.turnOrderReveal = null;
    restored.lastMove = null;
    restored.lastCardEvent = null;

    this.state = restored;
    if (!Array.isArray(this.state.tierSchedule)) this.state.tierSchedule = [];
    if (this.state.settings.enableCards) {
      for (const p of this.state.players) p.nextTier = this.tierAt(p.deployCount);
    }
    this.setFate(getFate(restored.fate?.id));
    this.runtimeDeck = Array.isArray(snapshot.runtimeDeck) && snapshot.runtimeDeck.length > 0
      ? JSON.parse(JSON.stringify(snapshot.runtimeDeck))
      : shuffle(RUNTIME_CARDS);
    this.bengkodDeck = Array.isArray(snapshot.bengkodDeck) && snapshot.bengkodDeck.length > 0
      ? JSON.parse(JSON.stringify(snapshot.bengkodDeck))
      : shuffle(BENGKOD_CARDS);
    this.quizPool = Array.isArray(snapshot.quizPool) && snapshot.quizPool.length > 0
      ? JSON.parse(JSON.stringify(snapshot.quizPool))
      : shuffle(DEBUG_QUIZZES);
    this.activeQuizAnswer = snapshot.activeQuizAnswer !== undefined ? snapshot.activeQuizAnswer : null;

    this.addLog(`=== LOAD SAVE "${restored.activeSaveName}" (Turn #${restored.turnNumber}) — Game di-PAUSE, scan QR untuk reconnect lalu klik Lanjutkan ===`, 'system');
    this.emitState();
    return { ok: true };
  }

  // --- KARTU DEPLOY ---
  flagsFor(player) {
    const curr = this.getCurrentPlayer();
    return curr && curr.id === player.id ? this.state.turnFlags : freshTurnFlags();
  }

  getBuyPrice(player, tile) {
    const pct = this.flagsFor(player).buyDiscountPct || 0;
    return pct > 0 ? Math.ceil(tile.price * (1 - pct / 100)) : tile.price;
  }

  getBuildCost(player, tile) {
    const pct = this.flagsFor(player).buildDiscountPct || 0;
    return pct > 0 ? Math.ceil(tile.buildCost * (1 - pct / 100)) : tile.buildCost;
  }

  awardDeployPass(player) {
    const bonus = this.getGoBonus();
    this.changeTokens(player, bonus, 'Melewati DEPLOY / START (Sprint Bonus)');
    this.addLog(`${player.avatar} ${player.name} melewati DEPLOY! Dapat +${bonus} TKN.`, 'good');
    this.grantDeployCard(player);
  }

  tierAt(index) {
    const schedule = this.state.tierSchedule;
    while (schedule.length <= index) schedule.push(this.getRules().goldOnly ? 'gold' : pickTier());
    return schedule[index];
  }

  grantDeployCard(player) {
    if (!this.state.settings.enableCards || player.bankrupt) return;
    const tier = this.tierAt(player.deployCount);
    player.deployCount += 1;
    player.nextTier = this.tierAt(player.deployCount);

    const ids = [];
    while (ids.length < OFFER_SIZE) ids.push(pickOtherCardId(tier, ids));
    const offer = {
      uid: crypto.randomBytes(4).toString('hex'),
      tier,
      rerolls: REROLLS_PER_OFFER,
      options: ids.map(id => ({ id }))
    };
    player.cardOffers.push(offer);
    this.addLog(`${player.name} dapat pilihan Kartu Deploy ${TIER_INFO[tier].label.toUpperCase()}.`, 'good');
    if (player.isBot) this.botResolveOffer(player, offer);
  }

  botResolveOffer(bot, offer) {
    const id = offer.options[Math.floor(Math.random() * offer.options.length)].id;
    let replaceUid = null;
    if (bot.cards.length >= MAX_HAND) {
      const rank = { blue: 1, purple: 2, gold: 3 };
      const weakest = [...bot.cards].sort((a, b) => rank[a.tier] - rank[b.tier])[0];
      if (rank[weakest.tier] >= rank[offer.tier]) return this.removeOffer(bot, offer.uid);
      replaceUid = weakest.uid;
    }
    this.keepOfferedCard(bot, offer, id, replaceUid);
  }

  removeOffer(player, offerUid) {
    player.cardOffers = player.cardOffers.filter(o => o.uid !== offerUid);
  }

  keepOfferedCard(player, offer, id, replaceUid) {
    if (replaceUid) player.cards = player.cards.filter(c => c.uid !== replaceUid);
    player.cards.push({ uid: crypto.randomBytes(4).toString('hex'), id, tier: offer.tier });
    this.removeOffer(player, offer.uid);
  }

  // Pilihan kartu boleh diurus kapan saja selama game berjalan (bisa didapat di luar giliran).
  findOffer(playerId, offerUid) {
    if (!this.state.settings.enableCards) return { ok: false, error: 'Kartu Deploy dimatikan oleh Host.' };
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    if (this.state.paused) return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    const player = this.getPlayer(playerId);
    if (!player || player.bankrupt) return { ok: false, error: 'Kamu sudah keluar dari permainan.' };
    const offer = player.cardOffers.find(o => o.uid === offerUid);
    if (!offer) return { ok: false, error: 'Pilihan kartu sudah tidak ada.' };
    return { ok: true, player, offer };
  }

  rerollCardOffer(playerId, { uid, index } = {}) {
    const found = this.findOffer(playerId, uid);
    if (!found.ok) return found;
    const { offer } = found;
    const slot = offer.options[Number(index)];
    if (!slot) return { ok: false, error: 'Pilihan kartu tidak valid.' };
    if (!(offer.rerolls > 0)) return { ok: false, error: 'Jatah acak sudah habis.' };
    slot.id = pickOtherCardId(offer.tier, offer.options.map(o => o.id));
    offer.rerolls -= 1;
    this.emitState();
    return { ok: true };
  }

  chooseCardOffer(playerId, { uid, index, replaceUid } = {}) {
    const found = this.findOffer(playerId, uid);
    if (!found.ok) return found;
    const { player, offer } = found;
    const slot = offer.options[Number(index)];
    if (!slot) return { ok: false, error: 'Pilihan kartu tidak valid.' };
    let replaced = null;
    if (player.cards.length >= MAX_HAND) {
      replaced = player.cards.find(c => c.uid === replaceUid);
      if (!replaced) return { ok: false, error: 'Tangan penuh: pilih 1 kartu lama yang dibuang.' };
    }
    this.keepOfferedCard(player, offer, slot.id, replaced?.uid);
    this.emitState();
    return { ok: true, detail: `${getCardDef(slot.id).name} disimpan.` };
  }

  skipCardOffer(playerId, { uid } = {}) {
    const found = this.findOffer(playerId, uid);
    if (!found.ok) return found;
    this.removeOffer(found.player, uid);
    this.emitState();
    return { ok: true };
  }

  tryBackupRestore(player) {
    if (!this.state.settings.enableCards || player.bankrupt || player.tokens >= BACKUP_RESTORE_BALANCE) return false;
    const idx = player.cards.findIndex(c => c.id === 'backup_restore');
    if (idx === -1) return false;
    player.cards.splice(idx, 1);
    this.changeTokens(player, BACKUP_RESTORE_BALANCE - player.tokens, 'Kartu Backup Restore');
    this.addLog(`BACKUP RESTORE! ${player.name} nyaris bangkrut tapi saldo dipulihkan jadi ${BACKUP_RESTORE_BALANCE} TKN.`, 'good');
    this.setEvent(
      'deploy_card',
      'KARTU EMAS: BACKUP RESTORE',
      `${player.avatar} ${player.name} selamat dari bangkrut`,
      `Saldo dipulihkan jadi ${BACKUP_RESTORE_BALANCE} TKN.`,
      TIER_INFO.gold.color,
      { playerId: player.id, tier: 'gold', cardId: 'backup_restore' }
    );
    return true;
  }

  // Gerakkan lawan (bukan pemain aktif) tanpa merusak fase giliran pemain aktif.
  applyRemoteMove(target, steps) {
    const saved = {
      phase: this.state.phase,
      canRollAgain: this.state.canRollAgain,
      doublesCount: this.state.doublesCount,
      boughtTileThisTurn: this.state.boughtTileThisTurn
    };
    this._currentMoveSegments = [];
    this.movePlayerSteps(target, steps, true, true);
    this.finalizeMove(target.id);
    if (this.state.status === 'playing') {
      Object.assign(this.state, saved);
      this.checkPlayerSolidity(target);
    }
  }

  endBuyPhase() {
    this.state.phase = this.state.turnFlags.resumeRoll ? 'waiting_roll' : 'can_end_turn';
    this.state.turnFlags.resumeRoll = false;
  }

  teleport(player, tileId) {
    this.recordMoveSegment(player.position, tileId, 'teleport', true);
    player.position = tileId;
    player.pendingLanding = false;
  }

  // Gerakan pemain aktif lewat kartu. Jika dipakai sebelum roll, jatah roll tidak hilang.
  moveSelf(player, move) {
    const beforeRoll = this.state.phase === 'waiting_roll';
    this._currentMoveSegments = [];
    move();
    this.finalizeMove(player.id);
    if (!beforeRoll || player.inJail || this.state.status !== 'playing') return;
    if (this.state.phase === 'buy_decision') this.state.turnFlags.resumeRoll = true;
    else this.state.phase = 'waiting_roll';
  }

  jailOpponent(target, reason) {
    const { phase, canRollAgain, doublesCount } = this.state;
    this._currentMoveSegments = [];
    this.sendToJail(target, reason, true);
    this.finalizeMove(target.id);
    Object.assign(this.state, { phase, canRollAgain, doublesCount });
  }

  startTurnEffects(player) {
    for (const p of this.state.players) {
      if (p.vendorLockBy === player.id) p.vendorLockBy = null;
    }
    for (const prop of Object.values(this.state.properties)) {
      if (prop.ownerId === player.id) prop.overclocked = false;
    }

    // Tagihan Flash Loan
    for (const loan of player.loans || []) loan.turnsLeft -= 1;
    const due = (player.loans || []).filter(l => l.turnsLeft <= 0);
    if (due.length) {
      player.loans = player.loans.filter(l => l.turnsLeft > 0);
      for (const loan of due) this.changeTokens(player, -loan.amount, 'Bayar Flash Loan');
      this.addLog(`${player.name} membayar tagihan Flash Loan ${due.reduce((s, l) => s + l.amount, 0)} TKN.`, 'warn');
    }

    // Jebakan Swap Port: efek petak berlaku sebelum roll
    if (player.pendingLanding && !player.inJail) {
      player.pendingLanding = false;
      this.addLog(`${player.name} terkena jebakan Swap Port di ${this.tiles[player.position].name}.`, 'warn');
      this._currentMoveSegments = [];
      this.resolveLanding(player);
      this.finalizeMove(player.id);
      if (!player.inJail) {
        this.state.phase = 'waiting_roll';
        this.state.canRollAgain = false;
      }
    }

    this.checkPlayerSolidity(player);
  }

  useDeployCard(playerId, payload = {}) {
    if (!this.state.settings.enableCards) return { ok: false, error: 'Kartu Deploy dimatikan oleh Host.' };
    const check = this.assertCurrentTurn(playerId);
    if (!check.ok) return check;
    const player = check.player;
    if (player.bankrupt) return { ok: false, error: 'Kamu sudah keluar dari permainan.' };

    const card = player.cards.find(c => c.uid === payload.uid);
    if (!card) return { ok: false, error: 'Kartu tidak ada di tanganmu.' };
    const def = getCardDef(card.id);
    if (!def) return { ok: false, error: 'Kartu tidak dikenal.' };
    if (def.auto) return { ok: false, error: `${def.name} aktif otomatis saat kamu akan bangkrut.` };
    if (this.state.turnFlags.cardUsed) return { ok: false, error: 'Kamu sudah memakai 1 kartu di giliran ini.' };
    if (!def.phases.includes(this.state.phase)) {
      return { ok: false, error: `${def.name} hanya bisa dipakai: ${def.when.toLowerCase()}.` };
    }
    if (def.noJail && player.inJail) return { ok: false, error: `${def.name} tidak bisa dipakai saat di Debug Room.` };
    if (def.onlyJail && !player.inJail) return { ok: false, error: `${def.name} hanya untuk pemain di Debug Room.` };

    const res = applyCard(this, player, def, payload);
    if (!res.ok) return res;

    player.cards = player.cards.filter(c => c.uid !== card.uid);
    this.state.turnFlags.cardUsed = true;
    const tier = TIER_INFO[def.tier];
    this.addLog(`KARTU ${tier.label.toUpperCase()} [${player.name}]: ${def.name} — ${res.detail}`, 'card');
    if (this.state.status === 'playing') {
      this.setEvent(
        'deploy_card',
        `KARTU ${tier.label.toUpperCase()}: ${def.name.toUpperCase()}`,
        `${player.avatar} ${player.name}`,
        res.detail,
        tier.color,
        { playerId: player.id, tier: def.tier, cardId: def.id }
      );
      this.checkPlayerSolidity(player);
    }
    this.emitState();
    this.maybeRunBot();
    return { ok: true, detail: res.detail };
  }

  // --- AKSI GILIRAN ---
  assertCurrentTurn(playerId, allowedPhases) {
    if (this.state.status !== 'playing') {
      return { ok: false, error: 'Game belum berjalan.' };
    }
    if (this.state.paused) {
      return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    }
    const curr = this.getCurrentPlayer();
    if (!curr || curr.id !== playerId) {
      return { ok: false, error: 'Bukan giliran kamu!' };
    }
    if (allowedPhases && !allowedPhases.includes(this.state.phase)) {
      return { ok: false, error: 'Aksi tidak tersedia pada tahap ini.' };
    }
    return { ok: true, player: curr };
  }

  rollDiceForPlayer(player) {
    // 80% hoki jika bintang diaktifkan oleh admin saat di lobby
    if (player.lucky && Math.random() < 0.8) {
      if (player.inJail) {
        const v = Math.floor(Math.random() * 5) + 2; // 2..6 kembar
        return { d1: v, d2: v };
      }

      const avoidDouble = this.state.doublesCount >= 2;
      const scored = [];
      for (let total = 2; total <= 12; total++) {
        const targetPos = (player.position + total) % 40;
        const tile = this.tiles[targetPos];
        let score = player.position + total >= 40 ? 15 : 0;

        if (tile.type === 'go') {
          score += 24;
        } else if (tile.type === 'free_parking') {
          score += this.state.settings.freeParkingPot && this.state.coffeePot > 0 ? 36 : 6;
        } else if (tile.type === 'go_to_jail') {
          score -= 100;
        } else if (tile.type === 'tax') {
          score -= 45;
        } else if (tile.type === 'chance' || tile.type === 'community') {
          score += 18;
        } else if (tile.type === 'jail') {
          score += 4;
        } else {
          const prop = this.state.properties[targetPos];
          if (!prop || !prop.ownerId) {
            score += player.tokens >= tile.price ? 24 : 2;
          } else if (prop.ownerId === player.id) {
            const canUp = tile.type === 'property' && !prop.mortgaged && prop.level < 5 && player.tokens >= tile.buildCost;
            score += canUp ? 32 : 8;
          } else if (prop.mortgaged) {
            score += 5;
          } else {
            const rent = this.calculateRent(targetPos, total);
            score -= 22 + Math.min(80, Math.floor(rent / 4));
          }
        }
        scored.push({ total, score });
      }

      scored.sort((a, b) => b.score - a.score);
      const bestScore = scored[0].score;
      let pool = scored.filter(item => item.score >= bestScore - 10);
      if (pool.length < 2) pool = scored.slice(0, 3);
      const pick = pool[Math.floor(Math.random() * pool.length)].total;

      const pairs = [];
      for (let d1 = 1; d1 <= 6; d1++) {
        const d2 = pick - d1;
        if (d2 >= 1 && d2 <= 6 && (!avoidDouble || d1 !== d2)) {
          pairs.push({ d1, d2 });
        }
      }
      if (pairs.length > 0) {
        return pairs[Math.floor(Math.random() * pairs.length)];
      }
    }

    return {
      d1: Math.floor(Math.random() * 6) + 1,
      d2: Math.floor(Math.random() * 6) + 1
    };
  }

  rollDice(playerId) {
    const check = this.assertCurrentTurn(playerId, ['waiting_roll', 'in_jail_choice']);
    if (!check.ok) return check;
    const player = check.player;

    let { d1, d2 } = this.rollDiceForPlayer(player);
    let mod = 0;
    let single = false;
    if (!player.inJail) {
      const f = this.state.turnFlags;
      if (f.forceDie) d1 = f.forceDie;
      single = Boolean(f.oneDie || player.oneDieNext);
      mod = f.diceMod || 0;
      f.forceDie = null;
      f.oneDie = false;
      f.diceMod = 0;
      player.oneDieNext = false;
      mod += player.diceDebuff || 0;
      player.diceDebuff = 0;
      if (single) d2 = null;
    }
    const isDouble = !single && d1 === d2;
    const total = Math.max(1, d1 + (single ? 0 : d2) + mod);
    const diceText = single
      ? `[${d1}${mod ? (mod > 0 ? ` +${mod}` : ` ${mod}`) : ''} = ${total}]`
      : `[${d1} + ${d2}${mod ? (mod > 0 ? ` +${mod}` : ` ${mod}`) : ''} = ${total}]`;

    this.state.lastDice = { d1, d2, total, isDouble, mod, single, rolledAt: Date.now() };
    this.state.boughtTileThisTurn = null;
    this.state.upgradedTileThisTurn = null;
    this.state.upgradeCountThisTurn = 0;
    this._currentMoveSegments = [];

    // Jika sedang di Debug Room (Jail)
    if (player.inJail) {
      if (isDouble) {
        player.inJail = false;
        player.jailTurns = 0;
        player.jailQuizAttempts = 0;
        this.state.canRollAgain = false;
        this.addLog(`${player.name} melempar kembar [${d1}+${d2}] dan BEBAS dari Debug Room!`, 'good');
        this.movePlayerSteps(player, total, true);
      } else {
        player.jailTurns += 1;
        if (player.jailTurns >= 3) {
          player.inJail = false;
          player.jailTurns = 0;
          player.jailQuizAttempts = 0;
          const fine = this.getRules().jailFine;
          this.changeTokens(player, -fine, 'Hotfix paksa Debug Room (3 giliran)');
          if (this.state.settings.freeParkingPot) this.state.coffeePot += fine;
          this.addLog(`${player.name} gagal kembar 3x [${d1}+${d2}], bayar Hotfix ${fine} TKN lalu maju ${total}.`, 'warn');
          this.movePlayerSteps(player, total, true);
        } else {
          this.state.phase = 'can_end_turn';
          this.state.canRollAgain = false;
          this.addLog(`${player.name} lempar [${d1}+${d2}] — masih terjebak di Debug Room (roll ${player.jailTurns}/3).`, 'warn');
          this.setEvent(
            'jail_stay',
            'MASIH STUCK DI BUG!',
            `${player.name} lempar ${d1} + ${d2}`,
            `Gagal dapat dadu kembar (percobaan roll ${player.jailTurns}/3).`,
            '#F59E0B',
            { playerId: player.id, tileId: 10 }
          );
        }
      }
      this.finalizeMove(player.id);
      this.checkPlayerSolidity(player);
      this.emitState();
      this.maybeRunBot();
      return { ok: true, dice: this.state.lastDice };
    }

    // Normal roll
    if (isDouble) {
      this.state.doublesCount += 1;
      if (this.state.doublesCount >= 3) {
        this.sendToJail(player, 'Dadu kembar 3x berturut-turut (Infinite Loop!)');
        this.finalizeMove(player.id);
        this.emitState();
        this.maybeRunBot();
        return { ok: true, dice: this.state.lastDice };
      }
      this.state.canRollAgain = true;
    } else {
      this.state.canRollAgain = false;
    }

    this.addLog(
      `${player.avatar} ${player.name} melempar dadu ${diceText}${single ? ' (1 dadu)' : ''}${isDouble ? ' (KEMBAR!)' : ''}.`,
      'roll'
    );
    this.movePlayerSteps(player, total, true);
    this.finalizeMove(player.id);
    this.checkPlayerSolidity(player);
    this.emitState();
    this.maybeRunBot();
    return { ok: true, dice: this.state.lastDice };
  }

  payJailFine(playerId) {
    const check = this.assertCurrentTurn(playerId, ['in_jail_choice']);
    if (!check.ok) return check;
    const player = check.player;
    const fine = this.getRules().jailFine;
    if (player.tokens < fine) {
      return { ok: false, error: `Token tidak cukup (butuh ${fine} TKN).` };
    }
    this.changeTokens(player, -fine, 'Bayar Hotfix keluar Debug Room');
    if (this.state.settings.freeParkingPot) this.state.coffeePot += fine;
    player.inJail = false;
    player.jailTurns = 0;
    player.jailQuizAttempts = 0;
    this.state.phase = 'waiting_roll';
    this.addLog(`${player.name} bayar Hotfix ${fine} TKN dan bebas dari Debug Room! Silakan roll dadu.`, 'good');
    this.setEvent(
      'jail_free',
      'HOTFIX BERHASIL!',
      `${player.name} bebas dari Debug Room`,
      `Membayar ${fine} TKN. Sekarang bebas melempar dadu!`,
      '#22C55E',
      { playerId: player.id }
    );
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  useJailFreeCard(playerId) {
    const check = this.assertCurrentTurn(playerId, ['in_jail_choice']);
    if (!check.ok) return check;
    const player = check.player;
    if (player.jailFreeCards <= 0) {
      return { ok: false, error: 'Kamu tidak punya Kartu Bebas Debug.' };
    }
    player.jailFreeCards -= 1;
    player.inJail = false;
    player.jailTurns = 0;
    player.jailQuizAttempts = 0;
    this.state.phase = 'waiting_roll';
    this.addLog(`${player.name} menggunakan Kartu Bebas Debug dan langsung bebas!`, 'good');
    this.setEvent(
      'shield_block',
      'SHIELD BEBAS DEBUG AKTIF!',
      `${player.name} bebas tanpa biaya!`,
      'Bug teratasi otomatis. Silakan roll dadu!',
      '#2563EB',
      { playerId: player.id }
    );
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  startDebugQuiz(playerId) {
    const check = this.assertCurrentTurn(playerId, ['in_jail_choice']);
    if (!check.ok) return check;
    if (!this.state.settings.enableQuiz) {
      return { ok: false, error: 'Fitur Debug Quiz dimatikan oleh Host.' };
    }
    const player = check.player;
    if ((player.jailQuizAttempts || 0) >= MAX_QUIZ_ATTEMPTS) {
      return {
        ok: false,
        error: `Kesempatan Debug Quiz sudah habis (${MAX_QUIZ_ATTEMPTS}/${MAX_QUIZ_ATTEMPTS}). Wajib Roll Dadu atau bayar ${this.getRules().jailFine} TKN!`
      };
    }
    if (this.quizPool.length === 0) {
      this.quizPool = shuffle(DEBUG_QUIZZES);
    }
    const quiz = this.quizPool.pop();
    this.activeQuizAnswer = quiz.answer;
    this.state.activeQuiz = {
      playerId: player.id,
      quizId: quiz.id,
      question: quiz.question,
      options: quiz.options,
      attemptNumber: (player.jailQuizAttempts || 0) + 1,
      maxAttempts: MAX_QUIZ_ATTEMPTS,
      timeLimitMs: this.getRules().quizTimeMs,
      endsAt: null,
      remainingMs: this.getRules().quizTimeMs
    };
    this.armQuizTimer(this.state.activeQuiz.timeLimitMs);
    this.state.phase = 'quiz_active';
    this.addLog(`${player.name} memulai Debug Quiz (${this.state.activeQuiz.attemptNumber}/${MAX_QUIZ_ATTEMPTS}) di Debug Room.`, 'info');
    this.setEvent(
      'quiz_start',
      'DEBUG QUIZ AKTIF!',
      `${player.name} menjawab soal (percobaan ${this.state.activeQuiz.attemptNumber}/${MAX_QUIZ_ATTEMPTS})`,
      quiz.question,
      '#2563EB',
      { playerId: player.id }
    );
    this.emitState();
    return { ok: true };
  }

  applyQuizFailure(player, timedOut) {
    player.jailQuizAttempts = (player.jailQuizAttempts || 0) + 1;
    const remaining = Math.max(0, MAX_QUIZ_ATTEMPTS - player.jailQuizAttempts);
    this.state.phase = 'can_end_turn';
    this.state.canRollAgain = false;
    this.addLog(
      timedOut
        ? `${player.name} kehabisan waktu Debug Quiz (${player.jailQuizAttempts}/${MAX_QUIZ_ATTEMPTS})! Dianggap salah.`
        : `${player.name} salah menjawab Debug Quiz (${player.jailQuizAttempts}/${MAX_QUIZ_ATTEMPTS})! Tetap di Debug Room.`,
      'bad'
    );
    this.setEvent(
      'quiz_fail',
      timedOut ? 'WAKTU HABIS!' : 'SYNTAX ERROR!',
      timedOut ? `${player.name} tidak menjawab dalam ${this.getRules().quizTimeMs / 1000} detik` : `${player.name} menjawab kurang tepat`,
      remaining > 0
        ? `Tetap di Debug Room giliran ini. Sisa kesempatan Debug Quiz: ${remaining}x.`
        : `Kesempatan Debug Quiz habis (3/3)! Giliran berikutnya wajib Roll Dadu atau bayar ${this.getRules().jailFine} TKN.`,
      '#DC2626',
      { playerId: player.id }
    );
  }

  expireDebugQuiz(playerId) {
    this.quizTimer = null;
    if (this.state.status !== 'playing' || this.state.paused) return;
    const quiz = this.state.activeQuiz;
    if (!quiz || quiz.playerId !== playerId || this.state.phase !== 'quiz_active') return;
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) return;
    this.state.activeQuiz = null;
    this.activeQuizAnswer = null;
    this.applyQuizFailure(player, true);
    this.emitState();
    this.maybeRunBot();
  }

  answerDebugQuiz(playerId, optionIndex) {
    const check = this.assertCurrentTurn(playerId, ['quiz_active']);
    if (!check.ok) return check;
    const player = check.player;
    const quiz = this.state.activeQuiz;
    if (!quiz) return { ok: false, error: 'Tidak ada kuis aktif.' };

    const correct = Number(optionIndex) === this.activeQuizAnswer;
    this.clearQuizTimer();
    this.state.activeQuiz = null;
    this.activeQuizAnswer = null;

    if (correct) {
      player.inJail = false;
      player.jailTurns = 0;
      player.jailQuizAttempts = 0;
      this.state.phase = 'waiting_roll';
      this.addLog(`${player.name} menjawab Debug Quiz dengan BENAR! Bebas & silakan roll dadu.`, 'good');
      this.setEvent(
        'quiz_pass',
        'DEBUG SUKSES!',
        `${player.name} menjawab benar!`,
        'Langsung bebas dari Debug Room — silakan roll dadu!',
        '#16A34A',
        { playerId: player.id }
      );
    } else {
      this.applyQuizFailure(player, false);
    }

    this.emitState();
    // Jawaban benar sengaja TIDAK dikirim ke client agar soal tetap rahasia
    return {
      ok: true,
      correct,
      quizAttempts: player.jailQuizAttempts || 0,
      maxQuizAttempts: MAX_QUIZ_ATTEMPTS
    };
  }

  recordMoveSegment(from, to, mode = 'forward', afterCard = false) {
    if (!this._currentMoveSegments) this._currentMoveSegments = [];
    this._currentMoveSegments.push({ from, to, mode, afterCard });
  }

  finalizeMove(playerId) {
    if (this._currentMoveSegments && this._currentMoveSegments.length > 0) {
      this.state.lastMove = {
        id: crypto.randomBytes(4).toString('hex'),
        playerId,
        segments: this._currentMoveSegments,
        timestamp: Date.now()
      };
    }
    this._currentMoveSegments = null;
  }

  sendToJail(player, reason, afterCard = false) {
    // Jika punya Kartu Bebas Debug (Shield), otomatis aktif menangkis masuk Debug Room!
    if (player.jailFreeCards > 0) {
      player.jailFreeCards -= 1;
      this.state.doublesCount = 0;
      this.state.canRollAgain = false;
      this.state.phase = 'can_end_turn';
      this.addLog(`SHIELD AKTIF! ${player.name} menggunakan Kartu Bebas Debug dan terhindar dari Debug Room! (${reason})`, 'good');
      this.setEvent(
        'shield_block',
        'SHIELD BEBAS DEBUG AKTIF!',
        `${player.name} terhindar dari Debug Room`,
        `Kartu Bebas Debug otomatis menangkis bug (${reason}).`,
        '#2563EB',
        { playerId: player.id, tileId: player.position }
      );
      return;
    }

    const oldPos = player.position;
    player.position = 10;
    this.recordMoveSegment(oldPos, 10, 'teleport', afterCard);
    player.inJail = true;
    player.jailTurns = 0;
    player.jailQuizAttempts = 0;
    this.state.canRollAgain = false;
    this.state.doublesCount = 0;
    this.state.phase = 'can_end_turn';
    this.addLog(`${player.name} masuk DEBUG ROOM! (${reason})`, 'bad');
    this.setEvent(
      'jail',
      'MASUK DEBUG ROOM!',
      `${player.name}`,
      reason,
      '#EF4444',
      { playerId: player.id, tileId: 10 }
    );
  }

  movePlayerSteps(player, steps, triggerLanding = true, afterCard = false) {
    player.pendingLanding = false;
    const oldPos = player.position;
    let newPos = (oldPos + steps) % 40;
    if (newPos < 0) newPos += 40;

    this.recordMoveSegment(oldPos, newPos, steps < 0 ? 'backward' : 'forward', afterCard);

    if (steps > 0 && oldPos + steps >= 40) {
      this.awardDeployPass(player);
    }

    player.position = newPos;
    if (triggerLanding) {
      this.resolveLanding(player);
    }
  }

  movePlayerTo(player, targetTileId, collectGo = true, afterCard = false) {
    player.pendingLanding = false;
    const oldPos = player.position;
    this.recordMoveSegment(oldPos, targetTileId, 'forward', afterCard);
    if (collectGo && targetTileId <= oldPos && targetTileId !== oldPos) {
      this.awardDeployPass(player);
    }
    player.position = targetTileId;
    this.resolveLanding(player);
  }

  resolveLanding(player) {
    const tile = this.tiles[player.position];
    const diceTotal = this.state.lastDice ? this.state.lastDice.total : 7;

    if (tile.type === 'go') {
      this.state.phase = 'can_end_turn';
      this.setEvent(
        'go',
        'DEPLOY / START',
        `${player.avatar} ${player.name} mendarat di DEPLOY`,
        `Bonus +${this.getGoBonus()} TKN telah masuk ke dompet!`,
        '#22C55E',
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    if (tile.type === 'jail') {
      this.state.phase = 'can_end_turn';
      this.setEvent(
        'visiting',
        'CODE REVIEW',
        `${player.avatar} ${player.name} cuma mampir di Debug Room`,
        'Aman! Hanya melihat teman yang sedang stuck di bug.',
        '#94A3B8',
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    if (tile.type === 'free_parking') {
      this.state.phase = 'can_end_turn';
      if (this.state.settings.freeParkingPot && this.state.coffeePot > 0) {
        const pot = this.state.coffeePot;
        this.state.coffeePot = 0;
        this.changeTokens(player, pot, 'Jackpot Coffee Break Pot');
        this.addLog(`${player.avatar} ${player.name} klaim Coffee Pot sebesar +${pot} TKN!`, 'good');
        this.setEvent(
          'coffee_pot',
          'JACKPOT COFFEE BREAK!',
          `${player.avatar} ${player.name} dapat +${pot} TKN!`,
          'Semua pajak & denda di tengah papan menjadi milikmu!',
          '#FBBF24',
          { playerId: player.id, tileId: tile.id }
        );
      } else {
        this.setEvent(
          'coffee_pot',
          'COFFEE BREAK',
          `${player.avatar} ${player.name} istirahat santai`,
          'Petak aman — nikmati kopimu dulu.',
          '#FBBF24',
          { playerId: player.id, tileId: tile.id }
        );
      }
      return;
    }

    if (tile.type === 'go_to_jail') {
      this.sendToJail(player, 'Mendarat di PROD DOWN 500 — Server Crash!');
      return;
    }

    if (tile.type === 'tax') {
      let amt = tile.amount;
      if (this.flagsFor(player).taxHalf) amt = Math.floor(amt / 2);
      this.changeTokens(player, -amt, `Pajak: ${tile.name}`);
      player.lastPayment = { amount: amt, kind: 'tax' };
      if (this.state.settings.freeParkingPot) {
        this.state.coffeePot += amt;
      }
      this.state.phase = 'can_end_turn';
      this.addLog(`${player.avatar} ${player.name} kena ${tile.name}: -${amt} TKN.`, 'bad');
      this.setEvent(
        'tax',
        `${tile.name.toUpperCase()}`,
        `${player.avatar} ${player.name} membayar -${amt} TKN`,
        this.state.settings.freeParkingPot ? 'Token masuk ke Coffee Break Pot!' : tile.description,
        '#EF4444',
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    if (tile.type === 'chance' || tile.type === 'community') {
      this.drawCard(player, tile.type);
      return;
    }

    // Property, Server, or Utility
    const prop = this.state.properties[tile.id];
    if (!prop.ownerId) {
      const offerPrice = this.getBuyPrice(player, tile);
      if (player.tokens >= offerPrice && !player.deadline) {
        this.state.phase = 'buy_decision';
        this.setEvent(
          'offer',
          `${tile.name}`,
          `Tersedia untuk ${player.avatar} ${player.name}`,
          `Harga: ${offerPrice} TKN — Cek HP untuk Beli atau Lewati!`,
          COLOR_GROUPS[tile.group]?.color || '#38BDF8',
          { playerId: player.id, tileId: tile.id }
        );
      } else {
        this.state.phase = 'can_end_turn';
        this.addLog(`${player.avatar} ${player.name} mendarat di ${tile.name}, tapi Token belum cukup (${tile.price} TKN).`, 'info');
        this.setEvent(
          'info',
          `${tile.name}`,
          player.deadline ? `${player.name} kena Deadline` : `Token ${player.name} tidak cukup`,
          player.deadline ? 'Tidak bisa membeli di giliran ini.' : `Butuh ${tile.price} TKN untuk mengakuisisi aset ini.`,
          '#64748B',
          { playerId: player.id, tileId: tile.id }
        );
      }
      return;
    }

    if (prop.ownerId === player.id) {
      this.state.phase = 'can_end_turn';
      const canBuild = tile.type === 'property' && !prop.mortgaged && prop.level < 5;
      this.setEvent(
        'own',
        `${tile.name}`,
        `Aset milik ${player.name} sendiri`,
        canBuild
          ? `Bisa langsung bangun ${prop.level === 4 ? 'Data Center' : 'Container'} dari HP (${tile.buildCost} TKN).`
          : 'Aset milikmu sendiri — aman dari sewa.',
        player.color,
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    const owner = this.getPlayer(prop.ownerId);
    if (prop.mortgaged || !owner || owner.bankrupt) {
      this.state.phase = 'can_end_turn';
      this.setEvent(
        'info',
        `${tile.name}`,
        'Properti sedang digadaikan',
        'Bebas biaya akses untuk giliran ini.',
        '#64748B',
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    if ((prop.frozenUntilTurn || 0) > this.state.turnNumber) {
      this.state.phase = 'can_end_turn';
      this.addLog(`${tile.name} sedang Server Down — ${player.name} bebas sewa.`, 'info');
      this.setEvent(
        'info',
        `${tile.name}`,
        'SERVER DOWN',
        'Properti ini tidak menarik sewa untuk sementara.',
        '#6D28D9',
        { playerId: player.id, tileId: tile.id }
      );
      return;
    }

    let rent = this.calculateRent(tile.id, diceTotal);
    const flags = this.flagsFor(player);
    let rentNote = '';
    if (player.vendorLockBy) rent = Math.round(rent * 1.5);
    if (owner.doubleRent && rent > 0 && !flags.rentFree) {
      rent *= 2;
      owner.doubleRent = false;
    }
    if (flags.rentFree) {
      rent = 0;
      rentNote = ' (Firewall)';
    } else if (flags.rentDiscountPct > 0) {
      const cut = Math.min(Math.floor(rent * flags.rentDiscountPct / 100), flags.rentDiscountCap ?? Infinity);
      rent -= cut;
      rentNote = ` (diskon -${cut})`;
    }
    if (rent > 0) {
      this.changeTokens(player, -rent, `Sewa akses ${tile.name} ke ${owner.name}`);
      this.changeTokens(owner, rent, `Pendapatan sewa ${tile.name} dari ${player.name}`);
      player.lastPayment = { amount: rent, kind: 'rent' };
    }
    this.state.phase = 'can_end_turn';
    this.addLog(`${player.avatar} ${player.name} bayar sewa ${rent} TKN${rentNote} ke ${owner.avatar} ${owner.name} (${tile.name}).`, 'rent');
    this.setEvent(
      'rent',
      'BAYAR ACCESS FEE!',
      `${player.avatar} ${player.name} → ${owner.avatar} ${owner.name}`,
      `${tile.name}: -${rent} TKN${rentNote}`,
      '#F97316',
      { playerId: player.id, ownerId: owner.id, tileId: tile.id, amount: rent }
    );
  }

  getCardEffectBadge(card) {
    if (card.action === 'gain') return `+${card.amount} TKN`;
    if (card.action === 'pay_pot') return `-${card.amount} TKN`;
    if (card.action === 'jail') return 'MASUK DEBUG ROOM';
    if (card.action === 'jail_free') return 'KARTU BEBAS BUG';
    if (card.action === 'move_to') return `PINDAH KE ${this.tiles[card.target]?.shortName || 'PETAK'}`;
    if (card.action === 'move_rel') return `${card.steps > 0 ? `MAJU ${card.steps}` : `MUNDUR ${Math.abs(card.steps)}`} LANGKAH`;
    if (card.action === 'pay_each') return `-${card.amount} TKN / PEMAIN`;
    if (card.action === 'collect_each') return `+${card.amount} TKN / PEMAIN`;
    if (card.action === 'repairs') return `PERAWATAN SERVER`;
    return 'EVENT AKTIF';
  }

  drawCard(player, deckType) {
    const isRuntime = deckType === 'chance';
    if (isRuntime && this.runtimeDeck.length === 0) this.runtimeDeck = shuffle(RUNTIME_CARDS);
    if (!isRuntime && this.bengkodDeck.length === 0) this.bengkodDeck = shuffle(BENGKOD_CARDS);

    const deck = isRuntime ? this.runtimeDeck : this.bengkodDeck;
    let card = null;
    if (player.lucky && Math.random() < 0.8) {
      const goodActions = new Set(['gain', 'jail_free', 'collect_each', 'move_to']);
      const goodIdx = deck.findIndex(c => goodActions.has(c.action));
      if (goodIdx !== -1) {
        card = deck.splice(goodIdx, 1)[0];
      }
    }
    if (!card) {
      card = deck.pop();
    }
    card = { ...card, text: card.text.replace('+200 Token', `+${this.getGoBonus()} Token`) };
    const deckLabel = isRuntime ? 'RUNTIME EVENT' : 'BENGKOD EVENT';
    const deckSubtitle = isRuntime ? 'KARTU KESEMPATAN' : 'KARTU DANA UMUM';
    const accent = isRuntime ? '#F59E0B' : '#38BDF8';

    // Simpan ke lastCardEvent agar tidak tertimpa saat kartu memindahkan pemain
    this.state.lastCardEvent = {
      id: crypto.randomBytes(5).toString('hex'),
      deckType,
      deckLabel,
      deckSubtitle,
      accent,
      playerId: player.id,
      playerName: player.name,
      playerAvatar: player.avatar,
      playerColor: player.color,
      tileId: player.position,
      card,
      effectBadge: this.getCardEffectBadge(card),
      timestamp: Date.now()
    };

    this.addLog(`${deckLabel} [${player.name}]: ${card.title} — ${card.text}`, 'card');
    this.setEvent(
      'card',
      `${deckLabel}: ${card.title}`,
      `${player.avatar} ${player.name}`,
      card.text,
      accent,
      { playerId: player.id, card }
    );

    if (card.action === 'gain') {
      this.changeTokens(player, card.amount, `${card.title}`);
      this.state.phase = 'can_end_turn';
    } else if (card.action === 'pay_pot') {
      this.changeTokens(player, -card.amount, `${card.title}`);
      if (this.state.settings.freeParkingPot) this.state.coffeePot += card.amount;
      this.state.phase = 'can_end_turn';
    } else if (card.action === 'jail') {
      this.sendToJail(player, `${card.title}: ${card.text}`, true);
    } else if (card.action === 'jail_free') {
      player.jailFreeCards += 1;
      this.state.phase = 'can_end_turn';
    } else if (card.action === 'move_to') {
      this.movePlayerTo(player, card.target, card.collectGo, true);
    } else if (card.action === 'move_rel') {
      this.movePlayerSteps(player, card.steps, true, true);
    } else if (card.action === 'pay_each') {
      const others = this.getActivePlayers().filter(p => p.id !== player.id);
      const total = others.length * card.amount;
      this.changeTokens(player, -total, `${card.title} (ke ${others.length} pemain)`);
      for (const other of others) {
        this.changeTokens(other, card.amount, `Traktiran dari ${player.name}`);
      }
      this.state.phase = 'can_end_turn';
    } else if (card.action === 'collect_each') {
      const others = this.getActivePlayers().filter(p => p.id !== player.id);
      let gained = 0;
      for (const other of others) {
        const pay = Math.min(Math.max(0, other.tokens), card.amount);
        if (pay > 0) {
          this.changeTokens(other, -pay, `${card.title} (untuk ${player.name})`);
          gained += pay;
        }
      }
      if (gained > 0) {
        this.changeTokens(player, gained, `${card.title}`);
      }
      this.state.phase = 'can_end_turn';
    } else if (card.action === 'repairs') {
      let containers = 0;
      let dataCenters = 0;
      for (const tile of this.tiles) {
        const prop = this.state.properties[tile.id];
        if (prop && prop.ownerId === player.id) {
          if (prop.level === 5) dataCenters += 1;
          else if (prop.level > 0) containers += prop.level;
        }
      }
      const totalCost = containers * card.perContainer + dataCenters * card.perDataCenter;
      if (totalCost > 0) {
        this.changeTokens(player, -totalCost, `${card.title} (${containers} Container, ${dataCenters} DC)`);
        if (this.state.settings.freeParkingPot) this.state.coffeePot += totalCost;
      }
      this.state.phase = 'can_end_turn';
    }
  }

  buyProperty(playerId) {
    const check = this.assertCurrentTurn(playerId, ['buy_decision']);
    if (!check.ok) return check;
    const player = check.player;
    const tile = this.tiles[player.position];
    const prop = this.state.properties[tile.id];

    if (!prop || prop.ownerId) {
      return { ok: false, error: 'Properti ini tidak bisa dibeli.' };
    }
    const price = this.getBuyPrice(player, tile);
    if (player.tokens < price) {
      return { ok: false, error: 'Token tidak cukup.' };
    }

    this.changeTokens(player, -price, `Beli aset ${tile.name}`);
    prop.ownerId = player.id;
    prop.level = 0;
    prop.mortgaged = false;
    this.state.boughtTileThisTurn = tile.id;
    this.endBuyPhase();

    this.addLog(`${player.avatar} ${player.name} membeli ${tile.name} seharga ${price} TKN!`, 'buy');
    this.setEvent(
      'buy',
      'AKUISISI BERHASIL!',
      `${player.avatar} ${player.name} memiliki ${tile.name}`,
      `Investasi -${price} TKN`,
      COLOR_GROUPS[tile.group]?.color || '#22C55E',
      { playerId: player.id, tileId: tile.id }
    );
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  skipProperty(playerId) {
    const check = this.assertCurrentTurn(playerId, ['buy_decision']);
    if (!check.ok) return check;
    const player = check.player;
    const tile = this.tiles[player.position];
    this.endBuyPhase();
    this.addLog(`${player.avatar} ${player.name} melewati pembelian ${tile.name}.`, 'info');
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  // --- MANAJEMEN ASET (UPGRADE / SELL / MORTGAGE) ---
  canUpgradeProperty(playerId, tileId, { remote = false } = {}) {
    const player = this.getPlayer(playerId);
    const curr = this.getCurrentPlayer();
    const tile = this.tiles[tileId];
    const prop = this.state.properties[tileId];
    if (!player || player.bankrupt || !tile || tile.type !== 'property' || !prop || prop.ownerId !== playerId) {
      return { ok: false, error: 'Aset ini bukan milik kamu atau tidak bisa di-upgrade.' };
    }
    if (!curr || curr.id !== playerId) {
      return { ok: false, error: 'Upgrade Container hanya bisa dilakukan saat giliran kamu.' };
    }
    if (!remote && this.state.phase !== 'can_end_turn') {
      return { ok: false, error: 'Lempar dadu dulu — upgrade hanya bisa dilakukan setelah mendarat di petak ini pada giliranmu.' };
    }
    if (prop.mortgaged) {
      return { ok: false, error: 'Tebus gadai dulu sebelum melakukan upgrade.' };
    }
    if (prop.level >= 5) {
      return { ok: false, error: 'Sudah mencapai level maksimal (Data Center).' };
    }
    const standingHere = player.position === tileId;
    if (!remote && !standingHere) {
      return {
        ok: false,
        error: `Kamu harus menginjak petak ${tile.name} untuk membangun Container di sini.`
      };
    }
    if (!remote && this.state.boughtTileThisTurn === tileId) {
      return {
        ok: false,
        error: 'Tanah baru dibeli giliran ini. Container baru bisa dibangun di putaran selanjutnya saat mendarat di sini lagi.'
      };
    }
    if (!remote && this.state.upgradedTileThisTurn === tileId) {
      return {
        ok: false,
        error: 'Jatah upgrade giliran ini habis. Untuk upgrade lagi, injak kembali petak ini di putaran selanjutnya.'
      };
    }
    if (player.deadline) {
      return { ok: false, error: 'Kamu kena Deadline: tidak bisa membangun di giliran ini.' };
    }
    const cost = this.getBuildCost(player, tile);
    if (player.tokens < cost) {
      return { ok: false, error: `Token tidak cukup (butuh ${cost} TKN).` };
    }
    return { ok: true, player, tile, prop };
  }

  upgradeProperty(playerId, tileId) {
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    if (this.state.paused) return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    const check = this.canUpgradeProperty(playerId, tileId);
    if (!check.ok) return { ok: false, error: check.error };
    const { player, tile, prop } = check;

    const buildCost = this.getBuildCost(player, tile);
    this.changeTokens(player, -buildCost, `Upgrade ${tile.name} → ${prop.level === 4 ? 'Data Center' : `Container #${prop.level + 1}`}`);
    prop.level += 1;
    this.state.upgradeCountThisTurn = (this.state.upgradeCountThisTurn || 0) + 1;
    if (this.state.upgradeCountThisTurn >= this.getRules().upgradesPerTurn) {
      this.state.upgradedTileThisTurn = tile.id;
    }

    const label = prop.level === 5 ? 'Data Center' : `Container Lv.${prop.level}`;
    this.addLog(`${player.name} membangun ${label} di ${tile.name} (-${buildCost} TKN).`, 'buy');
    this.setEvent(
      'upgrade',
      `UPGRADE ${label.toUpperCase()}`,
      `${player.name} meng-upgrade ${tile.name}`,
      `Sewa akses sekarang: ${this.calculateRent(tile.id)} TKN`,
      COLOR_GROUPS[tile.group].color,
      { playerId: player.id, tileId: tile.id }
    );
    this.emitState();
    return { ok: true };
  }

  downgradeProperty(playerId, tileId, confirmed = false) {
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    if (this.state.paused) return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    const player = this.getPlayer(playerId);
    const curr = this.getCurrentPlayer();
    const tile = this.tiles[tileId];
    const prop = this.state.properties[tileId];

    if (!player || player.bankrupt || !tile || !prop || prop.ownerId !== playerId) {
      return { ok: false, error: 'Aset tidak valid.' };
    }
    if ((!curr || curr.id !== playerId) && player.tokens >= 0) {
      return { ok: false, error: 'Jual upgrade hanya diizinkan saat giliran kamu.' };
    }
    if (!confirmed && !player.isBot) {
      return { ok: false, error: 'Konfirmasi diperlukan sebelum menjual upgrade.' };
    }
    if (prop.level <= 0) return { ok: false, error: 'Tidak ada Container untuk dijual.' };

    const refund = Math.floor(tile.buildCost / 2);
    prop.level -= 1;
    this.changeTokens(player, refund, `Jual upgrade ${tile.name}`);
    this.addLog(`${player.name} menjual 1 upgrade di ${tile.name} (+${refund} TKN).`, 'info');
    this.emitState();
    return { ok: true };
  }

  toggleMortgage(playerId, tileId, confirmed = false) {
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    if (this.state.paused) return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    const player = this.getPlayer(playerId);
    const curr = this.getCurrentPlayer();
    const tile = this.tiles[tileId];
    const prop = this.state.properties[tileId];

    if (!player || player.bankrupt || !tile || !prop || prop.ownerId !== playerId) {
      return { ok: false, error: 'Aset tidak valid.' };
    }
    if ((!curr || curr.id !== playerId) && player.tokens >= 0) {
      return { ok: false, error: 'Gadai / tebus aset hanya diizinkan saat giliran kamu (atau saat saldo minus).' };
    }
    if (!confirmed && !player.isBot) {
      return { ok: false, error: 'Konfirmasi izin diperlukan sebelum menggadaikan/menebus aset.' };
    }

    if (!prop.mortgaged) {
      if (this.getRules().noMortgage) {
        return { ok: false, error: 'Efek Legacy Code: properti tidak bisa digadaikan.' };
      }
      if (prop.level > 0) {
        return { ok: false, error: 'Jual semua Container/Data Center dulu sebelum menggadaikan.' };
      }
      prop.mortgaged = true;
      this.changeTokens(player, tile.mortgage, `Gadai aset ${tile.name}`);
      this.addLog(`${player.name} menggadaikan ${tile.name} (+${tile.mortgage} TKN).`, 'warn');
      this.setEvent(
        'warn',
        'ASET DIGADAIKAN',
        `${player.name} menggadaikan ${tile.name}`,
        `Menerima +${tile.mortgage} TKN (tidak menerima sewa hingga ditebus)`,
        '#EA580C',
        { playerId: player.id, tileId: tile.id }
      );
    } else {
      const redeemCost = Math.ceil(tile.mortgage * 1.1);
      if (player.tokens < redeemCost) {
        return { ok: false, error: `Token tidak cukup untuk menebus (butuh ${redeemCost} TKN).` };
      }
      prop.mortgaged = false;
      this.changeTokens(player, -redeemCost, `Tebus gadai ${tile.name}`);
      this.addLog(`${player.name} menebus gadai ${tile.name} (-${redeemCost} TKN).`, 'good');
      this.setEvent(
        'good',
        'GADAI DITEBUS',
        `${player.name} menebus ${tile.name}`,
        `Membayar -${redeemCost} TKN — aset kembali aktif menghasilkan sewa`,
        '#16A34A',
        { playerId: player.id, tileId: tile.id }
      );
    }
    this.emitState();
    return { ok: true };
  }

  // --- TOKEN BANK P2P TRANSFER & TRADE ---
  transferTokens(fromId, toId, amount, note = '') {
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    const from = this.getPlayer(fromId);
    const to = this.getPlayer(toId);
    const amt = Math.floor(Number(amount));

    if (!from || !to || from.id === to.id || from.bankrupt || to.bankrupt) {
      return { ok: false, error: 'Tujuan transfer tidak valid.' };
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      return { ok: false, error: 'Jumlah Token harus lebih dari 0.' };
    }
    if (from.tokens < amt) {
      return { ok: false, error: 'Saldo Token tidak mencukupi.' };
    }

    const cleanNote = String(note || '').trim().slice(0, 40);
    const suffix = cleanNote ? ` (${cleanNote})` : '';
    this.changeTokens(from, -amt, `Transfer ke ${to.name}${suffix}`);
    this.changeTokens(to, amt, `Transfer dari ${from.name}${suffix}`);

    this.addLog(`${from.avatar} ${from.name} transfer ${amt} TKN ke ${to.avatar} ${to.name}${suffix}.`, 'transfer');
    this.setEvent(
      'transfer',
      'TRANSFER TOKEN',
      `${from.avatar} ${from.name} → ${to.avatar} ${to.name}`,
      `${amt} TKN${suffix}`,
      '#38BDF8',
      { playerId: from.id }
    );
    this.emitState();
    return { ok: true };
  }

  createTrade({ fromId, toId, offerTokens = 0, requestTokens = 0, offerTileIds = [], requestTileIds = [] }) {
    if (this.state.status !== 'playing') return { ok: false, error: 'Game belum berjalan.' };
    const from = this.getPlayer(fromId);
    const to = this.getPlayer(toId);
    if (!from || !to || from.id === to.id || from.bankrupt || to.bankrupt) {
      return { ok: false, error: 'Target trade tidak valid.' };
    }
    if (to.isBot) {
      return { ok: false, error: 'Trade properti hanya antar pemain manusia.' };
    }

    const oTokens = Math.max(0, Math.floor(Number(offerTokens) || 0));
    const rTokens = Math.max(0, Math.floor(Number(requestTokens) || 0));
    const oTiles = [...new Set((offerTileIds || []).map(Number))];
    const rTiles = [...new Set((requestTileIds || []).map(Number))];

    if (oTokens === 0 && rTokens === 0 && oTiles.length === 0 && rTiles.length === 0) {
      return { ok: false, error: 'Penawaran trade tidak boleh kosong.' };
    }
    if (from.tokens < oTokens) {
      return { ok: false, error: 'Token kamu tidak cukup untuk penawaran ini.' };
    }
    for (const tid of oTiles) {
      const prop = this.state.properties[tid];
      if (!prop || prop.ownerId !== fromId || prop.level > 0) {
        return { ok: false, error: 'Properti yang ditawarkan harus milikmu dan tanpa Container.' };
      }
    }
    for (const tid of rTiles) {
      const prop = this.state.properties[tid];
      if (!prop || prop.ownerId !== toId || prop.level > 0) {
        return { ok: false, error: 'Properti yang diminta harus milik lawan dan tanpa Container.' };
      }
    }

    const trade = {
      id: crypto.randomBytes(5).toString('hex'),
      fromId,
      toId,
      offerTokens: oTokens,
      requestTokens: rTokens,
      offerTileIds: oTiles,
      requestTileIds: rTiles,
      createdAt: Date.now()
    };

    this.state.pendingTrades.push(trade);
    this.addLog(`${from.name} mengirim penawaran Trade ke ${to.name}.`, 'transfer');
    this.emitState();
    return { ok: true, trade };
  }

  respondTrade(playerId, tradeId, accept) {
    const idx = this.state.pendingTrades.findIndex(t => t.id === tradeId);
    if (idx === -1) return { ok: false, error: 'Penawaran trade sudah tidak berlaku.' };
    const trade = this.state.pendingTrades[idx];

    if (trade.toId !== playerId && trade.fromId !== playerId) {
      return { ok: false, error: 'Kamu tidak terlibat dalam trade ini.' };
    }

    this.state.pendingTrades.splice(idx, 1);

    if (!accept || trade.fromId === playerId) {
      this.addLog(`Penawaran trade dibatalkan/ditolak.`, 'info');
      this.emitState();
      return { ok: true };
    }

    const from = this.getPlayer(trade.fromId);
    const to = this.getPlayer(trade.toId);
    if (!from || !to || from.bankrupt || to.bankrupt) {
      return { ok: false, error: 'Pemain tidak valid.' };
    }
    if (from.tokens < trade.offerTokens || to.tokens < trade.requestTokens) {
      return { ok: false, error: 'Saldo Token salah satu pihak tidak mencukupi lagi.' };
    }
    for (const tid of trade.offerTileIds) {
      if (this.state.properties[tid]?.ownerId !== from.id) {
        return { ok: false, error: 'Kepemilikan properti sudah berubah.' };
      }
    }
    for (const tid of trade.requestTileIds) {
      if (this.state.properties[tid]?.ownerId !== to.id) {
        return { ok: false, error: 'Kepemilikan properti sudah berubah.' };
      }
    }

    if (trade.offerTokens > 0) {
      this.changeTokens(from, -trade.offerTokens, `Trade dengan ${to.name}`);
      this.changeTokens(to, trade.offerTokens, `Trade dari ${from.name}`);
    }
    if (trade.requestTokens > 0) {
      this.changeTokens(to, -trade.requestTokens, `Trade dengan ${from.name}`);
      this.changeTokens(from, trade.requestTokens, `Trade dari ${to.name}`);
    }
    for (const tid of trade.offerTileIds) {
      this.state.properties[tid].ownerId = to.id;
    }
    for (const tid of trade.requestTileIds) {
      this.state.properties[tid].ownerId = from.id;
    }

    this.addLog(`DEAL! Trade antara ${from.avatar} ${from.name} & ${to.avatar} ${to.name} berhasil!`, 'good');
    this.setEvent(
      'trade',
      'TRADE DEAL!',
      `${from.avatar} ${from.name} ⇄ ${to.avatar} ${to.name}`,
      'Pertukaran aset & Token telah disepakati!',
      '#34D399'
    );
    this.emitState();
    return { ok: true };
  }

  // --- AKHIR GILIRAN & KEBANGKRUTAN ---
  checkPlayerSolidity(player) {
    if (player.tokens < 0 && this.getLiquidationCapacity(player.id) < 0) {
      if (this.tryBackupRestore(player)) return;
      const wasCurrent = this.getCurrentPlayer()?.id === player.id;
      this.bankruptPlayer(player);
      if (wasCurrent && this.state.status === 'playing') {
        this.advanceTurn();
      }
    }
  }

  declareBankruptcy(playerId) {
    const check = this.assertCurrentTurn(playerId);
    if (!check.ok) return check;
    if (this.tryBackupRestore(check.player)) {
      this.emitState();
      this.maybeRunBot();
      return { ok: true, restored: true };
    }
    this.bankruptPlayer(check.player, 'bankrupt');
    if (this.state.status === 'playing') {
      this.advanceTurn();
    }
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  surrenderPlayer(playerId) {
    if (this.state.status !== 'playing') {
      return { ok: false, error: 'Game belum berjalan.' };
    }
    if (this.state.paused) {
      return { ok: false, error: 'Permainan sedang di-PAUSE oleh Host.' };
    }
    const player = this.getPlayer(playerId);
    if (!player || player.isBot) {
      return { ok: false, error: 'Pemain tidak valid.' };
    }
    if (player.bankrupt) {
      return { ok: false, error: 'Kamu sudah keluar dari permainan.' };
    }

    const wasCurrent = this.getCurrentPlayer()?.id === player.id;
    if (this.state.activeQuiz && this.state.activeQuiz.playerId === player.id) {
      this.state.activeQuiz = null;
      this.activeQuizAnswer = null;
    }

    this.bankruptPlayer(player, 'surrender');

    if (wasCurrent && this.state.status === 'playing') {
      this.advanceTurn();
    }

    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  bankruptPlayer(player, reason = 'bankrupt') {
    if (player.bankrupt) return;
    const isSurrender = reason === 'surrender';
    player.bankrupt = true;
    Object.assign(player, freshCardState());
    player.cardOffers = [];
    for (const other of this.state.players) {
      if (other.vendorLockBy === player.id) other.vendorLockBy = null;
    }
    player.surrendered = isSurrender;
    player.tokens = 0;

    // Lepaskan semua properti ke bank
    for (const tile of this.tiles) {
      const prop = this.state.properties[tile.id];
      if (prop && prop.ownerId === player.id) {
        prop.ownerId = null;
        prop.level = 0;
        prop.mortgaged = false;
        prop.overclocked = false;
      }
    }

    // Hapus trade terkait
    this.state.pendingTrades = this.state.pendingTrades.filter(
      t => t.fromId !== player.id && t.toId !== player.id
    );

    if (isSurrender) {
      this.addLog(`${player.name} MENYERAH! Semua aset dikembalikan ke pasar.`, 'bad');
      this.setEvent(
        'bankrupt',
        'PEMAIN MENYERAH',
        `${player.name} menyerah dari permainan`,
        'Seluruh aset properti kembali tersedia untuk dibeli.',
        '#DC2626',
        { playerId: player.id }
      );
    } else {
      this.addLog(`${player.name} BANGKRUT! Semua aset dikembalikan ke pasar.`, 'bad');
      this.setEvent(
        'bankrupt',
        'OUT OF TOKENS!',
        `${player.name} BANGKRUT`,
        'Seluruh aset properti kembali tersedia untuk dibeli.',
        '#DC2626',
        { playerId: player.id }
      );
    }

    const remaining = this.getActivePlayers();
    if (remaining.length <= 1) {
      this.finishGame(remaining[0]?.id || null);
    }
  }

  endTurn(playerId) {
    const check = this.assertCurrentTurn(playerId, ['can_end_turn']);
    if (!check.ok) return check;
    const player = check.player;

    if (player.tokens < 0) {
      return {
        ok: false,
        error: `Saldo Token kamu minus (${player.tokens} TKN)! Gadai/jual upgrade di tab Aset atau nyatakan bangkrut.`
      };
    }

    if (this.state.settings.enableCards && player.cardOffers.length > 0) {
      return { ok: false, error: 'Pilih dulu kartu barumu di tab Kartu.' };
    }

    if (this.state.canRollAgain && !player.inJail && !player.bankrupt) {
      this.state.canRollAgain = false;
      this.state.phase = 'waiting_roll';
      this.addLog(`${player.avatar} ${player.name} dapat giliran lempar dadu lagi karena kembar!`, 'roll');
      this.emitState();
      this.maybeRunBot();
      return { ok: true, rollAgain: true };
    }

    this.advanceTurn();
    this.emitState();
    this.maybeRunBot();
    return { ok: true };
  }

  advanceTurn() {
    const n = this.state.players.length;
    if (n === 0) return;
    const outgoing = this.getCurrentPlayer();
    if (outgoing) outgoing.deadline = false;

    let nextIdx = this.state.turnIndex;
    for (let i = 0; i < n; i++) {
      nextIdx = (nextIdx + 1) % n;
      if (!this.state.players[nextIdx].bankrupt) break;
    }

    this.state.turnIndex = nextIdx;
    this.state.turnNumber += 1;
    this.state.doublesCount = 0;
    this.state.canRollAgain = false;
    this.state.boughtTileThisTurn = null;
    this.state.upgradedTileThisTurn = null;
    this.state.upgradeCountThisTurn = 0;
    this.state.turnFlags = freshTurnFlags();

    const nextPlayer = this.getCurrentPlayer();
    if (nextPlayer) {
      nextPlayer.rentMult = 1;
      this.state.phase = nextPlayer.inJail ? 'in_jail_choice' : 'waiting_roll';
      this.startTurnEffects(nextPlayer);
    }
  }

  finishGame(forcedWinnerId = null) {
    this.clearBotTimer();
    this.state.status = 'finished';

    const rankings = this.state.players
      .map(p => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        bankrupt: p.bankrupt,
        surrendered: Boolean(p.surrendered),
        tokens: p.tokens,
        netWorth: p.bankrupt ? 0 : this.getPlayerNetWorth(p.id),
        propertyCount: Object.values(this.state.properties).filter(pr => pr.ownerId === p.id).length
      }))
      .sort((a, b) => {
        if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
        return b.netWorth - a.netWorth;
      });

    this.state.rankings = rankings;
    this.state.winnerId = forcedWinnerId || rankings[0]?.id || null;
    const winner = this.getPlayer(this.state.winnerId);

    this.addLog(`GAME SELESAI! Pemenangnya adalah ${winner ? `${winner.avatar} ${winner.name}` : '-'}!`, 'system');
    this.setEvent(
      'victory',
      'CTO TERKAYA BENGKOD!',
      winner ? `${winner.avatar} ${winner.name} MENANG!` : 'Game Selesai',
      `Total Kekayaan: ${rankings[0]?.netWorth || 0} TKN`,
      '#FBBF24'
    );
    this.emitState();
  }

  // --- BOT AI OTOMATIS ---
  maybeRunBot() {
    this.clearBotTimer();
    if (this.state.status !== 'playing' || this.state.paused) return;
    const curr = this.getCurrentPlayer();
    if (!curr || !curr.isBot || curr.bankrupt) return;

    // Saat awal game, tunggu juga animasi Wheel of Fate
    const wheelMs = this.state.turnOrderReveal?.wheel?.length ? 7000 : 0;
    // Beri jeda lebih lama jika baru dapat kartu atau baru melangkah agar animasi 3D di TV sempat dinikmati
    let delay = 1300;
    const now = Date.now();
    if (this.state.turnOrderReveal && now - this.state.turnOrderReveal.timestamp < 5500 + wheelMs) {
      delay = 6400 + wheelMs;
    } else if (this.state.lastCardEvent && now - this.state.lastCardEvent.timestamp < 1500) {
      delay = 5400;
    } else if (this.state.lastMove && now - this.state.lastMove.timestamp < 1000) {
      delay = 2400;
    }

    this.botTimer = setTimeout(() => {
      this.stepBot(curr);
    }, delay);
  }

  stepBot(bot) {
    if (this.state.status !== 'playing') return;
    const curr = this.getCurrentPlayer();
    if (!curr || curr.id !== bot.id || bot.bankrupt) return;

    const botPlan = planBotCard(this, bot);
    if (botPlan) {
      const used = this.useDeployCard(bot.id, { uid: botPlan.card.uid, ...botPlan.payload });
      if (used.ok) return;
    }

    if (this.state.phase === 'in_jail_choice') {
      if (bot.jailFreeCards > 0) {
        this.useJailFreeCard(bot.id);
      } else if (bot.tokens >= this.getRules().jailFine * 2) {
        this.payJailFine(bot.id);
      } else {
        this.rollDice(bot.id);
      }
      return;
    }

    if (this.state.phase === 'waiting_roll') {
      this.rollDice(bot.id);
      return;
    }

    if (this.state.phase === 'buy_decision') {
      const tile = this.tiles[bot.position];
      // Bot beli jika masih punya sisa buffer minimal 100 Token
      const botPrice = this.getBuyPrice(bot, tile);
      if (bot.tokens >= botPrice + 100 || (bot.tokens >= botPrice && Math.random() > 0.35)) {
        this.buyProperty(bot.id);
      } else {
        this.skipProperty(bot.id);
      }
      return;
    }

    if (this.state.phase === 'can_end_turn') {
      // Jika saldo minus, coba likuidasi aset dulu
      if (bot.tokens < 0) {
        this.botLiquidate(bot);
        if (bot.tokens < 0) {
          this.declareBankruptcy(bot.id);
          return;
        }
      }

      // Bot bangun Container jika mendarat kembali di tanah sendiri (bukan baru beli) dan saldo cukup
      const currTile = this.tiles[bot.position];
      while (
        currTile &&
        currTile.type === 'property' &&
        this.canUpgradeProperty(bot.id, bot.position).ok &&
        bot.tokens >= this.getBuildCost(bot, currTile) + 180
      ) {
        this.upgradeProperty(bot.id, bot.position);
      }

      this.endTurn(bot.id);
    }
  }

  botLiquidate(bot) {
    for (const tile of this.tiles) {
      if (bot.tokens >= 0) break;
      const prop = this.state.properties[tile.id];
      if (prop && prop.ownerId === bot.id) {
        while (prop.level > 0 && bot.tokens < 0) {
          this.downgradeProperty(bot.id, tile.id);
        }
        if (!prop.mortgaged && prop.level === 0 && bot.tokens < 0) {
          this.toggleMortgage(bot.id, tile.id);
        }
      }
    }
  }
}

module.exports = { MonopolyEngine, PLAYER_COLORS };
