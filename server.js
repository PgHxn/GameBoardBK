const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const { createNetwork, getLanAddresses } = require('./core/network');
const { loadGames } = require('./core/games');

const PORT = Number(process.env.PORT) || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.json());

const games = loadGames({
  app,
  io,
  network: createNetwork(PORT),
  gamesDir: path.join(__dirname, 'games'),
  savesRoot: path.join(__dirname, 'saves')
});

// Halaman awal BengKod Games
app.get('/api/games', (req, res) => res.json({ games }));
app.use(express.static(path.join(__dirname, 'hub')));

// QR dan bookmark lama sebelum Monopoli pindah ke /monopoli
app.get(['/play', '/join'], (req, res) => res.redirect('/monopoli/play'));

server.listen(PORT, '0.0.0.0', () => {
  const addrs = getLanAddresses();
  console.log('\n=======================================================');
  console.log('  🚀 BENGKOD GAMES — LAN PARTY SERVER BERJALAN!');
  console.log('=======================================================');
  console.log(`  📺 Pilih Game (Laptop/TV) : http://localhost:${PORT}`);
  addrs.forEach((a, i) => {
    const tag = i === 0 ? ' (Utama)' : '';
    console.log(`  📶 Alamat LAN [${a.name}]${tag}: http://${a.ip}:${PORT}`);
  });
  console.log('  📱 HP pemain cukup scan QR di lobby game.');
  console.log('  🌐 Main Beda Jaringan      : buka terminal baru lalu jalankan "npm run tunnel"');
  console.log('=======================================================\n');
});
