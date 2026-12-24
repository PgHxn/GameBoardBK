const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const { MonopolyEngine } = require('./game/engine');
const saveManager = require('./game/saveManager');
const { CARD_DEFS, TIER_INFO, MAX_HAND } = require('./game/deployCards');
const { FATE_EFFECTS } = require('./game/fateData');
// Pilihan kartu baru juga rahasia: lawan hanya boleh tahu tingkatnya.

const PORT = Number(process.env.PORT) || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper deteksi IP LAN laptop (prioritas Wi-Fi / Ethernet / Hotspot)
function getLanAddresses() {
  const ifaces = os.networkInterfaces();
  const list = [];

  for (const [name, entries] of Object.entries(ifaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        const lower = name.toLowerCase();
        let priority = 50;
        if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan')) {
          priority = 10;
        } else if (lower.includes('local area connection*') || lower.includes('hotspot')) {
          priority = 15;
        } else if (lower.includes('ethernet') || lower.includes('eth')) {
          priority = 20;
        } else if (
          lower.includes('vethernet') ||
          lower.includes('virtual') ||
          lower.includes('vmware') ||
          lower.includes('vbox') ||
          lower.includes('wsl') ||
          lower.includes('docker') ||
          lower.includes('tailscale')
        ) {
          priority = 90;
        }

        // Prioritaskan subnet LAN umum (192.168.x.x / 10.x.x.x)
        if (info.address.startsWith('192.168.')) priority -= 5;
        else if (info.address.startsWith('10.')) priority -= 2;

        list.push({ name, ip: info.address, priority });
      }
    }
  }

  list.sort((a, b) => a.priority - b.priority);
  if (list.length === 0) {
    list.push({ name: 'Localhost', ip: '127.0.0.1', priority: 100 });
  }
  return list;
}

// State link tunnel online (disimpan di memori selama sesi server berjalan)
let customTunnelInfo = null;

function isPrivateOrLocalHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
  if (h.startsWith('10.') || h.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (h.endsWith('.local')) return true;
  return false;
}

function normalizeTunnelInput(rawInput) {
  let str = String(rawInput || '').trim();
  if (!str) return null;
  if (!/^https?:\/\//i.test(str)) {
    str = `https://${str}`;
  }
  let parsed;
  try {
    parsed = new URL(str);
  } catch (_) {
    return { error: 'Format link tidak valid. Contoh: https://nama-acak.trycloudflare.com' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Link harus menggunakan http:// atau https://' };
  }
  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return { error: 'Masukkan domain tunnel yang lengkap (contoh: https://xxx.trycloudflare.com)' };
  }

  let basePath = parsed.pathname.replace(/\/+$/, '');
  basePath = basePath.replace(/\/(play|join)$/i, '');
  const baseUrl = `${parsed.protocol}//${parsed.host}${basePath}`;
  return {
    baseUrl,
    url: `${baseUrl}/play`,
    boardUrl: `${baseUrl}/`
  };
}

// SVG (bukan PNG) agar kotak QR tetap tajam dan rata di ukuran tampilan berapa pun.
async function generateQrDataUrl(url) {
  const svg = await QRCode.toString(url, {
    type: 'svg',
    margin: 2,
    color: {
      dark: '#0B1120',
      light: '#FFFFFF'
    }
  });
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

// Jumlah kotak per sisi (termasuk margin), dipakai klien agar ukuran gambar kelipatan bulat dari kotak QR.
function qrModuleCount(url) {
  return QRCode.create(url, {}).modules.size + 4;
}

async function buildTunnelInfo(rawUrl, source = 'manual') {
  const normalized = normalizeTunnelInput(rawUrl);
  if (!normalized || normalized.error) return normalized;
  const qrDataUrl = await generateQrDataUrl(normalized.url);
  const qrModules = qrModuleCount(normalized.url);
  return {
    name: source === 'detected' ? 'Online Tunnel (Auto)' : 'Online Tunnel',
    baseUrl: normalized.baseUrl,
    url: normalized.url,
    boardUrl: normalized.boardUrl,
    qrDataUrl,
    qrModules,
    source
  };
}

async function detectRequestTunnel(req) {
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!rawHost) return null;
  const hostname = rawHost.split(':')[0];
  if (isPrivateOrLocalHost(hostname)) return null;
  const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = protoHeader || (req.secure ? 'https' : 'https');
  const built = await buildTunnelInfo(`${proto}://${rawHost}`, 'detected');
  return built && !built.error ? built : null;
}

if (process.env.PUBLIC_URL) {
  buildTunnelInfo(process.env.PUBLIC_URL, 'manual')
    .then(info => {
      if (info && !info.error) customTunnelInfo = info;
    })
    .catch(() => {});
}

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'board.html'));
});

app.get(['/play', '/join'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'controller.html'));
});

app.get('/api/network-info', async (req, res) => {
  try {
    const raw = getLanAddresses();
    const addresses = await Promise.all(
      raw.map(async item => {
        const url = `http://${item.ip}:${PORT}/play`;
        const qrDataUrl = await generateQrDataUrl(url);
        return {
          name: item.name,
          ip: item.ip,
          url,
          boardUrl: `http://${item.ip}:${PORT}/`,
          qrDataUrl,
          qrModules: qrModuleCount(url)
        };
      })
    );
    const detectedTunnel = customTunnelInfo ? null : await detectRequestTunnel(req);
    const tunnel = customTunnelInfo || detectedTunnel || null;
    res.json({ port: PORT, primary: addresses[0], addresses, tunnel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/network-info/tunnel', async (req, res) => {
  try {
    const rawUrl = String((req.body && req.body.url) || '').trim();
    if (!rawUrl) {
      customTunnelInfo = null;
      const detectedTunnel = await detectRequestTunnel(req);
      io.emit('network:tunnel_updated', detectedTunnel || null);
      return res.json({ ok: true, tunnel: detectedTunnel || null });
    }
    const built = await buildTunnelInfo(rawUrl, 'manual');
    if (!built || built.error) {
      return res.status(400).json({ ok: false, error: (built && built.error) || 'URL tunnel tidak valid.' });
    }
    customTunnelInfo = built;
    io.emit('network:tunnel_updated', customTunnelInfo);
    return res.json({ ok: true, tunnel: customTunnelInfo });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/saves', (req, res) => {
  try {
    res.json({ saves: saveManager.listSaves() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Game Engine Singleton
// Isi tangan kartu bersifat rahasia: tiap klien hanya melihat kartu miliknya, lawan cuma tampil tingkatnya.
function redactState(state, viewerId) {
  return {
    ...state,
    tierSchedule: undefined, // urutan warna kartu tidak boleh diintip
    players: state.players.map(p => (
      p.id === viewerId ? p : {
        ...p,
        nextTier: undefined,
        cards: (p.cards || []).map(c => ({ tier: c.tier })),
        cardOffers: (p.cardOffers || []).map(o => ({ tier: o.tier }))
      }
    ))
  };
}

const engine = new MonopolyEngine(publicState => {
  for (const sock of io.sockets.sockets.values()) {
    sock.emit('game:state', redactState(publicState, sock.playerId));
  }
});

app.get('/js/fate-effects.js', (req, res) => {
  res.type('application/javascript').send('window.FATE_EFFECTS = ' + JSON.stringify(FATE_EFFECTS) + ';');
});

app.get('/js/deploy-cards.js', (req, res) => {
  res.type('application/javascript').send(
    'window.DEPLOY_CARDS = ' + JSON.stringify({ defs: CARD_DEFS, tiers: TIER_INFO, maxHand: MAX_HAND }) + ';'
  );
});

// Socket.IO Handlers
io.on('connection', socket => {
  socket.emit('game:state', redactState(engine.getPublicState(), null));

  socket.on('board:register', (_, ack) => {
    socket.isBoard = true;
    if (typeof ack === 'function') ack({ ok: true, state: redactState(engine.getPublicState(), null) });
  });

  // Join / Reconnect dari HP
  socket.on('player:join', (payload, ack) => {
    const res = engine.joinPlayer(payload || {});
    if (res.ok) {
      socket.playerId = res.player.id;
      // Kirim ulang state agar tangan kartu pemain ini (yang tadi masih tersembunyi) langsung terlihat.
      socket.emit('game:state', redactState(engine.getPublicState(), socket.playerId));
    }
    if (typeof ack === 'function') ack(res);
  });

  // Host controls (dari layar Laptop / TV)
  socket.on('host:add_bot', (_, ack) => {
    const res = engine.addBot();
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:remove_player', ({ playerId } = {}, ack) => {
    const res = engine.removePlayer(playerId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:toggle_luck', ({ playerId } = {}, ack) => {
    const res = engine.togglePlayerLuck(playerId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:update_settings', (settings, ack) => {
    const res = engine.updateSettings(settings || {});
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:start_game', (_, ack) => {
    const res = engine.startGame();
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:end_game', (_, ack) => {
    engine.finishGame();
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('host:reset_game', (_, ack) => {
    engine.resetAll();
    engine.emitState();
    io.emit('game:reset');
    if (typeof ack === 'function') ack({ ok: true });
  });

  // Pause, Multi-Save & Load JSON
  socket.on('host:toggle_pause', (_, ack) => {
    const res = engine.togglePause();
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:set_paused', ({ paused } = {}, ack) => {
    const res = engine.setPaused(Boolean(paused));
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:list_saves', (_, ack) => {
    if (typeof ack === 'function') ack({ ok: true, saves: saveManager.listSaves() });
  });

  socket.on('host:save_game', ({ name, overwriteId } = {}, ack) => {
    const snapshot = engine.exportSnapshot();
    if (!snapshot) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Hanya bisa menyimpan saat game sedang berjalan.' });
      return;
    }
    const res = saveManager.saveGame({ overwriteId, name, snapshot });
    if (res.ok) {
      engine.setActiveSaveMeta(res.save.id, res.save.name);
      engine.addLog(`Game disimpan ke "${res.save.name}" (${res.save.id}.json).`, 'system');
      engine.emitState();
      io.emit('saves:updated', saveManager.listSaves());
    }
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:load_save', ({ saveId } = {}, ack) => {
    const loaded = saveManager.loadSave(saveId);
    if (!loaded.ok) {
      if (typeof ack === 'function') ack(loaded);
      return;
    }
    const res = engine.loadSnapshot(loaded.data.snapshot, {
      id: loaded.data.id,
      name: loaded.data.name
    });
    if (res.ok) {
      // Lepas binding socket player lama agar HP bisa reconnect/claim kursi sesuai game yang dimuat
      for (const [, s] of io.sockets.sockets) {
        if (s.playerId) s.playerId = null;
      }
      io.emit('game:loaded', { saveName: loaded.data.name });
    }
    if (typeof ack === 'function') ack(res);
  });

  socket.on('host:delete_save', ({ saveId } = {}, ack) => {
    const res = saveManager.deleteSave(saveId);
    if (res.ok) {
      if (engine.state.activeSaveId === saveId) {
        engine.setActiveSaveMeta(null, null);
      }
      io.emit('saves:updated', saveManager.listSaves());
    }
    if (typeof ack === 'function') ack(res);
  });

  // Player actions (dari HP)
  const bindPlayerAction = (eventName, handler) => {
    socket.on(eventName, (data, ack) => {
      const pid = socket.playerId || (data && data.playerId);
      if (!pid) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Sesi pemain tidak ditemukan. Coba masuk ulang.' });
        return;
      }
      const res = handler(pid, data || {});
      if (typeof ack === 'function') ack(res);
    });
  };

  bindPlayerAction('player:roll_dice', pid => engine.rollDice(pid));
  bindPlayerAction('player:buy_property', pid => engine.buyProperty(pid));
  bindPlayerAction('player:skip_property', pid => engine.skipProperty(pid));
  bindPlayerAction('player:pay_jail_fine', pid => engine.payJailFine(pid));
  bindPlayerAction('player:use_jail_card', pid => engine.useJailFreeCard(pid));
  bindPlayerAction('player:start_quiz', pid => engine.startDebugQuiz(pid));
  bindPlayerAction('player:answer_quiz', (pid, d) => engine.answerDebugQuiz(pid, d.optionIndex));
  bindPlayerAction('player:end_turn', pid => engine.endTurn(pid));
  bindPlayerAction('player:reroll_card', (pid, d) => engine.rerollCardOffer(pid, { uid: String(d.uid || ''), index: d.index }));
  bindPlayerAction('player:choose_card', (pid, d) => engine.chooseCardOffer(pid, { uid: String(d.uid || ''), index: d.index, replaceUid: d.replaceUid }));
  bindPlayerAction('player:skip_card', (pid, d) => engine.skipCardOffer(pid, { uid: String(d.uid || '') }));
  bindPlayerAction('player:use_card', (pid, d) => engine.useDeployCard(pid, {
    uid: String(d.uid || ''),
    targetId: d.targetId,
    tileId: d.tileId,
    tileId2: d.tileId2,
    steps: d.steps,
    value: d.value
  }));
  bindPlayerAction('player:upgrade_property', (pid, d) => engine.upgradeProperty(pid, Number(d.tileId)));
  bindPlayerAction('player:downgrade_property', (pid, d) => engine.downgradeProperty(pid, Number(d.tileId), Boolean(d.confirmed)));
  bindPlayerAction('player:toggle_mortgage', (pid, d) => engine.toggleMortgage(pid, Number(d.tileId), Boolean(d.confirmed)));
  bindPlayerAction('player:transfer_tokens', () => ({
    ok: false,
    error: 'Fitur transfer Token dinonaktifkan. Tab Bank hanya untuk mutasi.'
  }));
  bindPlayerAction('player:create_trade', () => ({
    ok: false,
    error: 'Fitur tukar aset dinonaktifkan. Tab Bank hanya untuk mutasi.'
  }));
  bindPlayerAction('player:respond_trade', () => ({
    ok: false,
    error: 'Fitur tukar aset dinonaktifkan.'
  }));
  bindPlayerAction('player:bankrupt', pid => engine.declareBankruptcy(pid));
  bindPlayerAction('player:surrender', pid => engine.surrenderPlayer(pid));

  socket.on('disconnect', () => {
    if (socket.playerId) {
      engine.setPlayerConnection(socket.playerId, false);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const addrs = getLanAddresses();
  console.log('\n=======================================================');
  console.log('  🚀 MONOPOLI BENGKOD — LAN PARTY SERVER BERJALAN!');
  console.log('=======================================================');
  console.log(`  📺 Layar Papan (Laptop/TV) : http://localhost:${PORT}`);
  addrs.forEach((a, i) => {
    const tag = i === 0 ? ' (Utama)' : '';
    console.log(`  📱 Join dari HP [${a.name}]${tag}: http://${a.ip}:${PORT}/play`);
  });
  console.log('  🌐 Main Beda Jaringan      : buka terminal baru lalu jalankan "npm run tunnel"');
  console.log('=======================================================\n');
});
