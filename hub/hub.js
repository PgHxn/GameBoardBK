(async () => {
  const list = document.getElementById('game-list');
  const status = document.getElementById('hub-status');

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  try {
    const res = await fetch('/api/games');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { games } = await res.json();

    for (const game of games) {
      const ready = game.status === 'ready';
      const card = make(ready ? 'a' : 'div', ready ? 'game-card' : 'game-card locked');
      if (ready) card.href = `/${game.id}/`;

      const cover = make('div', 'game-cover');
      if (game.cover) {
        const img = make('img');
        img.src = game.cover;
        img.alt = '';
        cover.append(img);
      } else {
        cover.textContent = game.name.charAt(0);
      }

      const meta = make('div', 'game-meta');
      meta.append(
        make('span', '', game.players ? `${game.players} pemain` : ''),
        make('span', 'game-action', ready ? 'Main' : 'Segera hadir')
      );

      const body = make('div', 'game-body');
      body.append(make('h2', '', game.name), make('p', 'game-desc', game.description), meta);
      card.append(cover, body);

      const item = make('li');
      item.append(card);
      list.append(item);
    }

    status.textContent = games.length ? '' : 'Belum ada game.';
  } catch (err) {
    status.textContent = `Daftar game gagal dimuat (${err.message}). Muat ulang halaman ini.`;
  }
})();
