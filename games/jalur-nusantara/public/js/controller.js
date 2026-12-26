(async () => {
  const BASE = '/jalur-nusantara';
  const KEY = 'jalur-nusantara:token';
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const map = await (await fetch(`${BASE}/api/map`)).json();
  const city = id => map.cities[id][0];
  const socket = io(BASE);
  let myId = null;
  let noticeTimer;

  function notice(text) {
    $('notice').textContent = text;
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 3500);
  }
  const send = (event, data) => socket.emit(event, data, res => {
    if (res && !res.ok) notice(res.error);
  });

  function join(payload) {
    socket.emit('player:join', payload, res => {
      if (res.ok) {
        myId = res.playerId;
        localStorage.setItem(KEY, res.token);
      } else {
        localStorage.removeItem(KEY);
        if (payload.name) notice(res.error);
      }
    });
  }

  function render(state) {
    // Pemain sudah dikeluarkan atau ruangan dikosongkan.
    if (myId && !state.players.some(p => p.id === myId)) {
      myId = null;
      localStorage.removeItem(KEY);
    }
    const me = state.me && state.me.id === myId ? state.me : null;
    $('join').hidden = Boolean(myId);
    $('play').hidden = !myId;
    if (!me) return;

    const self = state.players.find(p => p.id === myId);
    const turn = state.players.find(p => p.id === state.turnId);
    const playing = state.phase === 'playing';
    const mine = playing && state.turnId === myId;

    const status = $('status');
    status.style.borderLeftColor = self.color;
    status.classList.toggle('mine', mine);
    let title = `Menunggu host memulai (${state.players.length} pemain)`;
    if (playing) title = mine ? 'Giliranmu!' : `Giliran ${turn.name}`;
    if (state.phase === 'finished') title = `Selesai. Skor akhirmu ${state.results.find(r => r.id === myId).total}`;
    status.replaceChildren(
      el('h1', { textContent: title }),
      el('small', { textContent: `${self.symbol} ${self.name} · ${self.score} poin · ${self.trains} gerbong` }),
      el('small', { textContent: state.finalTurns !== null && playing ? 'Ronde terakhir!' : '' })
    );

    const started = state.phase !== 'lobby';
    $('missions-box').hidden = !started;
    $('hand-box').hidden = !started;
    $('draw-box').hidden = !mine;
    $('claim-box').hidden = !mine || state.drawn > 0;
    $('pass').hidden = !mine;
    if (!started) return;

    $('missions').replaceChildren(...me.missions.map(m => el('li', { className: m.done ? 'done' : '' },
      el('span', { textContent: `${m.done ? '✓ ' : ''}${city(m.a)} – ${city(m.b)}` }),
      el('span', { textContent: `${m.value} poin` })
    )));
    $('hand').replaceChildren(...Object.entries(me.hand).map(([color, n]) =>
      el('li', { className: `chip ${color}${n ? '' : ' empty'}`, textContent: `${color} ${n}` })));
    if (!mine) return;

    const drawButton = (label, className, source, disabled) => {
      const button = el('button', { className: `chip ${className}`, textContent: label, disabled });
      button.onclick = () => send('player:draw', { source });
      return button;
    };
    $('draw-box').querySelector('h2').textContent = state.drawn ? 'Ambil 1 kartu lagi' : 'Ambil 2 kartu';
    $('market').replaceChildren(
      ...state.market.map((color, i) => drawButton(color, color, i)),
      drawButton(`Tumpukan (${state.deckCount})`, 'deck', 'deck', !state.deckCount)
    );

    // Jalur yang menuju kota di misi ditaruh paling atas.
    const goals = new Set(me.missions.filter(m => !m.done).flatMap(m => [m.a, m.b]));
    const rank = c => {
      const r = map.routes[c.routeId];
      return (goals.has(r.a) || goals.has(r.b) ? 10 : 0) + r.len;
    };
    const claims = [...me.claimable].sort((a, b) => rank(b) - rank(a)).map(c => {
      const r = map.routes[c.routeId];
      const cost = [c.useColor && `${c.useColor} ${c.color}`, c.useWild && `${c.useWild} kapal`].filter(Boolean).join(' + ');
      const label = `${city(r.a)} – ${city(r.b)}`;
      const button = el('button', { className: 'btn' },
        el('span', {}, label, el('small', { textContent: `Bayar ${cost}${r.sea ? ' · jalur laut' : ''}` })),
        el('strong', { textContent: `+${c.points}` })
      );
      button.onclick = () => confirm(`Rebut ${label} dengan ${cost}?`) && send('player:claim', { routeId: r.id, color: c.color });
      return button;
    });
    $('claims').replaceChildren(...(claims.length ? claims : [el('p', { textContent: 'Kartu belum cukup untuk jalur mana pun.' })]));
  }

  $('join').onsubmit = e => {
    e.preventDefault();
    join({ name: $('name').value });
  };
  socket.on('game:state', render);
  socket.on('connect', () => {
    const token = localStorage.getItem(KEY);
    if (token) join({ token });
  });
  // Koneksi bisa sudah terjalin selama peta dimuat, jadi sambung ulang setelah listener siap.
  socket.disconnect().connect();
})();
