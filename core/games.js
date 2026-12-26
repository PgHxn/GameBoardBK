// Membaca folder games/ dan memasang setiap game di /<id>.
const fs = require('fs');
const path = require('path');
const express = require('express');

function loadGames({ app, io, network, gamesDir, savesRoot }) {
  const games = [];

  for (const entry of fs.readdirSync(gamesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    const dir = path.join(gamesDir, id);

    try {
      const meta = JSON.parse(fs.readFileSync(path.join(dir, 'game.json'), 'utf8'));
      if (meta.id !== id) throw new Error(`id "${meta.id}" di game.json harus sama dengan nama folder`);

      const router = express.Router();
      if (fs.existsSync(path.join(dir, 'index.js'))) {
        network.register(id);
        require(dir)({ router, io: io.of(`/${id}`), network, savesDir: path.join(savesRoot, id) });
      } else if (meta.status === 'ready') {
        throw new Error('game berstatus "ready" wajib punya index.js');
      }
      router.use(express.static(path.join(dir, 'public')));
      app.use(`/${id}`, router);

      games.push({
        id,
        name: meta.name || id,
        description: meta.description || '',
        players: meta.players || '',
        cover: meta.cover ? `/${id}/${meta.cover}` : null,
        status: meta.status === 'ready' ? 'ready' : 'soon'
      });
    } catch (err) {
      console.error(`Game "${id}" gagal dimuat: ${err.message}`);
    }
  }

  // Game yang sudah jadi tampil lebih dulu.
  return games.sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === 'ready' ? -1 : 1));
}

module.exports = { loadGames };
