(() => {
  const socket = io('/monopoli');

  // DOM Elements
  const notifyStack = document.getElementById('notify-stack');
  const lobbyScreen = document.getElementById('lobby-screen');
  const gameScreen = document.getElementById('game-screen');
  const lobbyQrCol = document.getElementById('lobby-qr-col');
  const qrModeLabel = document.getElementById('qr-mode-label');
  const lobbyQrPaper = document.getElementById('lobby-qr-paper');
  const lobbyQrImg = document.getElementById('lobby-qr-img');
  const lobbyQrPlaceholder = document.getElementById('lobby-qr-placeholder');
  const lobbyJoinUrl = document.getElementById('lobby-join-url');
  const lobbyUrlCaption = document.getElementById('lobby-url-caption');
  const lobbyNetPill = document.getElementById('lobby-net-pill');
  const btnCopyLobbyUrl = document.getElementById('btn-copy-lobby-url');
  const tunnelInputBox = document.getElementById('tunnel-input-box');
  const tunnelUrlInput = document.getElementById('tunnel-url-input');
  const btnApplyTunnel = document.getElementById('btn-apply-tunnel');
  const btnClearTunnel = document.getElementById('btn-clear-tunnel');
  const btnCopyTunnelCmd = document.getElementById('btn-copy-tunnel-cmd');
  const joinStepsList = document.getElementById('join-steps-list');
  const modalQrImg = document.getElementById('modal-qr-img');
  const modalJoinUrl = document.getElementById('modal-join-url');
  const modalNetPill = document.getElementById('modal-net-pill');
  const btnCopyModalUrl = document.getElementById('btn-copy-modal-url');
  const btnCopyPauseUrl = document.getElementById('btn-copy-pause-url');
  const adapterRow = document.getElementById('adapter-row');
  const adapterSelect = document.getElementById('adapter-select');

  const lobbyPlayerCount = document.getElementById('lobby-player-count');
  const lobbyPlayersList = document.getElementById('lobby-players-list');
  const lobbyHint = document.getElementById('lobby-hint');
  const btnAddBot = document.getElementById('btn-add-bot');
  const btnStartGame = document.getElementById('btn-start-game');
  const setStartingTokens = document.getElementById('set-starting-tokens');
  const setCoffeePot = document.getElementById('set-coffee-pot');
  const setEnableQuiz = document.getElementById('set-enable-quiz');
  const setEnableFate = document.getElementById('set-enable-fate');
  const setEnableCards = document.getElementById('set-enable-cards');
  const setFateMode = document.getElementById('set-fate-mode');
  const fateModeDesc = document.getElementById('fate-mode-desc');
  const customRulesDialog = document.getElementById('custom-rules-dialog');
  const FATES = window.FATE_EFFECTS || [];
  FATES.forEach(f => setFateMode.add(new Option(f.name, f.id)));
  document.getElementById('btn-custom-rules').addEventListener('click', () => customRulesDialog.showModal());
  const DEPLOY = window.DEPLOY_CARDS || { defs: [], tiers: {}, maxHand: 3 };
  const fateOverlay = document.getElementById('fate-overlay');
  const fateWheel = document.getElementById('fate-wheel');
  const fateTitle = document.getElementById('fate-title');
  const fateDesc = document.getElementById('fate-desc');
  const btnCloseFate = document.getElementById('btn-close-fate');
  const fateBadge = document.getElementById('fate-badge');
  const fateBadgeName = document.getElementById('fate-badge-name');
  const fateBadgeDesc = document.getElementById('fate-badge-desc');

  const boardEl = document.getElementById('monopoly-board');
  const pawnLayerEl = document.getElementById('pawn-layer');
  const turnCounterEl = document.getElementById('turn-counter');
  const coffeePotBox = document.getElementById('coffee-pot-box');
  const coffeePotValue = document.getElementById('coffee-pot-value');
  const activeTurnBanner = document.getElementById('active-turn-banner');
  const turnAvatarEl = document.getElementById('turn-avatar');
  const turnPlayerNameEl = document.getElementById('turn-player-name');
  const turnPhasePillEl = document.getElementById('turn-phase-pill');

  const diceStageEl = document.getElementById('dice-stage');
  const die1El = document.getElementById('die-1');
  const die2El = document.getElementById('die-2');
  const diceTotalEl = document.getElementById('dice-total');
  const diceSubEl = document.getElementById('dice-sub');

  const spotlightTitle = document.getElementById('spotlight-title');
  const spotlightDetail = document.getElementById('spotlight-detail');

  const hudPlayersEl = document.getElementById('hud-players');
  const hudMiniLogsEl = document.getElementById('hud-mini-logs');
  const hudPropertiesListEl = document.getElementById('hud-properties-list');
  const hudLogsEl = document.getElementById('hud-logs');

  // Title Deed Viewer
  const deedBackdrop = document.getElementById('deed-backdrop');
  const deedCardSlot = document.getElementById('deed-card-slot');
  const btnCloseDeed = document.getElementById('btn-close-deed');

  // Order Reveal Overlay (Undian Kartu Acak Urutan Main)
  const orderOverlay = document.getElementById('order-reveal-overlay');
  const orderRevealTitle = document.getElementById('order-reveal-title');
  const orderRevealSub = document.getElementById('order-reveal-sub');
  const orderCardsGrid = document.getElementById('order-cards-grid');
  const btnCloseOrder = document.getElementById('btn-close-order');

  // Pause & Multi-Save Elements
  const btnOpenSaves = document.getElementById('btn-open-saves');
  const lobbySaveCount = document.getElementById('lobby-save-count');
  const btnPauseRail = document.getElementById('btn-pause-rail');
  const btnPauseSidebar = document.getElementById('btn-pause-sidebar');
  const iconPause = document.getElementById('icon-pause');
  const iconPlay = document.getElementById('icon-play');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseTurnInfo = document.getElementById('pause-turn-info');
  const pauseActiveSaveNote = document.getElementById('pause-active-save-note');
  const inputSaveName = document.getElementById('input-save-name');
  const btnSaveNew = document.getElementById('btn-save-new');
  const btnSaveOverwrite = document.getElementById('btn-save-overwrite');
  const btnResumeGame = document.getElementById('btn-resume-game');
  const btnPauseOpenSaves = document.getElementById('btn-pause-open-saves');
  const btnPauseToLobby = document.getElementById('btn-pause-to-lobby');
  const pauseQrImg = document.getElementById('pause-qr-img');
  const pauseJoinUrl = document.getElementById('pause-join-url');
  const pausePlayersStatus = document.getElementById('pause-players-status');

  const savesModal = document.getElementById('saves-modal');
  const btnCloseSaves = document.getElementById('btn-close-saves');
  const savesListContainer = document.getElementById('saves-list-container');

  // Victory Modal
  const victoryModal = document.getElementById('victory-modal');
  const victoryWinnerText = document.getElementById('victory-winner-text');
  const victoryRankings = document.getElementById('victory-rankings');

  // 3D Card Reveal Overlay
  const cardOverlay = document.getElementById('card-reveal-overlay');
  const card3dInner = document.getElementById('card-3d-inner');
  const crPlayerBar = document.getElementById('card-reveal-player-bar');
  const crPlayerAvatar = document.getElementById('cr-player-avatar');
  const crPlayerText = document.getElementById('cr-player-text');
  const crBackIcon = document.getElementById('cr-back-icon');
  const crBackTitle = document.getElementById('cr-back-title');
  const crBackSub = document.getElementById('cr-back-sub');
  const crFrontDeck = document.getElementById('cr-front-deck');
  const crFrontSub = document.getElementById('cr-front-sub');
  const crFrontTitle = document.getElementById('cr-front-title');
  const crFrontDesc = document.getElementById('cr-front-desc');
  const crFrontEffect = document.getElementById('cr-front-effect');
  const crProgressFill = document.getElementById('cr-progress-fill');
  const btnCloseCard = document.getElementById('btn-close-card');

  const btnSoundLobby = document.getElementById('btn-sound-lobby');
  const btnSoundGame = document.getElementById('btn-sound-game');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');

  // State tracking
  let currentState = null;
  let boardBuilt = false;
  let lastDiceTimestamp = 0;
  let lastEventId = null;
  let lastMoveId = null;
  let lastCardEventId = null;
  let lastOrderRevealId = null;
  let isInitialSync = true;
  let soundEnabled = true;
  let audioCtx = null;
  let networkAddresses = [];
  let selectedAdapterIndex = 0;
  let activeTunnel = null;
  let activeNetMode = 'lan'; // 'lan' | 'online'
  let savedGames = [];

  // 3D Pawn tracking
  const pawnElements = new Map();
  const visualPositions = new Map();
  const animatingPlayers = new Set();
  let animationChain = Promise.resolve();
  let activeCardCloseResolver = null;
  let activeCardTimer = null;
  let activeOrderTimer = null;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  // ==================== CRISP INLINE SVG ICONS (TANPA EMOJI SPAM) ====================
  const TILE_SVGS = {
    go: `<svg viewBox="0 0 24 24" fill="none" stroke="#ED1B24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    jail: `<svg viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="1"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`,
    free_parking: `<svg viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2" stroke-linecap="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>`,
    go_to_jail: `<svg viewBox="0 0 24 24" fill="none" stroke="#ED1B24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    server: `<svg viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2"><rect x="2" y="3" width="20" height="7" rx="1"/><rect x="2" y="14" width="20" height="7" rx="1"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>`,
    wifi: `<svg viewBox="0 0 24 24" fill="none" stroke="#0072BB" stroke-width="2.1" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="#0072BB"/></svg>`,
    ups: `<svg viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    tax: `<svg viewBox="0 0 24 24" fill="none" stroke="#B91C1C" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 2 5 2 5 4.5a2.5 2.5 0 0 1-5 0"/><line x1="12" y1="5.5" x2="12" y2="7"/><line x1="12" y1="17" x2="12" y2="18.5"/></svg>`,
    community: `<svg viewBox="0 0 24 24" fill="none" stroke="#0072BB" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`
  };

  const LOGO_IDS = new Set([1,3,6,8,9,11,13,14,16,18,19,21,23,24,26,27,29,31,32,34,35,37]);
  function getTileGraphic(tile) {
    if (tile.type === 'chance' || tile.type === 'community') return '';
    if (tile.id === 39) return `<div class="tile-logo-wrap"><img class="tile-logo" src="/monopoli/img/bengkod-logo.png" alt="" draggable="false" /></div>`;
    if (LOGO_IDS.has(tile.id)) return `<div class="tile-logo-wrap"><img class="tile-logo" src="/monopoli/img/logos/${tile.id}.svg" alt="" draggable="false" /></div>`;
    if (tile.type === 'server') return `<div class="tile-svg-icon">${TILE_SVGS.server}</div>`;
    if (tile.type === 'utility') {
      return `<div class="tile-svg-icon">${tile.id === 12 ? TILE_SVGS.wifi : TILE_SVGS.ups}</div>`;
    }
    if (tile.type === 'tax') return `<div class="tile-svg-icon">${TILE_SVGS.tax}</div>`;
    if (TILE_SVGS[tile.type]) return `<div class="tile-svg-icon">${TILE_SVGS[tile.type]}</div>`;
    return '';
  }

  // ==================== SIDEBAR ICON RAIL TABS ====================
  document.querySelectorAll('.rail-btn[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.dataset.tab;
      document.querySelectorAll('.rail-btn[data-tab]').forEach(b => {
        b.dataset.selected = b === btn ? 'true' : 'false';
      });
      document.querySelectorAll('.side-panel').forEach(p => {
        p.classList.toggle('active', p.dataset.panel === idx);
      });
    });
  });

  // ==================== NON-INTRUSIVE SIDEBAR TOAST ====================
  function showNotifyPill(text, kind = 'info') {
    notifyStack.innerHTML = '';
    const pill = document.createElement('div');
    pill.className = `notify-pill ${kind}`;
    pill.textContent = text;
    notifyStack.appendChild(pill);
    setTimeout(() => {
      pill.classList.add('leaving');
      setTimeout(() => pill.remove(), 220);
    }, 2400);
  }

  const TIER_SHAPE = {
    blue: '<circle cx="12" cy="12" r="8"/>',
    purple: '<path d="M12 2l10 10-10 10L2 12z"/>',
    gold: '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>'
  };
  const tierSvg = tier => `<svg viewBox="0 0 24 24" aria-hidden="true">${TIER_SHAPE[tier] || ''}</svg>`;

  // Kartu yang baru dipakai tampil di tengah-atas layar beberapa detik agar semua pemain tahu.
  function showDeployReveal(ev) {
    const def = DEPLOY.defs.find(d => d.id === ev.cardId);
    const tier = DEPLOY.tiers[ev.tier] || {};
    const host = document.querySelector('.board-center') || notifyStack;
    host.querySelectorAll('.deploy-reveal').forEach(n => n.remove());
    const el = document.createElement('div');
    el.className = `deploy-reveal tier-${ev.tier || 'blue'}`;
    el.innerHTML = `
      <div class="deploy-reveal-top">${tierSvg(ev.tier)}<span>KARTU ${escapeHtml((tier.label || '').toUpperCase())}</span></div>
      <div class="deploy-reveal-name">${escapeHtml(def ? def.name : ev.title)}</div>
      <div class="deploy-reveal-who">${escapeHtml(ev.subtitle || '')}</div>
      <div class="deploy-reveal-desc">${escapeHtml(ev.detail || '')}</div>
    `;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 260);
    }, 4200);
  }

  function cardPips(cards) {
    if (!cards || !cards.length) return '';
    const label = `${cards.length} kartu: ${cards.map(c => (DEPLOY.tiers[c.tier] || {}).label).join(', ')}`;
    return `<span class="card-pips" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${cards.map(c => `<span class="card-pip tier-${c.tier}">${tierSvg(c.tier)}</span>`).join('')}</span>`;
  }

  // ==================== WEB AUDIO SFX ====================
  function playTone(freq, duration = 0.12, type = 'sine', vol = 0.14, delay = 0) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  function playSfx(kind) {
    if (!soundEnabled) return;
    if (kind === 'step') {
      playTone(460 + Math.random() * 120, 0.05, 'triangle', 0.09, 0);
    } else if (kind === 'dice') {
      playTone(320, 0.06, 'triangle', 0.12, 0);
      playTone(460, 0.06, 'triangle', 0.12, 0.07);
      playTone(620, 0.09, 'triangle', 0.14, 0.14);
    } else if (kind === 'card_whoosh') {
      playTone(260, 0.14, 'sine', 0.12, 0);
      playTone(390, 0.16, 'sine', 0.14, 0.09);
    } else if (kind === 'card_reveal') {
      playTone(523, 0.1, 'triangle', 0.14, 0);
      playTone(659, 0.12, 'triangle', 0.15, 0.08);
      playTone(880, 0.22, 'triangle', 0.16, 0.17);
    } else if (kind === 'buy' || kind === 'upgrade' || kind === 'good' || kind === 'quiz_pass' || kind === 'shield_block') {
      playTone(523, 0.1, 'sine', 0.14, 0);
      playTone(659, 0.1, 'sine', 0.14, 0.09);
      playTone(784, 0.18, 'sine', 0.16, 0.18);
    } else if (kind === 'jail' || kind === 'tax' || kind === 'bankrupt' || kind === 'quiz_fail') {
      playTone(300, 0.15, 'sawtooth', 0.1, 0);
      playTone(210, 0.22, 'sawtooth', 0.12, 0.14);
    } else if (kind === 'rent' || kind === 'transfer' || kind === 'trade') {
      playTone(440, 0.09, 'sine', 0.12, 0);
      playTone(587, 0.14, 'sine', 0.14, 0.08);
    } else if (kind === 'victory') {
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.16, i * 0.11));
    }
  }

  function updateSoundButtons() {
    btnSoundLobby.textContent = soundEnabled ? 'Sound: ON' : 'Sound: OFF';
    btnSoundGame.dataset.selected = soundEnabled ? 'true' : 'false';
    iconSoundOn.style.display = soundEnabled ? 'block' : 'none';
    iconSoundOff.style.display = soundEnabled ? 'none' : 'block';
  }
  btnSoundLobby.addEventListener('click', () => { soundEnabled = !soundEnabled; updateSoundButtons(); });
  btnSoundGame.addEventListener('click', () => { soundEnabled = !soundEnabled; updateSoundButtons(); });

  // Tiap kotak QR dibuat persis N piksel layar (termasuk skala Windows 125%/150%).
  // Dibulatkan ke bawah supaya QR tidak pernah keluar dari bingkainya.
  function fitQr(img) {
    const n = Number(img.dataset.modules);
    if (!n) return;
    img.style.width = '';
    img.style.height = '';
    const target = img.getBoundingClientRect().width;
    const dpr = window.devicePixelRatio || 1;
    const perModule = Math.floor(target * dpr / n);
    if (perModule < 1) return;
    const px = n * perModule / dpr;
    img.style.width = px + 'px';
    img.style.height = px + 'px';
  }
  window.addEventListener('resize', () => {
    document.querySelectorAll('img[data-modules]').forEach(fitQr);
  });
  // QR di tab samping / layar pause baru punya ukuran setelah tampil
  const qrObserver = new ResizeObserver(entries => entries.forEach(entry => fitQr(entry.target)));
  [lobbyQrImg, modalQrImg, pauseQrImg].forEach(img => img && qrObserver.observe(img));

  // ==================== NETWORK / QR CODE & ONLINE TUNNEL ====================
  const LAN_STEPS_HTML = `
    <li>Hubungkan HP &amp; Laptop ke Wi-Fi atau Hotspot yang sama.</li>
    <li>Scan QR di atas — HP otomatis jadi <b>Controller &amp; Token Bank</b>.</li>
    <li>Layar Laptop / TV menampilkan <b>Papan Utama</b> &amp; animasi.</li>
  `;
  const ONLINE_STEPS_HTML = `
    <li>Buka terminal baru, jalankan <code>npm run tunnel</code> lalu tempel link di atas.</li>
    <li>Klik <b>Salin</b> &amp; kirim link <code>/monopoli/play</code> ke grup <b>WA / Discord</b> teman.</li>
    <li><b>Share Screen</b> layar papan ini agar teman jauh bisa lihat papan &amp; dadu.</li>
  `;

  async function copyTextToClipboard(text, btnEl, toastMessage) {
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {}
    }

    if (copied) {
      if (btnEl) {
        const labelEl = btnEl.querySelector('span') || btnEl;
        const original = labelEl.dataset.origText || labelEl.textContent;
        labelEl.dataset.origText = original;
        labelEl.textContent = 'Tersalin!';
        btnEl.classList.add('copied');
        clearTimeout(btnEl._copyTimer);
        btnEl._copyTimer = setTimeout(() => {
          labelEl.textContent = original;
          btnEl.classList.remove('copied');
        }, 1600);
      }
      if (toastMessage) showNotifyPill(toastMessage, 'good');
    } else {
      showNotifyPill('Gagal menyalin otomatis. Salin manual dari kolom link.', 'warn');
    }
  }

  function getActiveDisplayNetwork() {
    const lanItem = networkAddresses[selectedAdapterIndex] || networkAddresses[0] || null;
    if (activeNetMode === 'online' && activeTunnel) {
      return { item: activeTunnel, isOnline: true, isPendingOnline: false };
    }
    if (activeNetMode === 'online' && !activeTunnel) {
      return { item: lanItem, isOnline: false, isPendingOnline: true };
    }
    return { item: lanItem, isOnline: false, isPendingOnline: false };
  }

  function renderNetworkUI() {
    const { item, isOnline, isPendingOnline } = getActiveDisplayNetwork();

    document.querySelectorAll('.net-mode-btn[data-net-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.netMode === activeNetMode);
    });

    if (lobbyQrCol) lobbyQrCol.classList.toggle('mode-online', activeNetMode === 'online');
    if (tunnelInputBox) tunnelInputBox.classList.toggle('hidden', activeNetMode !== 'online');
    if (btnClearTunnel) btnClearTunnel.classList.toggle('hidden', !activeTunnel);
    if (qrModeLabel) {
      qrModeLabel.textContent = activeNetMode === 'online' ? 'JOIN VIA ONLINE TUNNEL' : 'JOIN VIA LOCAL NETWORK';
    }
    if (joinStepsList) {
      joinStepsList.innerHTML = activeNetMode === 'online' ? ONLINE_STEPS_HTML : LAN_STEPS_HTML;
    }
    if (adapterRow) {
      adapterRow.style.display = activeNetMode === 'lan' && networkAddresses.length > 1 ? 'flex' : 'none';
    }

    if (lobbyQrPaper) lobbyQrPaper.classList.toggle('is-pending', isPendingOnline);
    if (lobbyQrPlaceholder) lobbyQrPlaceholder.classList.toggle('hidden', !isPendingOnline);

    if (item && item.qrDataUrl) {
      lobbyQrImg.src = item.qrDataUrl;
      lobbyQrImg.dataset.modules = item.qrModules || '';
      fitQr(lobbyQrImg);
    }

    if (isPendingOnline) {
      lobbyUrlCaption.textContent = 'Link Online (belum diatur)';
      lobbyJoinUrl.textContent = 'Tempel link Cloudflare di atas lalu klik Pakai';
      lobbyNetPill.textContent = 'MENUNGGU';
      lobbyNetPill.className = 'net-status-pill lan';
      if (btnCopyLobbyUrl) btnCopyLobbyUrl.disabled = true;
    } else if (item) {
      lobbyUrlCaption.textContent = isOnline
        ? 'Link Online HP (Kirim ke WA / Discord)'
        : 'Alamat Browser HP (1 Wi-Fi / Hotspot)';
      lobbyJoinUrl.textContent = item.url;
      lobbyNetPill.textContent = isOnline ? 'ONLINE' : 'LOKAL';
      lobbyNetPill.className = `net-status-pill ${isOnline ? 'online' : 'lan'}`;
      if (btnCopyLobbyUrl) btnCopyLobbyUrl.disabled = false;
    }

    // Sidebar Tab 3 & Pause Overlay selalu pakai link aktif (Online jika sudah diset, selain itu LAN)
    const activeTarget = activeTunnel || networkAddresses[selectedAdapterIndex] || networkAddresses[0] || null;
    const targetIsOnline = Boolean(activeTunnel && activeTarget === activeTunnel);
    if (activeTarget) {
      if (modalQrImg) { modalQrImg.src = activeTarget.qrDataUrl; modalQrImg.dataset.modules = activeTarget.qrModules || ''; fitQr(modalQrImg); }
      if (modalJoinUrl) modalJoinUrl.textContent = activeTarget.url;
      if (modalNetPill) {
        modalNetPill.textContent = targetIsOnline ? 'ONLINE TUNNEL' : 'LOKAL LAN';
        modalNetPill.className = `net-status-pill ${targetIsOnline ? 'online' : 'lan'}`;
      }
      if (pauseQrImg) { pauseQrImg.src = activeTarget.qrDataUrl; pauseQrImg.dataset.modules = activeTarget.qrModules || ''; fitQr(pauseQrImg); }
      if (pauseJoinUrl) pauseJoinUrl.textContent = activeTarget.url;
    }
  }

  async function loadNetworkInfo() {
    try {
      const res = await fetch('/monopoli/api/network-info');
      const data = await res.json();
      networkAddresses = data.addresses || [];
      selectedAdapterIndex = 0;
      if (networkAddresses.length > 1) {
        adapterSelect.innerHTML = networkAddresses
          .map((a, idx) => `<option value="${idx}">${a.name} (${a.ip})</option>`)
          .join('');
      }
      if (data.tunnel) {
        activeTunnel = data.tunnel;
        activeNetMode = 'online';
        if (tunnelUrlInput) tunnelUrlInput.value = data.tunnel.baseUrl || data.tunnel.url;
      }
      renderNetworkUI();
    } catch (e) {
      lobbyJoinUrl.textContent = window.location.origin + '/monopoli/play';
    }
  }

  async function applyTunnelUrl(rawUrl) {
    if (btnApplyTunnel) btnApplyTunnel.disabled = true;
    try {
      const res = await fetch('/monopoli/api/network-info/tunnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showNotifyPill(data.error || 'Link tunnel tidak valid.', 'error');
        return;
      }
      activeTunnel = data.tunnel || null;
      if (activeTunnel) {
        activeNetMode = 'online';
        if (tunnelUrlInput) tunnelUrlInput.value = activeTunnel.baseUrl || activeTunnel.url;
        showNotifyPill('QR Online aktif! Klik Salin untuk kirim ke WA / Discord.', 'good');
      } else {
        if (tunnelUrlInput) tunnelUrlInput.value = '';
        showNotifyPill('Link tunnel direset. Kembali ke mode LAN.', 'info');
      }
      renderNetworkUI();
    } catch (_) {
      showNotifyPill('Gagal terhubung ke server. Pastikan npm start sudah direstart.', 'error');
    } finally {
      if (btnApplyTunnel) btnApplyTunnel.disabled = false;
    }
  }

  document.querySelectorAll('.net-mode-btn[data-net-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeNetMode = btn.dataset.netMode;
      renderNetworkUI();
      if (activeNetMode === 'online' && !activeTunnel && tunnelUrlInput) {
        tunnelUrlInput.focus();
      }
    });
  });

  if (btnApplyTunnel && tunnelUrlInput) {
    btnApplyTunnel.addEventListener('click', () => {
      const val = tunnelUrlInput.value.trim();
      if (!val) {
        showNotifyPill('Tempel link dari Cloudflare / ngrok dulu ya.', 'warn');
        tunnelUrlInput.focus();
        return;
      }
      applyTunnelUrl(val);
    });
    tunnelUrlInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        btnApplyTunnel.click();
      }
    });
  }

  if (btnClearTunnel) {
    btnClearTunnel.addEventListener('click', () => applyTunnelUrl(''));
  }

  if (btnCopyTunnelCmd) {
    btnCopyTunnelCmd.addEventListener('click', () => {
      copyTextToClipboard('npm run tunnel', btnCopyTunnelCmd, 'Perintah "npm run tunnel" disalin!');
    });
  }

  if (btnCopyLobbyUrl) {
    btnCopyLobbyUrl.addEventListener('click', () => {
      const { item, isOnline, isPendingOnline } = getActiveDisplayNetwork();
      if (isPendingOnline || !item) return;
      copyTextToClipboard(
        item.url,
        btnCopyLobbyUrl,
        isOnline ? 'Link online siap ditempel ke WA / Discord!' : 'Alamat LAN disalin!'
      );
    });
  }

  if (btnCopyModalUrl) {
    btnCopyModalUrl.addEventListener('click', () => {
      const url = modalJoinUrl ? modalJoinUrl.textContent.trim() : '';
      if (url) copyTextToClipboard(url, btnCopyModalUrl, 'Link join disalin!');
    });
  }

  if (btnCopyPauseUrl) {
    btnCopyPauseUrl.addEventListener('click', () => {
      const url = pauseJoinUrl ? pauseJoinUrl.textContent.trim() : '';
      if (url) copyTextToClipboard(url, btnCopyPauseUrl, 'Link reconnect disalin!');
    });
  }

  socket.on('network:tunnel_updated', tunnelInfo => {
    activeTunnel = tunnelInfo || null;
    if (activeTunnel) {
      activeNetMode = 'online';
      if (tunnelUrlInput) tunnelUrlInput.value = activeTunnel.baseUrl || activeTunnel.url;
    } else if (tunnelUrlInput) {
      tunnelUrlInput.value = '';
    }
    renderNetworkUI();
  });

  adapterSelect.addEventListener('change', () => {
    selectedAdapterIndex = Number(adapterSelect.value) || 0;
    renderNetworkUI();
  });

  // ==================== TITLE DEED (STREET CARD) VIEWER ====================
  function isLightColor(hex) {
    const c = (hex || '').replace('#', '');
    if (c.length !== 6) return false;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 165;
  }

  function openTitleDeed(tileId) {
    if (!currentState) return;
    const tile = currentState.tiles[tileId];
    if (!tile || (tile.type !== 'property' && tile.type !== 'server' && tile.type !== 'utility')) return;

    const prop = currentState.properties[tileId];
    const owner = prop && prop.ownerId ? currentState.players.find(p => p.id === prop.ownerId) : null;
    const groupInfo = currentState.colorGroups[tile.group];

    let html = '';
    if (tile.type === 'property') {
      const bg = groupInfo?.color || '#333';
      const fg = isLightColor(bg) ? '#141414' : '#ffffff';
      html = `
        <div class="street-card">
          <div class="street-card-head" style="background:${bg};color:${fg}">
            <small>TITLE DEED · ${escapeHtml(groupInfo?.name || '')}</small>
            <h3>${escapeHtml(tile.name)}</h3>
          </div>
          <ol class="street-card-list">
            <li><span>Sewa Dasar</span><span>${tile.rent[0]} TKN</span></li>
            <li><span>Sewa Full Set</span><span>${tile.rent[0] * 2} TKN</span></li>
            <li><span>1 Container</span><span>${tile.rent[1]} TKN</span></li>
            <li><span>2 Container</span><span>${tile.rent[2]} TKN</span></li>
            <li><span>3 Container</span><span>${tile.rent[3]} TKN</span></li>
            <li><span>4 Container</span><span>${tile.rent[4]} TKN</span></li>
            <li><span>Data Center</span><span>${tile.rent[5]} TKN</span></li>
          </ol>
          <hr />
          <ol class="street-card-list">
            <li><span>Biaya Container</span><span>${tile.buildCost} TKN</span></li>
            <li><span>Nilai Gadai</span><span>${tile.mortgage} TKN</span></li>
          </ol>
          <hr />
          <div class="street-card-footer">
            <span>HARGA BELI</span>
            <span>${tile.price} TKN</span>
          </div>
          <div class="street-card-owner">
            ${owner ? `Pemilik: ${escapeHtml(owner.name)}${prop.mortgaged ? ' (DIGADAI)' : ''}` : 'Belum Dimiliki (Tersedia)'}
          </div>
        </div>
      `;
    } else if (tile.type === 'server') {
      html = `
        <div class="street-card">
          <div class="street-card-head clear">
            <div style="width:40px;height:40px;margin:0 auto 6px">${TILE_SVGS.server}</div>
            <small>SERVER NETWORK</small>
            <h3>${escapeHtml(tile.name)}</h3>
          </div>
          <ol class="street-card-list">
            <li><span>1 Server Dimiliki</span><span>${tile.rent[0]} TKN</span></li>
            <li><span>2 Server Dimiliki</span><span>${tile.rent[1]} TKN</span></li>
            <li><span>3 Server Dimiliki</span><span>${tile.rent[2]} TKN</span></li>
            <li><span>4 Server Dimiliki</span><span>${tile.rent[3]} TKN</span></li>
          </ol>
          <hr />
          <ol class="street-card-list">
            <li><span>Nilai Gadai</span><span>${tile.mortgage} TKN</span></li>
          </ol>
          <hr />
          <div class="street-card-footer">
            <span>HARGA BELI</span>
            <span>${tile.price} TKN</span>
          </div>
          <div class="street-card-owner">
            ${owner ? `Pemilik: ${escapeHtml(owner.name)}${prop.mortgaged ? ' (DIGADAI)' : ''}` : 'Belum Dimiliki (Tersedia)'}
          </div>
        </div>
      `;
    } else {
      const svg = tile.id === 12 ? TILE_SVGS.wifi : TILE_SVGS.ups;
      html = `
        <div class="street-card">
          <div class="street-card-head clear">
            <div style="width:40px;height:40px;margin:0 auto 6px">${svg}</div>
            <small>INFRASTRUKTUR</small>
            <h3>${escapeHtml(tile.name)}</h3>
          </div>
          <p style="font-size:13.5px;line-height:1.5;padding:6px 4px 12px;text-align:center;">
            Jika memiliki 1 Infrastruktur, biaya akses adalah <b>4x angka dadu</b>.<br/><br/>
            Jika memiliki keduanya, biaya akses adalah <b>10x angka dadu</b>.
          </p>
          <hr />
          <ol class="street-card-list">
            <li><span>Nilai Gadai</span><span>${tile.mortgage} TKN</span></li>
          </ol>
          <hr />
          <div class="street-card-footer">
            <span>HARGA BELI</span>
            <span>${tile.price} TKN</span>
          </div>
          <div class="street-card-owner">
            ${owner ? `Pemilik: ${escapeHtml(owner.name)}${prop.mortgaged ? ' (DIGADAI)' : ''}` : 'Belum Dimiliki (Tersedia)'}
          </div>
        </div>
      `;
    }

    deedCardSlot.innerHTML = html;
    deedBackdrop.classList.remove('hidden');
  }

  function closeTitleDeed() {
    deedBackdrop.classList.add('hidden');
  }
  btnCloseDeed.addEventListener('click', closeTitleDeed);
  deedBackdrop.addEventListener('click', e => {
    if (e.target === deedBackdrop) closeTitleDeed();
  });

  // ==================== POSISI 40 PETAK PADA GRID 11x11 ====================
  function getTileGridPosition(id) {
    if (id === 0) return { col: 11, row: 11, side: 'corner corner-br' };
    if (id >= 1 && id <= 9) return { col: 11 - id, row: 11, side: 'side-bottom' };
    if (id === 10) return { col: 1, row: 11, side: 'corner corner-bl' };
    if (id >= 11 && id <= 19) return { col: 1, row: 11 - (id - 10), side: 'side-left' };
    if (id === 20) return { col: 1, row: 1, side: 'corner corner-tl' };
    if (id >= 21 && id <= 29) return { col: 1 + (id - 20), row: 1, side: 'side-top' };
    if (id === 30) return { col: 11, row: 1, side: 'corner corner-tr' };
    return { col: 11, row: 1 + (id - 30), side: 'side-right' };
  }

  function buildBoardDom(tiles, colorGroups) {
    if (boardBuilt) return;
    const centerEl = boardEl.querySelector('.board-center');
    for (const tile of tiles) {
      const pos = getTileGridPosition(tile.id);
      const el = document.createElement('div');
      el.className = `tile ${pos.side} tile-${tile.type}`;
      el.id = `tile-${tile.id}`;
      el.style.gridColumn = pos.col;
      el.style.gridRow = pos.row;
      el.title = `${tile.name}${tile.price ? ` (${tile.price} TKN)` : ''}`;

      const hasBand = tile.type === 'property';
      const bandColor = hasBand ? (colorGroups[tile.group]?.color || '#666') : '';

      let priceText = '';
      if (tile.price) priceText = `${tile.price} TKN`;
      else if (tile.type === 'tax') priceText = `-${tile.amount} TKN`;
      else if (tile.type === 'go') priceText = '+200 TKN';

      el.innerHTML = `
        <div class="tile-inner">
          ${hasBand ? `<div class="tile-band" style="background:${bandColor}" id="band-${tile.id}"></div>` : ''}
          <div class="tile-body">
            <div class="tile-name">${(tile.type === 'chance' || tile.type === 'community') ? tile.name : tile.shortName}</div>
            ${getTileGraphic(tile)}
            ${priceText ? `<div class="tile-price" id="price-${tile.id}">${priceText}</div>` : ''}
          </div>
        </div>
      `;

      if (tile.type === 'property' || tile.type === 'server' || tile.type === 'utility') {
        el.addEventListener('click', () => openTitleDeed(tile.id));
      }

      boardEl.insertBefore(el, centerEl);
    }
    boardBuilt = true;
  }

  // ==================== 3D PAWN SYSTEM (GERAK & LOMPAT) ====================
  const CLUSTER_OFFSETS = [
    [0, 0],
    [-11, -8],
    [11, -8],
    [-11, 10],
    [11, 10],
    [0, 14]
  ];

  function ensurePawnElements(state) {
    const aliveIds = new Set(state.players.filter(p => !p.bankrupt).map(p => p.id));

    for (const [pid, el] of pawnElements.entries()) {
      if (!aliveIds.has(pid)) {
        el.remove();
        pawnElements.delete(pid);
        visualPositions.delete(pid);
      }
    }

    const curr = state.players[state.turnIndex];

    for (const p of state.players) {
      if (p.bankrupt) continue;
      let el = pawnElements.get(p.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'pawn-3d';
        el.id = `pawn-${p.id}`;
        el.style.setProperty('--pawn-color', p.color);
        el.innerHTML = `
          <div class="pawn-3d-label">${escapeHtml(p.name)}</div>
          <div class="pawn-3d-ring"></div>
          <div class="pawn-3d-shadow"></div>
          <div class="pawn-3d-figure">
            <div class="pawn-shield-aura"></div>
            <div class="pawn-3d-head">
              ${p.avatar}
              <span class="pawn-shield-badge" title="Shield Bebas Debug"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg></span>
            </div>
            <div class="pawn-3d-stem"></div>
            <div class="pawn-3d-base"></div>
          </div>
        `;
        pawnLayerEl.appendChild(el);
        pawnElements.set(p.id, el);
        visualPositions.set(p.id, p.position);
      }

      el.classList.toggle('is-current', Boolean(curr && curr.id === p.id));
      el.classList.toggle('has-shield', p.jailFreeCards > 0);
    }
  }

  function getTileCenterCoords(tileId) {
    const tileEl = document.getElementById(`tile-${tileId}`);
    if (!tileEl) return { x: 0, y: 0 };
    return {
      x: tileEl.offsetLeft + tileEl.offsetWidth / 2,
      y: tileEl.offsetTop + tileEl.offsetHeight / 2
    };
  }

  function layoutPawnsAtCurrentVisualPositions(instant = false) {
    const groups = new Map();
    for (const [pid, tileId] of visualPositions.entries()) {
      if (!groups.has(tileId)) groups.set(tileId, []);
      groups.get(tileId).push(pid);
    }

    for (const [tileId, pids] of groups.entries()) {
      const center = getTileCenterCoords(tileId);
      const count = pids.length;

      pids.forEach((pid, idx) => {
        const el = pawnElements.get(pid);
        if (!el) return;

        let ox = 0;
        let oy = 0;
        if (count === 2) {
          ox = idx === 0 ? -11 : 11;
          oy = idx === 0 ? -5 : 6;
        } else if (count >= 3) {
          const offset = CLUSTER_OFFSETS[idx % CLUSTER_OFFSETS.length];
          ox = offset[0];
          oy = offset[1];
        }

        if (instant) {
          const prev = el.style.transition;
          el.style.transition = 'none';
          el.style.left = `${center.x + ox}px`;
          el.style.top = `${center.y + oy}px`;
          void el.offsetWidth;
          el.style.transition = prev;
        } else {
          el.style.left = `${center.x + ox}px`;
          el.style.top = `${center.y + oy}px`;
        }
      });
    }
  }

  function flashTileTrail(tileId) {
    const tileEl = document.getElementById(`tile-${tileId}`);
    if (!tileEl) return;
    tileEl.classList.add('step-trail');
    setTimeout(() => tileEl.classList.remove('step-trail'), 260);
  }

  async function animateSegments(playerId, segments) {
    const el = pawnElements.get(playerId);
    if (!el || !segments || segments.length === 0) return;

    animatingPlayers.add(playerId);
    el.classList.add('is-moving');

    for (const seg of segments) {
      if (seg.mode === 'teleport') {
        visualPositions.set(playerId, seg.to);
        el.classList.remove('hopping');
        el.classList.add('flying');
        layoutPawnsAtCurrentVisualPositions(false);
        playSfx('jail');
        await sleep(650);
        el.classList.remove('flying');
        flashTileTrail(seg.to);
        continue;
      }

      const dir = seg.mode === 'backward' ? -1 : 1;
      const steps = [];
      let cursor = seg.from;
      let guard = 0;
      while (cursor !== seg.to && guard < 42) {
        cursor = (cursor + dir + 40) % 40;
        steps.push(cursor);
        guard += 1;
      }

      const stepDelay = steps.length > 14 ? 95 : 175;

      for (const nextTile of steps) {
        visualPositions.set(playerId, nextTile);
        el.classList.remove('hopping');
        void el.offsetWidth;
        el.classList.add('hopping');
        layoutPawnsAtCurrentVisualPositions(false);
        flashTileTrail(nextTile);
        playSfx('step');
        await sleep(stepDelay);
      }
      el.classList.remove('hopping');
    }

    el.classList.remove('is-moving');
    animatingPlayers.delete(playerId);
    layoutPawnsAtCurrentVisualPositions(false);
  }

  // ==================== 3D CARD FLIP REVEAL OVERLAY ====================
  function pickBadgeClass(card) {
    if (!card) return 'special';
    if (card.action === 'gain' || card.action === 'collect_each' || card.action === 'jail_free') return 'positive';
    if (card.action === 'pay_pot' || card.action === 'jail' || card.action === 'pay_each' || card.action === 'repairs') return 'negative';
    return 'special';
  }

  function closeCardReveal() {
    clearTimeout(activeCardTimer);
    activeCardTimer = null;
    cardOverlay.classList.add('hidden');
    card3dInner.classList.remove('entered', 'flipped');
    if (activeCardCloseResolver) {
      const resolve = activeCardCloseResolver;
      activeCardCloseResolver = null;
      resolve();
    }
  }

  btnCloseCard.addEventListener('click', closeCardReveal);
  cardOverlay.addEventListener('click', e => {
    if (e.target === cardOverlay || e.target.classList.contains('card-reveal-backdrop')) {
      closeCardReveal();
    }
  });
  // ==================== ANIMASI KARTU ACAK PENENTU URUTAN MAIN ====================
  function closeOrderReveal() {
    clearTimeout(activeOrderTimer);
    activeOrderTimer = null;
    orderOverlay.classList.add('hidden');
  }
  btnCloseOrder.addEventListener('click', closeOrderReveal);
  orderOverlay.addEventListener('click', e => {
    if (e.target === orderOverlay || e.target.classList.contains('card-reveal-backdrop')) {
      closeOrderReveal();
    }
  });

  // ==================== WHEEL OF FATE ====================
  let closeFateResolver = null;

  function closeFateWheel() {
    fateOverlay.classList.add('hidden');
    if (closeFateResolver) {
      const resolve = closeFateResolver;
      closeFateResolver = null;
      resolve();
    }
  }
  btnCloseFate.addEventListener('click', closeFateWheel);

  // Selesai saat overlay ditutup, otomatis maupun manual
  function showFateWheel(reveal) {
    closeFateWheel();
    const wheel = reveal?.wheel || [];
    const fate = reveal?.fate;
    if (!fate || wheel.length === 0) return Promise.resolve();

    const slice = 360 / wheel.length;
    const winner = Math.max(0, wheel.findIndex(f => f.id === fate.id));
    fateWheel.style.background = `conic-gradient(${wheel
      .map((f, i) => `${f.accent} ${i * slice}deg ${(i + 1) * slice}deg`)
      .join(', ')})`;
    fateWheel.innerHTML = wheel
      .map((f, i) => `<span class="fate-label" style="transform:rotate(${(i + 0.5) * slice - 90}deg)">${escapeHtml(f.name)}</span>`)
      .join('');
    fateWheel.style.transition = 'none';
    fateWheel.style.transform = 'rotate(0deg)';
    fateTitle.textContent = 'Memutar roda...';
    fateDesc.textContent = 'Efek ini berlaku untuk semua pemain.';
    fateOverlay.style.removeProperty('--fate-accent');
    fateOverlay.classList.remove('hidden');
    void fateWheel.offsetWidth;

    // 5 putaran penuh, lalu berhenti tepat di bawah penunjuk
    fateWheel.style.transition = 'transform 4s cubic-bezier(0.15, 0.7, 0.1, 1)';
    fateWheel.style.transform = `rotate(${360 * 5 - (winner + 0.5) * slice}deg)`;
    playSfx('card_whoosh');

    return new Promise(resolve => {
      closeFateResolver = resolve;
      const isStale = () => closeFateResolver !== resolve;
      setTimeout(() => {
        if (isStale()) return;
        fateOverlay.style.setProperty('--fate-accent', fate.accent);
        fateTitle.textContent = fate.name;
        fateDesc.textContent = fate.desc;
        playSfx('victory');
        setTimeout(() => {
          if (!isStale()) closeFateWheel();
        }, 3000);
      }, 4100);
    });
  }

  async function showTurnOrderReveal(orderReveal) {
    if (!orderReveal || !orderReveal.order || orderReveal.order.length === 0) return;
    closeOrderReveal();

    const list = orderReveal.order;
    const firstPlayer = list[0];

    // Tampilkan kartu dalam urutan visual teracak dulu sebelum dibalik supaya makin seru!
    const displayCards = [...list].sort(() => Math.random() - 0.5);

    orderOverlay.classList.remove('hidden');
    orderRevealTitle.textContent = 'Mengocok Kartu Urutan Main...';
    orderRevealSub.textContent = 'Menentukan siapa yang akan melempar dadu pertama kali';

    orderCardsGrid.innerHTML = displayCards
      .map((item, idx) => `
        <div class="order-card-slot shuffling ${item.rank === 1 ? 'is-first' : ''}" data-order-idx="${idx}" data-rank="${item.rank}">
          <div class="order-card-inner">
            <div class="order-face order-face-back">
              <div class="order-back-frame">
                <div class="order-back-q">?</div>
                <div class="order-back-txt">BENGKOD DECK</div>
              </div>
            </div>
            <div class="order-face order-face-front">
              <span class="order-rank-pill">${item.rank === 1 ? '#1 MAIN DULUAN' : `GILIRAN #${item.rank}`}</span>
              <div class="order-avatar" style="background:${item.color}">${item.avatar}</div>
              <div class="order-name">${escapeHtml(item.name)}</div>
              <div class="order-role">${item.rank === 1 ? 'FIRST PLAYER' : (item.isBot ? 'BOT AI' : 'PLAYER')}</div>
            </div>
          </div>
        </div>
      `)
      .join('');

    // Fase 1: Efek suara kocok kartu (1.25 detik)
    for (let i = 0; i < 5; i++) {
      if (orderOverlay.classList.contains('hidden')) return;
      playSfx('step');
      await sleep(230);
    }

    const slots = Array.from(orderCardsGrid.querySelectorAll('.order-card-slot'));
    slots.forEach(s => s.classList.remove('shuffling'));
    await sleep(160);

    // Fase 2: Balik kartu 3D satu per satu (kartu #1 dibuka terakhir untuk efek tegang!)
    const revealSequence = [
      ...slots.filter(s => Number(s.dataset.rank) !== 1),
      ...slots.filter(s => Number(s.dataset.rank) === 1)
    ];

    orderRevealTitle.textContent = 'Membuka Kartu...';
    for (const slot of revealSequence) {
      if (orderOverlay.classList.contains('hidden')) return;
      slot.classList.add('flipped');
      if (Number(slot.dataset.rank) === 1) {
        playSfx('victory');
        orderRevealTitle.textContent = `${firstPlayer.name} Main Duluan!`;
        orderRevealSub.textContent = `Urutan lengkap: ${list.map(p => `#${p.rank} ${p.name}`).join('  →  ')}`;
      } else {
        playSfx('card_whoosh');
      }
      await sleep(480);
    }

    // Fase 3: Tutup otomatis setelah semua sempat membaca urutan
    activeOrderTimer = setTimeout(() => closeOrderReveal(), 2500);
  }

  window.addEventListener('keydown', e => {
    if (!fateOverlay.classList.contains('hidden') && (e.code === 'Space' || e.code === 'Escape')) {
      e.preventDefault();
      closeFateWheel();
    } else if (!orderOverlay.classList.contains('hidden') && (e.code === 'Space' || e.code === 'Escape')) {
      e.preventDefault();
      closeOrderReveal();
    } else if (!cardOverlay.classList.contains('hidden') && (e.code === 'Space' || e.code === 'Escape')) {
      e.preventDefault();
      closeCardReveal();
    } else if (!deedBackdrop.classList.contains('hidden') && e.code === 'Escape') {
      closeTitleDeed();
    }
  });

  function showCardReveal(cardEvent) {
    return new Promise(async resolve => {
      closeCardReveal();
      closeTitleDeed();
      activeCardCloseResolver = resolve;

      const isChance = cardEvent.deckType === 'chance';
      cardOverlay.classList.remove('hidden', 'deck-chance', 'deck-community');
      cardOverlay.classList.add(isChance ? 'deck-chance' : 'deck-community');

      crPlayerAvatar.style.background = cardEvent.playerColor || '#0075ff';
      crPlayerAvatar.textContent = cardEvent.playerAvatar || '';
      crPlayerText.textContent = `${cardEvent.playerName} menarik ${isChance ? 'Kartu Kesempatan' : 'Kartu Dana Umum'}`;

      crBackIcon.textContent = isChance ? '?' : 'B';
      crBackTitle.textContent = isChance ? 'RUNTIME EVENT' : 'BENGKOD EVENT';
      crBackSub.textContent = isChance ? 'KARTU KESEMPATAN' : 'KARTU DANA UMUM';

      crFrontDeck.textContent = isChance ? 'RUNTIME EVENT' : 'BENGKOD EVENT';
      crFrontSub.textContent = isChance ? 'KESEMPATAN' : 'DANA UMUM';
      crFrontTitle.textContent = cardEvent.card.title;
      crFrontDesc.textContent = cardEvent.card.text;
      crFrontEffect.textContent = (cardEvent.effectBadge || 'EVENT').replace(/[^\x20-\x7E\u00A0-\u024F+\-⚡]/g, '').trim() || cardEvent.effectBadge;
      crFrontEffect.className = `cr-effect-stamp ${pickBadgeClass(cardEvent.card)}`;

      card3dInner.classList.remove('entered', 'flipped');
      crProgressFill.style.transition = 'none';
      crProgressFill.style.transform = 'scaleX(1)';
      void card3dInner.offsetWidth;

      playSfx('card_whoosh');
      card3dInner.classList.add('entered');

      await sleep(500);
      if (cardOverlay.classList.contains('hidden')) return;

      card3dInner.classList.add('flipped');
      playSfx('card_reveal');

      const DISPLAY_MS = 5200;
      crProgressFill.style.transition = `transform ${DISPLAY_MS}ms linear`;
      void crProgressFill.offsetWidth;
      crProgressFill.style.transform = 'scaleX(0)';

      activeCardTimer = setTimeout(() => closeCardReveal(), DISPLAY_MS);
    });
  }

  // ==================== RENDER DADU ====================
  const PIP_MAP = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  function renderDie(el, value) {
    const activePips = new Set(PIP_MAP[value] || [4]);
    el.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      if (activePips.has(i)) {
        cell.className = value === 1 ? 'pip red-pip' : 'pip';
      }
      el.appendChild(cell);
    }
  }

  // ==================== RENDER LOBBY ====================
  function renderLobby(state) {
    lobbyPlayerCount.textContent = `${state.players.length} / 6`;
    lobbyPlayersList.innerHTML = '';

    for (let i = 0; i < 6; i++) {
      const p = state.players[i];
      const row = document.createElement('div');
      if (p) {
        row.className = 'lobby-row';
        const tagClass = p.isBot ? 'bot' : (p.connected ? '' : 'off');
        const starSvg = p.lucky
          ? '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
        row.innerHTML = `
          <div class="lobby-swatch" style="background:${p.color}">${p.avatar}</div>
          <div class="lobby-row-info">
            <div class="lobby-row-name">${escapeHtml(p.name)}</div>
            <div class="lobby-row-tag ${tagClass}">${p.isBot ? 'Bot AI' : (p.connected ? 'Terhubung' : 'Offline')}</div>
          </div>
          <div class="lobby-row-actions">
            <button class="lobby-star ${p.lucky ? 'active' : ''}" data-star-id="${p.id}" title="${p.lucky ? 'Hoki 80% Aktif' : 'Aktifkan Hoki 80%'}">${starSvg}</button>
            <button class="lobby-kick" data-id="${p.id}" title="Keluarkan">✕</button>
          </div>
        `;
      } else {
        row.className = 'lobby-row empty';
        row.innerHTML = `
          <div class="lobby-empty-num">${i + 1}</div>
          <div class="lobby-row-info">
            <div style="font-weight:600;color:#5f5f5f;font-size:13.5px">Slot #${i + 1}</div>
            <div style="font-size:12px;color:#6b6b6b">Menunggu pemain scan QR...</div>
          </div>
        `;
      }
      lobbyPlayersList.appendChild(row);
    }

    lobbyPlayersList.querySelectorAll('.lobby-star').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        let responded = false;
        const pid = btn.dataset.starId;
        socket.emit('host:toggle_luck', { playerId: pid }, res => {
          responded = true;
          if (res && !res.ok) showNotifyPill(res.error, 'error');
        });
        setTimeout(() => {
          if (!responded) {
            showNotifyPill('Server perlu di-restart (Ctrl+C lalu npm start) agar fitur bintang aktif.', 'warn');
          }
        }, 700);
      });
    });

    lobbyPlayersList.querySelectorAll('.lobby-kick').forEach(btn => {
      btn.addEventListener('click', () => {
        socket.emit('host:remove_player', { playerId: btn.dataset.id });
      });
    });

    if (document.activeElement !== setStartingTokens) {
      setStartingTokens.value = String(state.settings.startingTokens);
    }
    document.querySelectorAll('.preset-chip').forEach(chip => {
      chip.classList.toggle('active', Number(chip.dataset.tokenPreset) === state.settings.startingTokens);
    });
    setCoffeePot.checked = state.settings.freeParkingPot;
    setEnableQuiz.checked = state.settings.enableQuiz;
    setEnableFate.checked = state.settings.enableFate;
    setEnableCards.checked = state.settings.enableCards !== false;
    setFateMode.value = state.settings.enableFate ? 'random' : (state.settings.fateChoice || '');
    fateModeDesc.textContent = state.settings.enableFate
      ? 'Efek diacak oleh Wheel of Fate.'
      : (FATES.find(f => f.id === state.settings.fateChoice)?.desc || 'Kalau tidak dipilih, pakai aturan normal.');

    const canStart = state.players.length >= 2;
    btnStartGame.disabled = !canStart;
    btnAddBot.disabled = state.players.length >= 6;
    lobbyHint.textContent = canStart
      ? `${state.players.length} pemain siap di meja. Klik Mulai Permainan.`
      : 'Minimal 2 pemain (atau tambah Bot AI) untuk mulai.';
  }

  // ==================== RENDER GAME BOARD ====================
  const PHASE_LABELS = {
    waiting_roll: 'Menunggu Roll Dadu',
    in_jail_choice: 'Pilihan Keluar Debug Room',
    quiz_active: 'Menjawab Debug Quiz...',
    buy_decision: 'Memilih Beli / Lewati',
    can_end_turn: 'Selesai Giliran / Kelola Aset'
  };

  function renderGame(state) {
    buildBoardDom(state.tiles, state.colorGroups);

    const curr = state.players[state.turnIndex];
    turnCounterEl.textContent = `TURN #${state.turnNumber}`;
    coffeePotBox.style.display = state.settings.freeParkingPot ? 'flex' : 'none';
    coffeePotValue.textContent = `${state.coffeePot.toLocaleString('id-ID')} TKN`;

    fateBadge.classList.toggle('hidden', !state.fate);
    if (state.fate) {
      fateBadge.style.borderLeftColor = state.fate.accent;
      fateBadgeName.textContent = state.fate.name;
      fateBadgeDesc.textContent = state.fate.desc;
    }

    if (curr) {
      activeTurnBanner.style.borderLeftColor = curr.color;
      turnAvatarEl.style.background = curr.color;
      turnAvatarEl.classList.toggle('has-shield', curr.jailFreeCards > 0);
      turnAvatarEl.innerHTML = `${curr.avatar}${curr.jailFreeCards > 0 ? '<span class="avatar-shield-pin"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg></span>' : ''}`;
      turnPlayerNameEl.textContent = curr.name;
      turnPhasePillEl.textContent = PHASE_LABELS[state.phase] || state.phase;
    }

    // Trigger Animasi Kartu Acak Urutan Main saat game baru dimulai
    if (state.turnOrderReveal && state.turnOrderReveal.id !== lastOrderRevealId) {
      lastOrderRevealId = state.turnOrderReveal.id;
      const reveal = state.turnOrderReveal;
      showFateWheel(reveal).then(() => {
        // Batalkan jika sementara itu host sudah reset atau memulai game lain
        if (lastOrderRevealId === reveal.id) showTurnOrderReveal(reveal);
      });
    }

    // Dadu
    if (state.lastDice) {
      const isNewRoll = state.lastDice.rolledAt !== lastDiceTimestamp;
      if (isNewRoll) {
        lastDiceTimestamp = state.lastDice.rolledAt;
        playSfx('dice');
        diceStageEl.classList.remove('popping');
        void diceStageEl.offsetWidth;
        diceStageEl.classList.add('popping');
      }
      const ld = state.lastDice;
      renderDie(die1El, ld.d1);
      die2El.style.display = ld.single ? 'none' : '';
      if (!ld.single) renderDie(die2El, ld.d2);
      const modText = ld.mod ? (ld.mod > 0 ? ` +${ld.mod}` : ` ${ld.mod}`) : '';
      diceTotalEl.textContent = `TOTAL ${ld.total}${ld.isDouble ? ' · KEMBAR!' : ''}`;
      diceSubEl.textContent = ld.single
        ? `1 dadu: ${ld.d1}${modText}`
        : `Dadu ${ld.d1} + ${ld.d2}${modText}`;
    } else {
      renderDie(die1El, 1);
      die2El.style.display = '';
      renderDie(die2El, 6);
      diceTotalEl.textContent = 'SIAP LEMPAR DADU';
      diceSubEl.textContent = 'Gunakan HP pemain aktif untuk roll';
    }

    // Event Spotlight & Floating Notification Pill
    if (state.lastEvent && state.lastEvent.id !== lastEventId) {
      lastEventId = state.lastEvent.id;
      spotlightTitle.textContent = state.lastEvent.title;
      spotlightDetail.textContent = `${state.lastEvent.subtitle} — ${state.lastEvent.detail}`;

      if (state.lastEvent.type === 'deploy_card') {
        playSfx('card_reveal');
        showDeployReveal(state.lastEvent);
      } else if (state.lastEvent.type !== 'card') {
        playSfx(state.lastEvent.type);
      }
    }

    // Update 40 Petak (Ownership Stripe, House/Hotel, Mortgage)
    const playerMap = new Map(state.players.map(p => [p.id, p]));
    for (const tile of state.tiles) {
      const tileEl = document.getElementById(`tile-${tile.id}`);
      if (!tileEl) continue;

      const isActiveTile = curr && !curr.bankrupt && curr.position === tile.id;
      tileEl.classList.toggle('active-tile', Boolean(isActiveTile));

      const prop = state.properties[tile.id];
      const labelEl = document.getElementById(`price-${tile.id}`);
      if (labelEl) {
        labelEl.textContent = tile.type === 'tax'
          ? `-${tile.amount} TKN`
          : tile.type === 'go' ? `+${state.rules.goBonus} TKN` : `${tile.price} TKN`;
      }
      const oldStripe = tileEl.querySelector('.tile-owner-stripe');
      if (oldStripe) oldStripe.remove();
      const oldStamp = tileEl.querySelector('.mortgage-stamp');
      if (oldStamp) oldStamp.remove();

      const bandEl = document.getElementById(`band-${tile.id}`);
      if (bandEl) bandEl.innerHTML = '';

      if (prop) {
        tileEl.classList.toggle('mortgaged', Boolean(prop.mortgaged));
        if (prop.ownerId) {
          const owner = playerMap.get(prop.ownerId);
          if (owner) {
            const stripe = document.createElement('div');
            stripe.className = 'tile-owner-stripe';
            stripe.style.background = owner.color;
            tileEl.appendChild(stripe);
          }
        }
        if (prop.mortgaged) {
          const stamp = document.createElement('div');
          stamp.className = 'mortgage-stamp';
          stamp.textContent = 'GADAI';
          const inner = tileEl.querySelector('.tile-inner') || tileEl;
          inner.appendChild(stamp);
        }
        if (bandEl && prop.level > 0) {
          if (prop.level === 5) {
            bandEl.innerHTML = `<span class="dc-badge" title="Data Center (Maks)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="18" height="7" rx="1"/><rect x="3" y="14" width="18" height="7" rx="1"/></svg>DC</span>`;
          } else {
            const cubes = Array.from({ length: prop.level }, () => `<span class="container-cube"></span>`).join('');
            bandEl.innerHTML = `<span class="build-cluster" title="${prop.level} Container">${cubes}<span class="level-tag">C${prop.level}</span></span>`;
          }
        }

        // Perbarui label harga/sewa langsung pada petak agar kenaikan sewa terlihat di papan
        const priceEl = document.getElementById(`price-${tile.id}`);
        if (priceEl && tile.type === 'property') {
          priceEl.classList.remove('rent-container', 'rent-dc');
          if (prop.ownerId && !prop.mortgaged && prop.level > 0) {
            const liveRent = tile.rent[prop.level] || tile.rent[0];
            priceEl.textContent = `${liveRent} TKN`;
            priceEl.classList.add(prop.level === 5 ? 'rent-dc' : 'rent-container');
          } else {
            priceEl.textContent = `${tile.price} TKN`;
          }
        }
      }
    }

    // 3D Pawns + Movement & Card Animation Chain
    ensurePawnElements(state);

    const hasNewMove = state.lastMove && state.lastMove.id !== lastMoveId;
    const hasNewCard = state.lastCardEvent && state.lastCardEvent.id !== lastCardEventId;

    if (hasNewMove || hasNewCard) {
      const movePayload = hasNewMove ? state.lastMove : null;
      const cardPayload = hasNewCard ? state.lastCardEvent : null;
      if (hasNewMove) lastMoveId = state.lastMove.id;
      if (hasNewCard) lastCardEventId = state.lastCardEvent.id;

      for (const p of state.players) {
        if (!p.bankrupt && (!movePayload || p.id !== movePayload.playerId) && !animatingPlayers.has(p.id)) {
          visualPositions.set(p.id, p.position);
        }
      }
      layoutPawnsAtCurrentVisualPositions(false);

      animationChain = animationChain.then(async () => {
        if (movePayload) {
          const preSegments = movePayload.segments.filter(s => !s.afterCard);
          const postSegments = movePayload.segments.filter(s => s.afterCard);

          if (preSegments.length > 0) {
            visualPositions.set(movePayload.playerId, preSegments[0].from);
            layoutPawnsAtCurrentVisualPositions(true);
            await sleep(40);
            await animateSegments(movePayload.playerId, preSegments);
          }

          if (cardPayload) {
            await sleep(160);
            await showCardReveal(cardPayload);
          }

          if (postSegments.length > 0) {
            await sleep(120);
            await animateSegments(movePayload.playerId, postSegments);
          }
        } else if (cardPayload) {
          await showCardReveal(cardPayload);
        }

        if (currentState) {
          for (const p of currentState.players) {
            if (!p.bankrupt && !animatingPlayers.has(p.id)) {
              visualPositions.set(p.id, p.position);
            }
          }
          layoutPawnsAtCurrentVisualPositions(false);
        }
      });
    } else {
      for (const p of state.players) {
        if (!p.bankrupt && !animatingPlayers.has(p.id)) {
          visualPositions.set(p.id, p.position);
        }
      }
      requestAnimationFrame(() => layoutPawnsAtCurrentVisualPositions(true));
    }

    // Sidebar Tab 0: Players List (gaya itaylayzer)
    hudPlayersEl.innerHTML = state.players
      .map((p, idx) => {
        const isTurn = idx === state.turnIndex && !p.bankrupt;
        const propCount = Object.values(state.properties).filter(pr => pr.ownerId === p.id).length;
        const tileName = state.tiles[p.position]?.shortName || '-';
        const hasShield = p.jailFreeCards > 0 && !p.bankrupt;
        const shieldSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>';
        return `
          <div class="player-row ${isTurn ? 'is-turn' : ''} ${p.bankrupt ? 'is-bankrupt' : ''}">
            <div class="player-dot ${hasShield ? 'has-shield' : ''}" style="background:${p.color}">${p.avatar}${hasShield ? `<span class="avatar-shield-pin" title="Shield Bebas Debug">${shieldSvg}</span>` : ''}</div>
            <div class="player-row-main">
              <div class="player-row-name">
                <span>${escapeHtml(p.name)}</span>
              </div>
              <div class="player-row-loc">
                <span>${tileName}</span>
                ${hasShield ? `<span class="tag-mini shield" title="Kartu Bebas Debug Aktif">${shieldSvg}×${p.jailFreeCards}</span>` : ''}
                ${p.bankrupt ? '' : cardPips(p.cards)}
                ${p.rentMult > 1 && !p.bankrupt ? `<span class="tag-mini">SEWA ×${p.rentMult}</span>` : ''}
                ${p.isBot ? '<span class="tag-mini">AI</span>' : ''}
                ${p.inJail && !p.bankrupt ? '<span class="tag-mini jail">DEBUG</span>' : ''}
                ${!p.isBot && !p.connected ? '<span class="tag-mini">OFF</span>' : ''}
              </div>
            </div>
            <span class="stat-chip tokens ${p.tokens < 0 ? 'negative' : ''}">${p.bankrupt ? 'OUT' : `${p.tokens.toLocaleString('id-ID')}`}</span>
            <span class="stat-chip props" title="Jumlah Properti">${propCount}</span>
          </div>
        `;
      })
      .join('');

    // Mini Logs di Tab 0
    hudMiniLogsEl.innerHTML = state.logs
      .slice(0, 5)
      .map(l => `<div class="mini-log-line">[${l.time}] ${escapeHtml(l.text)}</div>`)
      .join('');

    // Sidebar Tab 1: Properties Directory
    const ownableTiles = state.tiles.filter(t => t.type === 'property' || t.type === 'server' || t.type === 'utility');
    hudPropertiesListEl.innerHTML = ownableTiles
      .map(t => {
        const pr = state.properties[t.id];
        const owner = pr && pr.ownerId ? playerMap.get(pr.ownerId) : null;
        const barColor = state.colorGroups[t.group]?.color || '#666';
        const lvlTxt = pr && pr.level === 5 ? ' · DC' : (pr && pr.level > 0 ? ` · C${pr.level}` : '');
        return `
          <div class="prop-nav-row" data-deed-id="${t.id}">
            <span class="prop-color-bar" style="background:${barColor}"></span>
            <span class="prop-nav-name">${escapeHtml(t.name)}</span>
            <span class="prop-nav-owner" style="${owner ? `color:${owner.color}` : ''}">${owner ? `${escapeHtml(owner.name)}${lvlTxt}` : `${t.price} TKN`}</span>
          </div>
        `;
      })
      .join('');

    hudPropertiesListEl.querySelectorAll('[data-deed-id]').forEach(row => {
      row.addEventListener('click', () => openTitleDeed(Number(row.dataset.deedId)));
    });

    // Sidebar Tab 2: Full History
    hudLogsEl.innerHTML = state.logs
      .slice(0, 50)
      .map(l => `<div class="history-item"><span class="history-time">[${l.time}]</span><span>${escapeHtml(l.text)}</span></div>`)
      .join('');

    // Pause Overlay & Rail State
    const isPaused = state.status === 'playing' && Boolean(state.paused);
    if (btnPauseRail) btnPauseRail.dataset.selected = isPaused ? 'true' : 'false';
    if (iconPause) iconPause.style.display = isPaused ? 'none' : 'block';
    if (iconPlay) iconPlay.style.display = isPaused ? 'block' : 'none';

    if (isPaused) {
      pauseOverlay.classList.remove('hidden');
      pauseTurnInfo.textContent = `TURN #${state.turnNumber}`;
      if (state.activeSaveId && state.activeSaveName) {
        pauseActiveSaveNote.textContent = `Save aktif: "${state.activeSaveName}". Kamu bisa menimpa save ini atau simpan sebagai file baru.`;
        btnSaveOverwrite.classList.remove('hidden');
        btnSaveOverwrite.textContent = `Timpa "${state.activeSaveName}"`;
        if (!inputSaveName.value && document.activeElement !== inputSaveName) {
          inputSaveName.value = state.activeSaveName;
        }
      } else {
        pauseActiveSaveNote.textContent = 'Semua tombol pemain & Bot AI sedang dibekukan. Simpan game ke file JSON lokal agar bisa dilanjutkan kapan saja.';
        btnSaveOverwrite.classList.add('hidden');
      }

      pausePlayersStatus.innerHTML = state.players
        .map(p => {
          const stClass = p.isBot ? 'bot' : (p.connected ? '' : 'wait');
          const stText = p.bankrupt ? (p.surrendered ? 'Menyerah' : 'Bangkrut') : (p.isBot ? 'Bot AI' : (p.connected ? 'Terhubung' : 'Menunggu HP'));
          return `
            <div class="pause-p-row">
              <div class="player-dot" style="background:${p.color}">${p.avatar}</div>
              <span class="pause-p-name">${escapeHtml(p.name)}</span>
              <span class="pause-p-state ${stClass}">${stText}</span>
            </div>
          `;
        })
        .join('');
    } else {
      pauseOverlay.classList.add('hidden');
    }

    // Victory Modal
    if (state.status === 'finished') {
      const winner = state.players.find(p => p.id === state.winnerId);
      victoryWinnerText.textContent = winner
        ? `${winner.name} Memenangkan Monopoli Bengkod!`
        : 'Permainan Selesai';
      victoryRankings.innerHTML = (state.rankings || [])
        .map((r, i) => `
          <div class="rank-row">
            <div class="rank-num">#${i + 1}</div>
            <div class="player-dot" style="background:${r.color}">${r.avatar}</div>
            <div class="rank-info">
              <div style="font-weight:700">${escapeHtml(r.name)} ${r.bankrupt ? (r.surrendered ? '(Menyerah)' : '(Bangkrut)') : ''}</div>
              <div style="font-size:12px;color:#525252">Saldo: ${r.tokens} TKN · ${r.propertyCount} Properti</div>
            </div>
            <div class="rank-worth">${r.netWorth.toLocaleString('id-ID')} TKN</div>
          </div>
        `)
        .join('');
      victoryModal.classList.remove('hidden');
    } else {
      victoryModal.classList.add('hidden');
    }
  }

  window.addEventListener('resize', () => {
    if (currentState && currentState.status !== 'lobby') {
      layoutPawnsAtCurrentVisualPositions(true);
    }
  });

  // ==================== SOCKET & HOST CONTROLS ====================
  socket.on('connect', () => {
    socket.emit('board:register');
  });

  socket.on('game:state', state => {
    currentState = state;
    if (isInitialSync) {
      isInitialSync = false;
      if (state.status !== 'lobby') {
        lastMoveId = state.lastMove ? state.lastMove.id : null;
        lastCardEventId = state.lastCardEvent ? state.lastCardEvent.id : null;
        lastOrderRevealId = state.turnOrderReveal ? state.turnOrderReveal.id : null;
      }
    }
    if (state.status === 'lobby') {
      lobbyScreen.classList.add('active');
      gameScreen.classList.remove('active');
      victoryModal.classList.add('hidden');
      pauseOverlay.classList.add('hidden');
      closeCardReveal();
      closeOrderReveal();
      closeFateWheel();
      closeTitleDeed();
      for (const el of pawnElements.values()) el.remove();
      pawnElements.clear();
      visualPositions.clear();
      lastMoveId = null;
      lastCardEventId = null;
      lastOrderRevealId = null;
      renderLobby(state);
    } else {
      lobbyScreen.classList.remove('active');
      gameScreen.classList.add('active');
      renderGame(state);
    }
  });

  btnAddBot.addEventListener('click', () => socket.emit('host:add_bot'));

  // Dropdown Pilihan Map di Lobby
  const mapDropdown = document.getElementById('map-dropdown');
  const btnMapTrigger = document.getElementById('btn-map-trigger');
  const mapDropdownPanel = document.getElementById('map-dropdown-panel');

  function setMapDropdownOpen(open) {
    if (!mapDropdownPanel || !btnMapTrigger) return;
    mapDropdownPanel.classList.toggle('hidden', !open);
    btnMapTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (btnMapTrigger) {
    btnMapTrigger.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = !mapDropdownPanel.classList.contains('hidden');
      setMapDropdownOpen(!isOpen);
    });
  }

  document.addEventListener('click', e => {
    if (mapDropdown && !mapDropdown.contains(e.target)) {
      setMapDropdownOpen(false);
    }
  });

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' && mapDropdownPanel && !mapDropdownPanel.classList.contains('hidden')) {
      setMapDropdownOpen(false);
    }
  });

  document.querySelectorAll('.map-card').forEach(card => {
    card.addEventListener('click', () => {
      const mapId = card.dataset.map;
      if (mapId === 'classic') {
        setMapDropdownOpen(false);
      } else if (mapId === 'mega-10') {
        showNotifyPill('Map 2 - 10 Pemain belum rilis.', 'warn');
      } else if (mapId === 'mystery') {
        showNotifyPill('Map baru sedang dalam proses pengerjaan (On Going).', 'info');
      }
    });
  });

  btnStartGame.addEventListener('click', () => {
    socket.emit('host:start_game', null, res => {
      if (res && !res.ok) showNotifyPill(res.error, 'error');
    });
  });

  let settingsDebounce = null;
  function pushSettings(clampInput = false) {
    let raw = Math.floor(Number(setStartingTokens.value));
    if (!Number.isFinite(raw)) raw = 1500;
    const clamped = Math.min(5000, Math.max(100, raw));
    if (clampInput) setStartingTokens.value = String(clamped);

    socket.emit('host:update_settings', {
      startingTokens: clamped,
      freeParkingPot: setCoffeePot.checked,
      enableQuiz: setEnableQuiz.checked,
      enableFate: setEnableFate.checked,
      enableCards: setEnableCards.checked,
      fateChoice: setEnableFate.checked || setFateMode.value === 'random' ? null : setFateMode.value || null
    });
  }

  setStartingTokens.addEventListener('input', () => {
    clearTimeout(settingsDebounce);
    settingsDebounce = setTimeout(() => pushSettings(false), 250);
  });
  setStartingTokens.addEventListener('change', () => pushSettings(true));
  setStartingTokens.addEventListener('blur', () => pushSettings(true));

  document.querySelectorAll('.preset-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      setStartingTokens.value = chip.dataset.tokenPreset;
      pushSettings(true);
    });
  });

  setCoffeePot.addEventListener('change', () => pushSettings(false));
  setEnableQuiz.addEventListener('change', () => pushSettings(false));
  setEnableFate.addEventListener('change', () => {
    setFateMode.value = setEnableFate.checked ? 'random' : '';
    pushSettings(false);
  });
  setEnableCards.addEventListener('change', () => pushSettings(false));
  // Memilih efek tertentu mematikan acak Wheel of Fate
  setFateMode.addEventListener('change', () => {
    setEnableFate.checked = setFateMode.value === 'random';
    if (FATES.find(f => f.id === setFateMode.value)?.rules.goldOnly) setEnableCards.checked = true;
    pushSettings(false);
  });

  document.getElementById('btn-end-game').addEventListener('click', () => {
    if (confirm('Akhiri permainan sekarang dan hitung pemenang berdasarkan total kekayaan Token + Aset?')) {
      socket.emit('host:end_game');
    }
  });

  document.getElementById('btn-reset-game').addEventListener('click', () => {
    if (confirm('Reset seluruh game dan kembali ke Lobby?')) {
      socket.emit('host:reset_game');
    }
  });

  document.getElementById('btn-victory-reset').addEventListener('click', () => {
    socket.emit('host:reset_game');
  });

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== MULTI-SAVE & PAUSE HANDLERS ====================
  function formatSaveDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch (_) {
      return iso || '-';
    }
  }

  function renderSavesList(list) {
    savedGames = Array.isArray(list) ? list : [];
    if (lobbySaveCount) lobbySaveCount.textContent = String(savedGames.length);

    if (!savesListContainer) return;
    if (savedGames.length === 0) {
      savesListContainer.innerHTML = '<div class="saves-empty">Belum ada game tersimpan.<br/>Saat bermain, klik tombol <b>Pause &amp; Simpan</b> untuk menyimpan progres ke file JSON lokal.</div>';
      return;
    }

    savesListContainer.innerHTML = savedGames
      .map(s => `
        <div class="save-item-card">
          <div class="save-item-main">
            <div class="save-item-title">${escapeHtml(s.name)}</div>
            <div class="save-item-meta">${formatSaveDate(s.savedAt)} · Turn #${s.turnNumber} · ${s.playerCount} Pemain</div>
            <div class="save-item-players">
              ${(s.playersSummary || [])
                .map(p => `<span class="save-p-chip" style="border-left:3px solid ${p.color}">${escapeHtml(p.name)} · ${p.bankrupt ? 'OUT' : `${p.tokens} TKN`}</span>`)
                .join('')}
            </div>
          </div>
          <div class="save-item-actions">
            <button type="button" class="studio-btn primary" data-load-save="${s.id}">Muat Game</button>
            <button type="button" class="studio-btn ghost" data-del-save="${s.id}" title="Hapus Save">Hapus</button>
          </div>
        </div>
      `)
      .join('');

    savesListContainer.querySelectorAll('[data-load-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        const saveId = btn.dataset.loadSave;
        socket.emit('host:load_save', { saveId }, res => {
          if (res && res.ok) {
            savesModal.classList.add('hidden');
            showNotifyPill('Game berhasil dimuat! Scan QR dari HP lalu klik Lanjutkan.', 'good');
          } else {
            showNotifyPill(res?.error || 'Gagal memuat save.', 'error');
          }
        });
      });
    });

    savesListContainer.querySelectorAll('[data-del-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Hapus file simpanan ini secara permanen?')) return;
        socket.emit('host:delete_save', { saveId: btn.dataset.delSave }, res => {
          if (res && res.ok) showNotifyPill('Simpanan dihapus.', 'info');
        });
      });
    });
  }

  async function fetchSaves() {
    try {
      const res = await fetch('/monopoli/api/saves');
      const data = await res.json();
      renderSavesList(data.saves || []);
    } catch (_) {}
  }

  socket.on('saves:updated', list => renderSavesList(list));

  if (btnOpenSaves) {
    btnOpenSaves.addEventListener('click', () => {
      fetchSaves();
      savesModal.classList.remove('hidden');
    });
  }
  if (btnPauseOpenSaves) {
    btnPauseOpenSaves.addEventListener('click', () => {
      fetchSaves();
      savesModal.classList.remove('hidden');
    });
  }
  if (btnCloseSaves) {
    btnCloseSaves.addEventListener('click', () => savesModal.classList.add('hidden'));
  }
  if (savesModal) {
    savesModal.addEventListener('click', e => {
      if (e.target === savesModal) savesModal.classList.add('hidden');
    });
  }

  function togglePauseFromHost() {
    socket.emit('host:toggle_pause', null, res => {
      if (res && !res.ok) showNotifyPill(res.error, 'error');
    });
  }
  if (btnPauseRail) btnPauseRail.addEventListener('click', togglePauseFromHost);
  if (btnPauseSidebar) btnPauseSidebar.addEventListener('click', () => socket.emit('host:set_paused', { paused: true }));
  if (btnResumeGame) btnResumeGame.addEventListener('click', () => socket.emit('host:set_paused', { paused: false }));
  if (btnPauseToLobby) {
    btnPauseToLobby.addEventListener('click', () => {
      if (confirm('Kembali ke Lobby? Pastikan kamu sudah menekan Simpan dulu jika ingin melanjutkan nanti.')) {
        socket.emit('host:reset_game');
      }
    });
  }

  if (btnSaveNew) {
    btnSaveNew.addEventListener('click', () => {
      const defaultName = `Bengkod Turn #${currentState ? currentState.turnNumber : 1}`;
      const name = inputSaveName.value.trim() || defaultName;
      socket.emit('host:save_game', { name }, res => {
        if (res && res.ok) {
          inputSaveName.value = res.save.name;
          showNotifyPill(`Disimpan: "${res.save.name}"`, 'good');
        } else {
          showNotifyPill(res?.error || 'Gagal menyimpan game.', 'error');
        }
      });
    });
  }

  if (btnSaveOverwrite) {
    btnSaveOverwrite.addEventListener('click', () => {
      if (!currentState || !currentState.activeSaveId) return;
      const name = inputSaveName.value.trim() || currentState.activeSaveName || 'Game Tersimpan';
      socket.emit('host:save_game', { overwriteId: currentState.activeSaveId, name }, res => {
        if (res && res.ok) {
          showNotifyPill(`Save "${res.save.name}" diperbarui!`, 'good');
        } else {
          showNotifyPill(res?.error || 'Gagal memperbarui save.', 'error');
        }
      });
    });
  }

  loadNetworkInfo();
  fetchSaves();
  renderDie(die1El, 5);
  renderDie(die2El, 2);
})();
