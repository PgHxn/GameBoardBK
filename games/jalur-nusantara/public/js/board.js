(async () => {
  const BASE = '/jalur-nusantara';
  const CARD = { merah: '#d92d20', biru: '#1d4ed8', hijau: '#15803d', kuning: '#eab308', ungu: '#9333ea', abu: '#a3a3a3' };
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const svg = (tag, attrs = {}, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const badge = p => {
    const node = el('span', { className: 'badge', textContent: p.symbol });
    node.style.background = p.color;
    return node;
  };

  const map = await (await fetch(`${BASE}/api/map`)).json();
  const socket = io(BASE);
  const send = (event, data) => socket.emit(event, data, res => {
    $('notice').textContent = res && !res.ok ? res.error : '';
  });

  // ---------- Peta ----------
  function drawMap(state) {
    const root = $('map');
    root.replaceChildren();
    const byId = Object.fromEntries(state.players.map(p => [p.id, p]));

    for (const r of map.routes) {
      const [, x1, y1] = map.cities[r.a];
      const [, x2, y2] = map.cities[r.b];
      const length = Math.hypot(x2 - x1, y2 - y1);
      const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      const owner = byId[state.owners[r.id]];
      const margin = 20;
      const step = (length - margin * 2) / r.len;
      const group = svg('g', { transform: `translate(${x1} ${y1}) rotate(${angle})` });
      if (r.sea) group.append(svg('line', { x1: margin, x2: length - margin, y1: 12, y2: 12, class: 'sea-line' }));
      for (let i = 0; i < r.len; i++) {
        // Jalur kosong: kotak pucat berbingkai warna kartu. Jalur milik pemain: balok pekat tanpa celah.
        group.append(svg('rect', owner ? {
          x: margin + i * step, y: -10, width: step + 0.5, height: 20, fill: owner.color
        } : {
          x: margin + i * step + 3, y: -7, width: step - 6, height: 14, rx: 3, 'stroke-width': 3,
          stroke: CARD[r.color], fill: CARD[r.color], 'fill-opacity': 0.35
        }));
      }
      root.append(group);
      // Jalur yang sudah diambil diberi simbol pemilik supaya tidak bergantung pada warna saja.
      if (owner) {
        const x = (x1 + x2) / 2;
        const y = (y1 + y2) / 2;
        root.append(svg('circle', { cx: x, cy: y, r: 13, fill: '#fff', stroke: owner.color, 'stroke-width': 3 }));
        root.append(svg('text', { x, y, class: 'mark', fill: owner.color }, owner.symbol));
      }
    }

    for (const [name, x, y] of Object.values(map.cities)) {
      const city = svg('g', { class: 'city' });
      city.append(svg('circle', { cx: x, cy: y, r: 11 }), svg('text', { x, y: y > 560 ? y + 34 : y - 20 }, name));
      root.append(city);
    }
  }

  // ---------- Tampilan ----------
  function render(state) {
    const inLobby = state.phase === 'lobby';
    $('lobby').hidden = !inLobby;
    $('game').hidden = inLobby;

    $('player-count').textContent = `${state.players.length}/4`;
    $('start').disabled = state.players.length < 2;
    $('lobby-players').replaceChildren(...state.players.map(p => {
      const kick = el('button', { className: 'btn', textContent: 'Keluarkan' });
      kick.onclick = () => send('host:remove_player', { playerId: p.id });
      return el('li', {}, badge(p), p.name + (p.connected ? '' : ' (terputus)'), kick);
    }));
    if (inLobby) return;

    $('scores').replaceChildren(...state.players.map(p => el('li', { className: p.id === state.turnId ? 'turn' : '' },
      badge(p),
      el('div', {},
        el('strong', { textContent: `${p.name}: ${p.score}` }),
        el('small', { textContent: `${p.trains} gerbong · ${p.cards} kartu${p.connected ? '' : ' · terputus'}` })
      )
    )));
    drawMap(state);
    $('ticker').textContent = state.lastEvent;
    $('skip').hidden = state.phase !== 'playing';
    $('stop').hidden = state.phase !== 'playing';

    $('results').hidden = state.phase !== 'finished';
    if (state.phase !== 'finished') return;
    const [first, second] = state.results;
    $('winner').textContent = second && second.total === first.total ? 'Seri!' : `${first.name} menang!`;
    $('result-rows').replaceChildren(...state.results.map(r => el('tr', {},
      el('td', {}, `${r.symbol} ${r.name}`, ...r.missions.map(m => el('small', {
        textContent: `${m.done ? '✓' : '✗'} ${map.cities[m.a][0]} – ${map.cities[m.b][0]} (${m.done ? '+' : '−'}${m.value})`
      }))),
      el('td', { textContent: r.route }),
      el('td', { textContent: r.mission }),
      el('td', { textContent: `${r.bonus} (${r.longest})` }),
      el('td', {}, el('strong', { textContent: r.total }))
    )));
  }

  // ---------- QR ----------
  let addresses = [];
  function showAddress() {
    const item = addresses[$('address').selectedIndex];
    if (!item) return;
    $('qr').src = item.qrDataUrl;
    $('join-url').textContent = item.url;
  }
  async function loadNetwork() {
    const info = await (await fetch(`${BASE}/api/network-info`)).json();
    addresses = info.tunnel ? [info.tunnel, ...info.addresses] : info.addresses;
    $('address').replaceChildren(...addresses.map(a => el('option', { textContent: a.name })));
    showAddress();
  }
  $('address').onchange = showAddress;
  $('tunnel-form').onsubmit = async e => {
    e.preventDefault();
    const res = await fetch(`${BASE}/api/network-info/tunnel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: $('tunnel-url').value })
    });
    const data = await res.json();
    $('notice').textContent = data.ok ? '' : data.error;
  };

  $('add-bot').onclick = () => send('host:add_bot');
  $('clear').onclick = () => send('host:reset', { clearPlayers: true });
  $('start').onclick = () => send('host:start');
  $('skip').onclick = () => send('host:skip_turn');
  $('stop').onclick = () => confirm('Akhiri permainan dan kembali ke lobby?') && send('host:reset');
  $('again').onclick = () => send('host:reset');

  socket.on('game:state', render);
  socket.on('network:changed', loadNetwork);
  // State awal bisa terlewat selama peta dimuat, jadi sambung ulang setelah listener siap.
  socket.disconnect().connect();
  loadNetwork();
})();
