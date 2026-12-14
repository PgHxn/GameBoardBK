(() => {
  const socket = io();
  const STORAGE_KEY = 'monopoli_bengkod_player_id';

  const AVATARS = ['♟︎', '♞︎', '♜︎', '♛︎', '★', '◆', '▲', '●'];
  const COLORS = ['#ED1B24', '#0072BB', '#1FB25A', '#F7941D', '#D93A96', '#7C3AED'];

  // Screens
  const joinScreen = document.getElementById('join-screen');
  const waitScreen = document.getElementById('wait-screen');
  const playScreen = document.getElementById('play-screen');
  const toastEl = document.getElementById('toast');

  // Join & Reclaim elements
  const joinForm = document.getElementById('join-form');
  const reclaimCard = document.getElementById('reclaim-card');
  const reclaimList = document.getElementById('reclaim-list');
  const inputName = document.getElementById('input-name');
  const avatarPicker = document.getElementById('avatar-picker');
  const colorPicker = document.getElementById('color-picker');
  const joinError = document.getElementById('join-error');

  // Wait elements
  const waitAvatar = document.getElementById('wait-avatar');
  const waitName = document.getElementById('wait-name');
  const waitCount = document.getElementById('wait-count');
  const waitPlayersList = document.getElementById('wait-players-list');

  // Play elements
  const walletCard = document.getElementById('wallet-card');
  const meAvatar = document.getElementById('me-avatar');
  const meName = document.getElementById('me-name');
  const mePos = document.getElementById('me-pos');
  const meTurnChip = document.getElementById('me-turn-chip');
  const meTokensBox = document.getElementById('me-tokens-box');
  const meTokens = document.getElementById('me-tokens');
  const meExtras = document.getElementById('me-extras');

  const currentTurnLabel = document.getElementById('current-turn-label');
  const actionZone = document.getElementById('action-zone');
  const currentTileCard = document.getElementById('current-tile-card');
  const lastEventMini = document.getElementById('last-event-mini');
  const surrenderZone = document.getElementById('surrender-zone');
  const btnSurrender = document.getElementById('btn-surrender');

  // Bank (Mutasi Only) elements
  const bankTotalIn = document.getElementById('bank-total-in');
  const bankTotalOut = document.getElementById('bank-total-out');
  const txCountBadge = document.getElementById('tx-count-badge');
  const txList = document.getElementById('tx-list');

  // Assets elements
  const assetsSummary = document.getElementById('assets-summary');
  const assetsList = document.getElementById('assets-list');
  const navAssetsCount = document.getElementById('nav-assets-count');

  // Confirmation modal elements
  const confirmModal = document.getElementById('confirm-modal');
  const confirmBadge = document.getElementById('confirm-badge');
  const confirmTitle = document.getElementById('confirm-title');
  const confirmDesc = document.getElementById('confirm-desc');
  const confirmHighlight = document.getElementById('confirm-highlight');
  const btnConfirmCancel = document.getElementById('btn-confirm-cancel');
  const btnConfirmOk = document.getElementById('btn-confirm-ok');

  // Local state
  let selectedAvatar = AVATARS[0];
  let selectedColor = COLORS[0];
  let myPlayerId = localStorage.getItem(STORAGE_KEY) || null;
  let gameState = null;
  let toastTimer = null;
  let pendingConfirmFn = null;
  let actionInFlight = false;

  function showToast(msg, kind = 'info') {
    toastEl.textContent = msg;
    toastEl.className = `toast ${kind}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function openConfirmDialog({
    badge = 'KONFIRMASI IZIN',
    badgeKind = '',
    title,
    desc,
    highlight = '',
    okLabel = 'Ya, Lanjutkan',
    okClass = 'btn-primary',
    onConfirm
  }) {
    confirmBadge.textContent = badge;
    confirmBadge.className = `confirm-badge ${badgeKind}`;
    confirmTitle.textContent = title;
    confirmDesc.textContent = desc;
    if (highlight) {
      confirmHighlight.textContent = highlight;
      confirmHighlight.classList.remove('hidden');
    } else {
      confirmHighlight.classList.add('hidden');
    }
    btnConfirmOk.textContent = okLabel;
    btnConfirmOk.className = `btn ${okClass}`;
    pendingConfirmFn = onConfirm;
    confirmModal.classList.remove('hidden');
  }

  function closeConfirmDialog() {
    confirmModal.classList.add('hidden');
    pendingConfirmFn = null;
  }

  btnConfirmCancel.addEventListener('click', closeConfirmDialog);
  confirmModal.addEventListener('click', e => {
    if (e.target === confirmModal) closeConfirmDialog();
  });
  btnConfirmOk.addEventListener('click', () => {
    const fn = pendingConfirmFn;
    closeConfirmDialog();
    if (typeof fn === 'function') fn();
  });

  if (btnSurrender) {
    btnSurrender.addEventListener('click', () => {
      openConfirmDialog({
        badge: 'KONFIRMASI MENYERAH',
        badgeKind: 'danger',
        title: 'Yakin Ingin Menyerah?',
        desc: 'Kamu akan keluar dari permainan dan seluruh propertimu dikembalikan ke bank. Jika tersisa 1 pemain aktif, permainan langsung berakhir.',
        highlight: 'Aksi ini tidak dapat dibatalkan.',
        okLabel: 'Ya, Saya Menyerah',
        okClass: 'btn-danger',
        onConfirm: () =>
          emitAction('player:surrender', {}, () => showToast('Kamu telah menyerah dari permainan.', 'info'))
      });
    });
  }

  function haptic(ms = 35) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isLightColor(hex) {
    const c = (hex || '').replace('#', '');
    if (c.length !== 6) return false;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 165;
  }

  function showScreen(screenEl) {
    [joinScreen, waitScreen, playScreen].forEach(s => s.classList.remove('active'));
    screenEl.classList.add('active');
  }

  function emitAction(eventName, payload = {}, onOk) {
    if (actionInFlight) return;
    actionInFlight = true;
    haptic(25);
    socket.emit(eventName, { ...payload, playerId: myPlayerId }, res => {
      actionInFlight = false;
      if (!res) return;
      if (!res.ok) {
        showToast(res.error || 'Aksi gagal.', 'error');
      } else if (typeof onOk === 'function') {
        onOk(res);
      }
    });
    setTimeout(() => { actionInFlight = false; }, 1200);
  }

  function buildPickers() {
    avatarPicker.innerHTML = AVATARS.map(
      av => `<button type="button" class="avatar-opt ${av === selectedAvatar ? 'selected' : ''}" data-av="${av}">${av}</button>`
    ).join('');
    avatarPicker.querySelectorAll('.avatar-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedAvatar = btn.dataset.av;
        avatarPicker.querySelectorAll('.avatar-opt').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });

    colorPicker.innerHTML = COLORS.map(
      c => `<button type="button" class="color-opt ${c === selectedColor ? 'selected' : ''}" data-c="${c}" style="background:${c}"></button>`
    ).join('');
    colorPicker.querySelectorAll('.color-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.c;
        colorPicker.querySelectorAll('.color-opt').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });
  }

  function switchTab(target) {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === target));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === target));
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function tryAutoReconnect() {
    if (!myPlayerId) return;
    socket.emit('player:join', { playerId: myPlayerId }, res => {
      if (res && res.ok) {
        myPlayerId = res.player.id;
        localStorage.setItem(STORAGE_KEY, myPlayerId);
        if (gameState) renderAll(gameState);
      } else {
        myPlayerId = null;
        localStorage.removeItem(STORAGE_KEY);
        showScreen(joinScreen);
      }
    });
  }

  joinForm.addEventListener('submit', e => {
    e.preventDefault();
    joinError.textContent = '';
    const name = inputName.value.trim();
    if (!name) {
      joinError.textContent = 'Masukkan nama terlebih dahulu.';
      return;
    }
    socket.emit('player:join', { name, avatar: selectedAvatar, color: selectedColor }, res => {
      if (res && res.ok) {
        myPlayerId = res.player.id;
        localStorage.setItem(STORAGE_KEY, myPlayerId);
        showToast(`Selamat datang, ${res.player.name}`, 'success');
        if (gameState) renderAll(gameState);
      } else {
        joinError.textContent = res?.error || 'Gagal masuk ke room.';
      }
    });
  });

  document.getElementById('btn-leave-lobby').addEventListener('click', () => {
    if (myPlayerId) socket.emit('host:remove_player', { playerId: myPlayerId });
    myPlayerId = null;
    localStorage.removeItem(STORAGE_KEY);
    showScreen(joinScreen);
  });

  function getMe(state) {
    if (!myPlayerId) return null;
    return state.players.find(p => p.id === myPlayerId) || null;
  }

  function renderJoinOrReclaim(state) {
    showScreen(joinScreen);
    if (state && state.status === 'playing') {
      const offlineHumans = state.players.filter(p => !p.isBot && !p.connected);
      joinForm.classList.add('hidden');
      reclaimCard.classList.remove('hidden');

      if (offlineHumans.length === 0) {
        reclaimList.innerHTML = '<div class="empty-state">Semua pemain pada sesi ini sudah terhubung di perangkat masing-masing.</div>';
        return;
      }

      reclaimList.innerHTML = offlineHumans
        .map(p => `
          <button type="button" class="reclaim-btn" data-claim-id="${p.id}">
            <span class="w-avatar" style="background:${p.color}">${p.avatar}</span>
            <span class="reclaim-btn-info">
              <div class="reclaim-btn-name">${escapeHtml(p.name)}</div>
              <div class="reclaim-btn-meta">${p.bankrupt ? (p.surrendered ? 'Menyerah' : 'Bangkrut') : `${p.tokens.toLocaleString('id-ID')} TKN`}</div>
            </span>
            <span class="reclaim-btn-tag">Masuk</span>
          </button>
        `)
        .join('');

      reclaimList.querySelectorAll('[data-claim-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.claimId;
          socket.emit('player:join', { playerId: pid, claim: true }, res => {
            if (res && res.ok) {
              myPlayerId = res.player.id;
              localStorage.setItem(STORAGE_KEY, myPlayerId);
              showToast(`Terhubung kembali sebagai ${res.player.name}`, 'success');
              if (gameState) renderAll(gameState);
            } else {
              showToast(res?.error || 'Gagal mengambil alih kursi.', 'error');
            }
          });
        });
      });
    } else {
      reclaimCard.classList.add('hidden');
      joinForm.classList.remove('hidden');
    }
  }

  function renderAll(state) {
    const me = getMe(state);
    if (!me) {
      renderJoinOrReclaim(state);
      return;
    }

    if (state.status === 'lobby') {
      showScreen(waitScreen);
      waitAvatar.style.background = me.color;
      waitAvatar.textContent = me.avatar;
      waitName.textContent = me.name;
      waitCount.textContent = state.players.length;
      waitPlayersList.innerHTML = state.players
        .map(p => `<div class="wait-chip" style="border-left-color:${p.color}">${p.avatar} ${escapeHtml(p.name)}${p.isBot ? ' (BOT AI)' : ''}</div>`)
        .join('');
      return;
    }

    showScreen(playScreen);
    renderWallet(state, me);
    renderPlayTab(state, me);
    renderBankTab(me);
    renderAssetsTab(state, me);
  }

  function renderWallet(state, me) {
    const curr = state.players[state.turnIndex];
    const isMyTurn = state.status === 'playing' && curr && curr.id === me.id && !me.bankrupt;
    const tile = state.tiles[me.position];

    walletCard.style.borderLeftColor = me.color;
    meAvatar.style.background = me.color;
    const hasShield = me.jailFreeCards > 0 && !me.bankrupt;
    const shieldSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>';
    meAvatar.classList.toggle('has-shield', hasShield);
    meAvatar.innerHTML = `${me.avatar}${hasShield ? `<span class="avatar-shield-pin" title="Shield Bebas Debug">${shieldSvg}</span>` : ''}`;
    meName.textContent = me.name;
    mePos.textContent = tile ? tile.name : '-';

    meTokens.textContent = `${me.tokens.toLocaleString('id-ID')} TKN`;
    meTokensBox.classList.toggle('negative', me.tokens < 0);

    if (state.status === 'finished') {
      meTurnChip.textContent = state.winnerId === me.id ? 'MENANG' : 'SELESAI';
      meTurnChip.className = 'turn-chip';
    } else if (state.paused) {
      meTurnChip.textContent = 'DI-PAUSE';
      meTurnChip.className = 'turn-chip paused';
    } else if (me.bankrupt) {
      meTurnChip.textContent = me.surrendered ? 'MENYERAH' : 'BANGKRUT';
      meTurnChip.className = 'turn-chip';
    } else if (isMyTurn) {
      meTurnChip.textContent = 'GILIRAN KAMU';
      meTurnChip.className = 'turn-chip my-turn';
    } else {
      meTurnChip.textContent = 'MENUNGGU';
      meTurnChip.className = 'turn-chip';
    }

    const ownedCount = Object.values(state.properties).filter(pr => pr.ownerId === me.id).length;
    const extras = [`<span class="extra-pill">${ownedCount} ASET</span>`];
    if (me.jailFreeCards > 0) extras.push(`<span class="extra-pill">SHIELD ×${me.jailFreeCards}</span>`);
    if (me.inJail && !me.bankrupt) extras.push(`<span class="extra-pill warn">DEBUG ROOM</span>`);
    meExtras.innerHTML = extras.join('');

    if (ownedCount > 0) {
      navAssetsCount.textContent = String(ownedCount);
      navAssetsCount.classList.remove('hidden');
    } else {
      navAssetsCount.classList.add('hidden');
    }
  }

  function renderPaperDeed(state, tile) {
    const groupInfo = tile.group ? state.colorGroups[tile.group] : null;
    const bg = groupInfo ? groupInfo.color : '#222222';
    const fg = isLightColor(bg) ? '#141414' : '#ffffff';

    if (tile.type === 'property') {
      return `
        <div class="paper-deed">
          <div class="paper-deed-head" style="background:${bg};color:${fg}">
            <small>TITLE DEED · ${escapeHtml(groupInfo?.name || '')}</small>
            <h4>${escapeHtml(tile.name)}</h4>
          </div>
          <ul class="paper-deed-rows">
            <li><span>Harga Beli</span><span>${tile.price} TKN</span></li>
            <li><span>Sewa Dasar</span><span>${tile.rent[0]} TKN</span></li>
            <li><span>1–4 Container</span><span>${tile.rent[1]} – ${tile.rent[4]} TKN</span></li>
            <li><span>Data Center</span><span>${tile.rent[5]} TKN</span></li>
            <li><span>Biaya Upgrade</span><span>${tile.buildCost} TKN</span></li>
          </ul>
        </div>
      `;
    }

    if (tile.type === 'server') {
      return `
        <div class="paper-deed">
          <div class="paper-deed-head" style="background:#191919;color:#ffffff">
            <small>SERVER NETWORK</small>
            <h4>${escapeHtml(tile.name)}</h4>
          </div>
          <ul class="paper-deed-rows">
            <li><span>Harga Beli</span><span>${tile.price} TKN</span></li>
            <li><span>Sewa 1 / 2 / 3 / 4 Server</span><span>25 / 50 / 100 / 200 TKN</span></li>
          </ul>
        </div>
      `;
    }

    return `
      <div class="paper-deed">
        <div class="paper-deed-head" style="background:#374151;color:#ffffff">
          <small>INFRASTRUKTUR</small>
          <h4>${escapeHtml(tile.name)}</h4>
        </div>
        <ul class="paper-deed-rows">
          <li><span>Harga Beli</span><span>${tile.price} TKN</span></li>
          <li><span>Sewa 1 / 2 Infrastruktur</span><span>4x / 10x Dadu</span></li>
        </ul>
      </div>
    `;
  }

  let quizTickId = null;
  function startQuizCountdown(q, serverTime) {
    if (quizTickId) clearInterval(quizTickId);
    const offset = (serverTime || Date.now()) - Date.now();
    const total = q.timeLimitMs || 10000;
    const tick = () => {
      const bar = document.getElementById('quiz-timer-bar');
      const txt = document.getElementById('quiz-timer-text');
      if (!bar || !txt) { clearInterval(quizTickId); quizTickId = null; return; }
      const left = q.endsAt ? Math.max(0, q.endsAt - (Date.now() + offset)) : (q.remainingMs || total);
      bar.style.width = (left / total * 100) + '%';
      txt.textContent = q.endsAt ? Math.ceil(left / 1000) + ' dtk' : 'Dijeda';
      bar.parentElement.parentElement.classList.toggle('danger', q.endsAt && left <= 3000);
    };
    tick();
    quizTickId = setInterval(tick, 100);
  }

  function renderPlayTab(state, me) {
    const curr = state.players[state.turnIndex];
    const isMyTurn = state.status === 'playing' && curr && curr.id === me.id && !me.bankrupt;

    currentTurnLabel.textContent = curr ? curr.name : '-';
    actionZone.classList.toggle('my-turn-zone', isMyTurn);

    if (state.status === 'finished') {
      const winner = state.players.find(p => p.id === state.winnerId);
      actionZone.innerHTML = `
        <div class="action-title">Permainan Selesai</div>
        <div class="action-sub">Pemenang: <strong>${winner ? escapeHtml(winner.name) : '-'}</strong>.<br/>Lihat ranking akhir di layar TV.</div>
      `;
    } else if (state.paused) {
      actionZone.innerHTML = `
        <div class="action-title">Permainan Sedang Di-Pause</div>
        <div class="action-sub">Host sedang menjeda atau menyimpan permainan${state.activeSaveName ? ` (<b>${escapeHtml(state.activeSaveName)}</b>)` : ''}. Tunggu hingga Host menekan <strong>Lanjutkan</strong> di layar TV.</div>
      `;
    } else if (me.bankrupt) {
      actionZone.innerHTML = `
        <div class="action-title">${me.surrendered ? 'Kamu Telah Menyerah' : 'Token Habis (Bangkrut)'}</div>
        <div class="action-sub">Kamu sudah keluar dari permainan ronde ini. Tonton kelanjutannya di layar TV.</div>
      `;
    } else if (!isMyTurn) {
      actionZone.innerHTML = `
        <div class="action-title">Menunggu Giliran</div>
        <div class="action-sub">Sekarang giliran <strong>${curr ? escapeHtml(curr.name) : '-'}</strong>.<br/>Kamu bisa cek riwayat saldo di tab <strong>Mutasi</strong> atau properti milikmu di tab <strong>Aset</strong>.</div>
      `;
    } else {
      renderMyTurnActions(state, me);
    }

    const tile = state.tiles[me.position];
    if (tile && !(isMyTurn && state.phase === 'buy_decision')) {
      const prop = state.properties[tile.id];
      if (prop) {
        const owner = prop.ownerId ? state.players.find(p => p.id === prop.ownerId) : null;
        const lvl = prop.level === 5 ? 'Data Center' : (prop.level > 0 ? `${prop.level} Container` : 'Lahan Dasar');
        const statusLine = owner
          ? `Pemilik: ${escapeHtml(owner.name)} (${prop.mortgaged ? 'Digadai' : lvl})`
          : `Belum dimiliki · Harga ${tile.price} TKN`;
        currentTileCard.innerHTML = `
          <div class="mini-event-card" style="border-left-color:${state.colorGroups[tile.group]?.color || '#666'}">
            <div class="mini-event-title">Posisi: ${escapeHtml(tile.name)}</div>
            <div class="mini-event-text">${statusLine}</div>
          </div>
        `;
      } else {
        currentTileCard.innerHTML = `
          <div class="mini-event-card">
            <div class="mini-event-title">Posisi: ${escapeHtml(tile.name)}</div>
            <div class="mini-event-text">${escapeHtml(tile.description || '')}</div>
          </div>
        `;
      }
    } else {
      currentTileCard.innerHTML = '';
    }

    if (surrenderZone) {
      const canSurrender = state.status === 'playing' && !state.paused && !me.bankrupt;
      surrenderZone.classList.toggle('hidden', !canSurrender);
    }

    if (state.lastEvent) {
      lastEventMini.style.borderLeftColor = state.lastEvent.accent || '#666';
      lastEventMini.innerHTML = `
        <div class="mini-event-title">${escapeHtml(state.lastEvent.title)}</div>
        <div class="mini-event-text">${escapeHtml(state.lastEvent.subtitle)} — ${escapeHtml(state.lastEvent.detail)}</div>
      `;
    }
  }

  function renderMyTurnActions(state, me) {
    const phase = state.phase;

    if (phase === 'waiting_roll') {
      actionZone.innerHTML = `
        <div class="action-title">Giliran Kamu</div>
        <div class="action-sub">Tekan tombol di bawah untuk melempar 2 dadu di papan TV.</div>
        <button id="btn-roll" class="btn btn-block btn-roll-giant">ROLL DADU</button>
      `;
      document.getElementById('btn-roll').addEventListener('click', () => {
        haptic(60);
        emitAction('player:roll_dice');
      });
      return;
    }

    if (phase === 'in_jail_choice') {
      const quizUsed = me.jailQuizAttempts || 0;
      const quizLeft = Math.max(0, 3 - quizUsed);
      const quizAllowed = state.settings.enableQuiz && quizLeft > 0;

      actionZone.innerHTML = `
        <div class="action-title">Terjebak di Debug Room</div>
        <div class="action-sub">${
          quizLeft === 0 && state.settings.enableQuiz
            ? `Kesempatan Debug Quiz sudah habis (3/3). <strong>Wajib Roll Dadu</strong> (percobaan roll ${me.jailTurns + 1}/3) atau bayar Hotfix 300 TKN.`
            : `Percobaan roll dadu ke-${me.jailTurns + 1} dari 3. Pilih cara keluar:`
        }</div>
        <button id="btn-jail-roll" class="btn btn-primary btn-block btn-lg">Roll Cari Dadu Kembar</button>
        ${
          state.settings.enableQuiz
            ? (quizAllowed
                ? `<button id="btn-jail-quiz" class="btn btn-success btn-block">Jawab Debug Quiz (Gratis · Sisa ${quizLeft}/3)</button>`
                : `<button class="btn btn-ghost btn-block" disabled>Debug Quiz Habis (3/3) — Wajib Roll Dadu</button>`)
            : ''
        }
        <div class="action-grid-2">
          <button id="btn-jail-pay" class="btn btn-warn" ${me.tokens < 300 ? 'disabled' : ''}>Hotfix (300 TKN)</button>
          <button id="btn-jail-card" class="btn btn-secondary" ${me.jailFreeCards <= 0 ? 'disabled' : ''}>Shield (${me.jailFreeCards})</button>
        </div>
      `;
      document.getElementById('btn-jail-roll').addEventListener('click', () => emitAction('player:roll_dice'));
      const qBtn = document.getElementById('btn-jail-quiz');
      if (qBtn) qBtn.addEventListener('click', () => emitAction('player:start_quiz'));
      document.getElementById('btn-jail-pay').addEventListener('click', () =>
        openConfirmDialog({
          badge: 'KONFIRMASI HOTFIX',
          title: 'Bayar Hotfix Keluar Debug Room?',
          desc: 'Kamu akan langsung bebas dari Debug Room dan bisa melempar dadu pada giliran ini.',
          highlight: 'Biaya Hotfix: -300 TKN',
          okLabel: 'Ya, Bayar 300 TKN',
          okClass: 'btn-warn',
          onConfirm: () =>
            emitAction('player:pay_jail_fine', {}, () => showToast('Hotfix berhasil! Silakan roll dadu.', 'success'))
        })
      );
      document.getElementById('btn-jail-card').addEventListener('click', () =>
        emitAction('player:use_jail_card', {}, () => showToast('Shield dipakai! Silakan roll dadu.', 'success'))
      );
      return;
    }

    if (phase === 'quiz_active' && state.activeQuiz) {
      const q = state.activeQuiz;
      actionZone.innerHTML = `
        <div class="action-title">Debug Quiz (${q.attemptNumber || 1}/${q.maxAttempts || 3})</div>
        <div class="action-sub">Jawab dalam 10 detik. Waktu habis dianggap salah dan kesempatan berkurang 1.</div>
        <div class="quiz-timer" id="quiz-timer"><div class="quiz-timer-track"><div class="quiz-timer-bar" id="quiz-timer-bar"></div></div><span class="quiz-timer-text" id="quiz-timer-text"></span></div>
        <div class="quiz-question">${escapeHtml(q.question)}</div>
        <div class="quiz-options">
          ${q.options
            .map((opt, idx) => `<button class="btn quiz-opt-btn" data-ans="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`)
            .join('')}
        </div>
      `;
      startQuizCountdown(q, state.serverTime);
      actionZone.querySelectorAll('[data-ans]').forEach(btn => {
        btn.addEventListener('click', () => {
          emitAction('player:answer_quiz', { optionIndex: Number(btn.dataset.ans) }, res => {
            if (res.correct) {
              showToast('Benar! Kamu bebas dari Debug Room.', 'success');
            } else {
              const left = Math.max(0, (res.maxQuizAttempts || 3) - (res.quizAttempts || 0));
              showToast(
                left > 0
                  ? `Jawaban salah! Tetap di Debug Room (sisa quiz ${left}x).`
                  : 'Jawaban salah! Kesempatan quiz habis (3/3), giliran berikutnya wajib Roll Dadu.',
                'error'
              );
            }
          });
        });
      });
      return;
    }

    if (phase === 'buy_decision') {
      const tile = state.tiles[me.position];
      actionZone.innerHTML = `
        ${renderPaperDeed(state, tile)}
        <div class="action-grid-2">
          <button id="btn-buy" class="btn btn-success btn-lg">BELI (${tile.price} TKN)</button>
          <button id="btn-skip" class="btn btn-ghost btn-lg">Lewati</button>
        </div>
      `;
      document.getElementById('btn-buy').addEventListener('click', () =>
        emitAction('player:buy_property', {}, () => showToast(`Berhasil membeli ${tile.name}`, 'success'))
      );
      document.getElementById('btn-skip').addEventListener('click', () => emitAction('player:skip_property'));
      return;
    }

    if (phase === 'can_end_turn') {
      const inDebt = me.tokens < 0;
      const canAgain = state.canRollAgain && !me.inJail;
      const tile = state.tiles[me.position];
      const prop = tile ? state.properties[tile.id] : null;
      const onOwnProperty = Boolean(tile && tile.type === 'property' && prop && prop.ownerId === me.id);
      const justBoughtHere = Boolean(tile && state.boughtTileThisTurn === tile.id);
      const justUpgradedHere = Boolean(tile && state.upgradedTileThisTurn === tile.id);
      const groupColor = tile && tile.group ? (state.colorGroups[tile.group]?.color || '#171717') : '#171717';

      let ownUpgradeHtml = '';
      if (onOwnProperty && !inDebt) {
        if (justBoughtHere) {
          ownUpgradeHtml = `
            <div class="upgrade-inline-box">
              <div class="upgrade-inline-band" style="background:${groupColor}"></div>
              <div class="upgrade-inline-body">
                <div class="upgrade-inline-head">
                  <span class="upgrade-inline-name">${escapeHtml(tile.name)}</span>
                  <span class="upgrade-inline-lvl" style="background:#dcfce7;color:#16a34a">BARU DIBELI</span>
                </div>
                <div class="upgrade-inline-rent">Tanah berhasil diakuisisi! Kamu bisa mulai membangun <strong>Container</strong> di putaran berikutnya saat menginjak petak ini lagi.</div>
              </div>
            </div>
          `;
        } else if (justUpgradedHere) {
          const builtLabel = prop.level === 5 ? 'DATA CENTER' : `CONTAINER LV.${prop.level}`;
          ownUpgradeHtml = `
            <div class="upgrade-inline-box">
              <div class="upgrade-inline-band" style="background:${groupColor}"></div>
              <div class="upgrade-inline-body">
                <div class="upgrade-inline-head">
                  <span class="upgrade-inline-name">${escapeHtml(tile.name)}</span>
                  <span class="upgrade-inline-lvl" style="background:#dcfce7;color:#16a34a">${builtLabel}</span>
                </div>
                <div class="upgrade-inline-rent">Upgrade 1 tingkat selesai (sewa sekarang <strong>${tile.rent[prop.level]} TKN</strong>). Upgrade berikutnya tersedia saat menginjak petak ini lagi di putaran selanjutnya.</div>
              </div>
            </div>
          `;
        } else if (prop.mortgaged) {
          const redeemCost = Math.ceil(tile.mortgage * 1.1);
          ownUpgradeHtml = `
            <div class="upgrade-inline-box">
              <div class="upgrade-inline-band" style="background:${groupColor}"></div>
              <div class="upgrade-inline-body">
                <div class="upgrade-inline-head">
                  <span class="upgrade-inline-name">${escapeHtml(tile.name)}</span>
                  <span class="upgrade-inline-lvl" style="background:#fee2e2;color:#dc2626">DIGADAI</span>
                </div>
                <div class="upgrade-inline-rent">Tebus gadai dulu agar bisa bangun Container dan menerima sewa lagi.</div>
                <button id="btn-inline-redeem" class="btn btn-success btn-block" ${me.tokens < redeemCost ? 'disabled' : ''}>Tebus Gadai (-${redeemCost} TKN)</button>
              </div>
            </div>
          `;
        } else if (prop.level < 5) {
          const nextName = prop.level === 4 ? 'Data Center' : `Container Lv.${prop.level + 1}`;
          const currRent = prop.level === 0 ? tile.rent[0] : tile.rent[prop.level];
          const nextRent = tile.rent[prop.level + 1];
          const affordable = me.tokens >= tile.buildCost;
          ownUpgradeHtml = `
            <div class="upgrade-inline-box">
              <div class="upgrade-inline-band" style="background:${groupColor}"></div>
              <div class="upgrade-inline-body">
                <div class="upgrade-inline-head">
                  <span class="upgrade-inline-name">${escapeHtml(tile.name)}</span>
                  <span class="upgrade-inline-lvl">${prop.level === 0 ? 'Lahan Dasar' : `Container Lv.${prop.level}/4`}</span>
                </div>
                <div class="upgrade-inline-rent">Mendarat di tanah sendiri! Upgrade ke <strong>${nextName}</strong> — sewa naik dari ${currRent} ke <strong>${nextRent} TKN</strong>.</div>
                <button id="btn-inline-upgrade" class="btn btn-primary btn-block" ${affordable ? '' : 'disabled'}>
                  ${affordable ? `+ Bangun ${nextName} (${tile.buildCost} TKN)` : `Token tidak cukup (butuh ${tile.buildCost} TKN)`}
                </button>
              </div>
            </div>
          `;
        } else {
          ownUpgradeHtml = `
            <div class="upgrade-inline-box">
              <div class="upgrade-inline-band" style="background:${groupColor}"></div>
              <div class="upgrade-inline-body">
                <div class="upgrade-inline-head">
                  <span class="upgrade-inline-name">${escapeHtml(tile.name)}</span>
                  <span class="upgrade-inline-lvl" style="background:#dcfce7;color:#16a34a">DATA CENTER (MAKS)</span>
                </div>
                <div class="upgrade-inline-rent">Level maksimal! Sewa saat ini <strong>${tile.rent[5]} TKN</strong>.</div>
              </div>
            </div>
          `;
        }
      }

      const hasSellableAsset = state.tiles.some(t => {
        const pr = state.properties[t.id];
        return pr && pr.ownerId === me.id && (!pr.mortgaged || pr.level > 0);
      });

      actionZone.innerHTML = `
        <div class="action-title">${inDebt ? 'Saldo Token Minus' : (canAgain ? 'Dadu Kembar!' : 'Giliran Selesai')}</div>
        <div class="action-sub">${
          inDebt
            ? `Saldo kamu <strong>${me.tokens} TKN</strong> (butuh +${Math.abs(me.tokens)} TKN untuk menutup minus). Jual upgrade atau gadai properti agar tetap bisa lanjut bermain.`
            : (canAgain
                ? 'Kamu mendapat giliran lempar dadu sekali lagi!'
                : (onOwnProperty && !justBoughtHere && !justUpgradedHere
                    ? 'Upgrade Container langsung di bawah, atau akhiri giliran.'
                    : 'Tekan tombol di bawah untuk melanjutkan ke pemain berikutnya.'))
        }</div>
        ${ownUpgradeHtml}
        ${
          inDebt
            ? `${hasSellableAsset ? `<button id="btn-goto-assets" class="btn btn-primary btn-block btn-lg">Jual / Gadai Aset</button>` : ''}
               <button id="btn-bankrupt" class="btn ${hasSellableAsset ? 'btn-ghost' : 'btn-danger'} btn-block ${hasSellableAsset ? '' : 'btn-lg'}">Nyatakan Bangkrut</button>`
            : `<button id="btn-end-turn" class="btn ${canAgain ? 'btn-primary' : 'btn-success'} btn-block btn-lg">${
                canAgain ? 'Lanjut Roll Lagi' : 'Selesai Giliran'
              }</button>`
        }
      `;

      const gotoAssetsBtn = document.getElementById('btn-goto-assets');
      if (gotoAssetsBtn) {
        gotoAssetsBtn.addEventListener('click', () => switchTab('tab-assets'));
      }

      const inlineUpBtn = document.getElementById('btn-inline-upgrade');
      if (inlineUpBtn) {
        inlineUpBtn.addEventListener('click', () =>
          emitAction('player:upgrade_property', { tileId: tile.id }, () =>
            showToast(`Upgrade ${tile.name} berhasil dibangun!`, 'success')
          )
        );
      }
      const inlineRedeemBtn = document.getElementById('btn-inline-redeem');
      if (inlineRedeemBtn) {
        const redeemCost = Math.ceil(tile.mortgage * 1.1);
        inlineRedeemBtn.addEventListener('click', () =>
          openConfirmDialog({
            badge: 'IZIN TEBUS GADAI',
            badgeKind: 'good',
            title: `Tebus ${tile.name}?`,
            desc: 'Properti akan kembali aktif dan menghasilkan biaya sewa dari pemain lain.',
            highlight: `Biaya tebus: -${redeemCost} TKN`,
            okLabel: 'Ya, Tebus Sekarang',
            okClass: 'btn-success',
            onConfirm: () =>
              emitAction('player:toggle_mortgage', { tileId: tile.id, confirmed: true }, () =>
                showToast(`${tile.name} berhasil ditebus!`, 'success')
              )
          })
        );
      }
      const endBtn = document.getElementById('btn-end-turn');
      if (endBtn) endBtn.addEventListener('click', () => emitAction('player:end_turn'));
      const bBtn = document.getElementById('btn-bankrupt');
      if (bBtn) {
        bBtn.addEventListener('click', () => {
          openConfirmDialog({
            badge: 'PERINGATAN BANGKRUT',
            badgeKind: 'danger',
            title: 'Nyatakan Bangkrut?',
            desc: 'Seluruh properti milikmu akan dikembalikan ke bank dan kamu keluar dari ronde ini.',
            okLabel: 'Ya, Bangkrut',
            okClass: 'btn-danger',
            onConfirm: () => emitAction('player:bankrupt')
          });
        });
      }
    }
  }

  function renderBankTab(me) {
    const txs = me.transactions || [];
    let totalIn = 0;
    let totalOut = 0;
    for (const tx of txs) {
      if (tx.amount > 0) totalIn += tx.amount;
      else if (tx.amount < 0) totalOut += Math.abs(tx.amount);
    }

    bankTotalIn.textContent = `+${totalIn.toLocaleString('id-ID')} TKN`;
    bankTotalOut.textContent = `-${totalOut.toLocaleString('id-ID')} TKN`;
    txCountBadge.textContent = `${txs.length} Transaksi`;

    txList.innerHTML = txs.length
      ? txs
          .map(tx => `
            <div class="tx-row">
              <div>
                <div class="tx-label">${escapeHtml(tx.label)}</div>
                <div class="tx-time">${tx.time} · Sisa: ${tx.balance.toLocaleString('id-ID')} TKN</div>
              </div>
              <div class="tx-amt ${tx.amount >= 0 ? 'pos' : 'neg'}">
                ${tx.amount >= 0 ? '+' : ''}${tx.amount} TKN
              </div>
            </div>
          `)
          .join('')
      : '<div class="empty-state">Belum ada mutasi Token.</div>';
  }

  function renderAssetsTab(state, me) {
    const curr = state.players[state.turnIndex];
    const isMyTurn = state.status === 'playing' && !state.paused && curr && curr.id === me.id && !me.bankrupt;
    const canManage = !state.paused && (isMyTurn || me.tokens < 0);
    const ownedTiles = state.tiles.filter(t => state.properties[t.id]?.ownerId === me.id);
    const totalValue = ownedTiles.reduce((sum, t) => {
      const pr = state.properties[t.id];
      return sum + t.price + (t.buildCost ? pr.level * t.buildCost : 0);
    }, 0);

    assetsSummary.innerHTML = `
      <span>Total Aset: <strong style="color:#171717">${ownedTiles.length} Properti</strong></span>
      <span>Nilai: <strong style="color:#16a34a">${totalValue.toLocaleString('id-ID')} TKN</strong></span>
    `;

    if (ownedTiles.length === 0) {
      assetsList.innerHTML = '<div class="empty-state">Belum memiliki properti.</div>';
      return;
    }

    assetsList.innerHTML = ownedTiles
      .map(tile => {
        const pr = state.properties[tile.id];
        const groupInfo = state.colorGroups[tile.group];
        const standingHere = me.position === tile.id;
        const justBoughtHere = state.boughtTileThisTurn === tile.id;
        const justUpgradedHere = state.upgradedTileThisTurn === tile.id;
        const afterRoll = state.phase === 'can_end_turn';
        const canUpgrade =
          isMyTurn &&
          afterRoll &&
          tile.type === 'property' &&
          !pr.mortgaged &&
          pr.level < 5 &&
          standingHere &&
          !justBoughtHere &&
          !justUpgradedHere &&
          me.tokens >= tile.buildCost;

        let rentText = '';
        if (tile.type === 'property') {
          const r = tile.rent[pr.level] || tile.rent[0];
          rentText = `Sewa ${r} TKN`;
        } else if (tile.type === 'server') {
          rentText = `Server Network`;
        } else {
          rentText = `4x / 10x Dadu`;
        }

        const levelBadge = pr.mortgaged
          ? 'DIGADAI (NONAKTIF)'
          : tile.type === 'property'
            ? (pr.level === 5 ? 'Data Center (Maks)' : `Container Lv.${pr.level}/4`)
            : groupInfo?.name || '';

        const redeemCost = Math.ceil(tile.mortgage * 1.1);

        let hintText = '';
        if (!canManage) {
          hintText = 'Tunggu giliran kamu untuk mengelola aset.';
        } else if (tile.type === 'property' && !pr.mortgaged && pr.level < 5) {
          if (isMyTurn && !afterRoll && standingHere) {
            hintText = 'Lempar dadu dulu — tidak bisa upgrade sebelum menginjak kembali petak ini di giliranmu.';
          } else if (standingHere && justBoughtHere) {
            hintText = 'Baru dibeli giliran ini — Container bisa dibangun saat menginjak kembali di putaran berikutnya.';
          } else if (standingHere && justUpgradedHere) {
            hintText = 'Sudah upgrade 1 tingkat di giliran ini — lanjutkan upgrade saat menginjak petak ini lagi di putaran selanjutnya.';
          } else if (!standingHere) {
            hintText = `Injak kembali petak ${tile.name} di putaran berikutnya untuk bangun Container.`;
          } else if (me.tokens < tile.buildCost) {
            hintText = `Saldo belum cukup untuk upgrade (butuh ${tile.buildCost} TKN).`;
          }
        }

        return `
          <div class="asset-card ${pr.mortgaged ? 'mortgaged' : ''}">
            <div class="asset-band" style="background:${groupInfo?.color || '#555'}"></div>
            <div class="asset-body">
              <div class="asset-top">
                <div class="asset-name">${escapeHtml(tile.name)}${standingHere ? '<span class="here-tag">POSISI KAMU</span>' : ''}</div>
                <div class="asset-rent">${rentText}</div>
              </div>
              <div class="asset-meta">${levelBadge}</div>
              <div class="asset-actions">
                ${
                  tile.type === 'property' && !pr.mortgaged && pr.level < 5
                    ? `<button class="btn btn-primary btn-sm" data-upgrade="${tile.id}" ${canUpgrade ? '' : 'disabled'}>
                        + ${pr.level === 4 ? 'Data Center' : 'Container'} (${tile.buildCost} TKN)
                      </button>`
                    : ''
                }
                ${
                  tile.type === 'property' && pr.level > 0
                    ? `<button class="btn btn-warn btn-sm" data-downgrade="${tile.id}" ${canManage ? '' : 'disabled'}>Jual (+${Math.floor(tile.buildCost / 2)} TKN)</button>`
                    : ''
                }
                ${
                  pr.level === 0
                    ? `<button class="btn ${pr.mortgaged ? 'btn-success' : 'btn-ghost'} btn-sm" data-mortgage="${tile.id}" ${canManage ? '' : 'disabled'}>
                        ${pr.mortgaged ? `Tebus (-${redeemCost} TKN)` : `Gadai (+${tile.mortgage} TKN)`}
                      </button>`
                    : ''
                }
              </div>
              ${hintText ? `<div class="asset-hint">${escapeHtml(hintText)}</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    assetsList.querySelectorAll('[data-upgrade]').forEach(btn => {
      btn.addEventListener('click', () =>
        emitAction('player:upgrade_property', { tileId: Number(btn.dataset.upgrade) }, () =>
          showToast('Upgrade berhasil dibangun!', 'success')
        )
      );
    });
    assetsList.querySelectorAll('[data-downgrade]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = Number(btn.dataset.downgrade);
        const tile = state.tiles[tid];
        const refund = Math.floor(tile.buildCost / 2);
        openConfirmDialog({
          badge: 'KONFIRMASI JUAL UPGRADE',
          title: `Jual 1 Upgrade ${tile.name}?`,
          desc: 'Nilai sewa properti ini akan turun 1 tingkat dan kamu menerima pengembalian 50% biaya bangun.',
          highlight: `Token diterima: +${refund} TKN`,
          okLabel: 'Ya, Jual Upgrade',
          okClass: 'btn-warn',
          onConfirm: () =>
            emitAction('player:downgrade_property', { tileId: tid, confirmed: true }, () =>
              showToast(`Upgrade dijual (+${refund} TKN).`, 'info')
            )
        });
      });
    });
    assetsList.querySelectorAll('[data-mortgage]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = Number(btn.dataset.mortgage);
        const tile = state.tiles[tid];
        const pr = state.properties[tid];
        const redeemCost = Math.ceil(tile.mortgage * 1.1);

        if (!pr.mortgaged) {
          openConfirmDialog({
            badge: 'IZIN GADAI ASET',
            badgeKind: 'danger',
            title: `Gadaikan ${tile.name}?`,
            desc: 'Properti yang digadaikan tidak akan menghasilkan biaya sewa dari pemain lain sampai kamu menebusnya kembali (dengan bunga 10%).',
            highlight: `Diterima: +${tile.mortgage} TKN  ·  Tebus nanti: ${redeemCost} TKN`,
            okLabel: 'Ya, Gadai Aset',
            okClass: 'btn-danger',
            onConfirm: () =>
              emitAction('player:toggle_mortgage', { tileId: tid, confirmed: true }, () =>
                showToast(`${tile.name} digadaikan (+${tile.mortgage} TKN).`, 'info')
              )
          });
        } else {
          openConfirmDialog({
            badge: 'IZIN TEBUS GADAI',
            badgeKind: 'good',
            title: `Tebus ${tile.name}?`,
            desc: 'Status gadai akan dicabut dan properti kembali aktif menghasilkan sewa.',
            highlight: `Biaya tebus: -${redeemCost} TKN`,
            okLabel: 'Ya, Tebus Sekarang',
            okClass: 'btn-success',
            onConfirm: () =>
              emitAction('player:toggle_mortgage', { tileId: tid, confirmed: true }, () =>
                showToast(`${tile.name} berhasil ditebus!`, 'success')
              )
          });
        }
      });
    });
  }

  socket.on('connect', () => tryAutoReconnect());

  socket.on('game:state', state => {
    gameState = state;
    renderAll(state);
  });

  socket.on('game:loaded', ({ saveName } = {}) => {
    showToast(`Host memuat save "${saveName || 'Game Tersimpan'}".`, 'info');
    tryAutoReconnect();
  });

  socket.on('game:reset', () => {
    myPlayerId = null;
    localStorage.removeItem(STORAGE_KEY);
    showToast('Host mereset room ke Lobby.', 'info');
    renderJoinOrReclaim({ status: 'lobby' });
  });

  buildPickers();
})();
