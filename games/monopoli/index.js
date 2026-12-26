const path = require('path');
const { MonopolyEngine } = require('./logic/engine');
const createSaveManager = require('./logic/saveManager');
const { CARD_DEFS, TIER_INFO, MAX_HAND } = require('./logic/deployCards');
const { FATE_EFFECTS } = require('./logic/fateData');
// Pilihan kartu baru juga rahasia: lawan hanya boleh tahu tingkatnya.

const ID = 'monopoli';
const PUBLIC_DIR = path.join(__dirname, 'public');

// io adalah namespace Socket.IO /monopoli, router dipasang di /monopoli.
module.exports = ({ router, io, network, savesDir }) => {
  const saveManager = createSaveManager(savesDir);

  router.get('/', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'board.html'));
  });

  router.get(['/play', '/join'], (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'controller.html'));
  });

  router.get('/api/network-info', async (req, res) => {
    try {
      res.json(await network.getInfo(ID, req));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/api/network-info/tunnel', async (req, res) => {
    try {
      const result = await network.setTunnel(req.body && req.body.url, ID, req);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  network.onTunnelChange(req => {
    network.currentTunnel(ID, req)
      .then(tunnel => io.emit('network:tunnel_updated', tunnel))
      .catch(err => console.error(err.message));
  });

  router.get('/api/saves', (req, res) => {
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
    for (const sock of io.sockets.values()) {
      sock.emit('game:state', redactState(publicState, sock.playerId));
    }
  });

  router.get('/js/fate-effects.js', (req, res) => {
    res.type('application/javascript').send('window.FATE_EFFECTS = ' + JSON.stringify(FATE_EFFECTS) + ';');
  });

  router.get('/js/deploy-cards.js', (req, res) => {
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
        for (const [, s] of io.sockets) {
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
};
