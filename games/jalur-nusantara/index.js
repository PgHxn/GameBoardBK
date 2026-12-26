const path = require('path');
const { JalurEngine } = require('./logic/engine');
const { CITIES, ROUTES } = require('./logic/map');

const ID = 'jalur-nusantara';
const PUBLIC_DIR = path.join(__dirname, 'public');

module.exports = ({ router, io, network }) => {
  const engine = new JalurEngine(() => {
    for (const socket of io.sockets.values()) socket.emit('game:state', engine.stateFor(socket.playerId));
  });

  router.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'board.html')));
  router.get('/play', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'controller.html')));
  router.get('/api/map', (req, res) => res.json({ cities: CITIES, routes: ROUTES }));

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

  network.onTunnelChange(() => io.emit('network:changed'));

  io.on('connection', socket => {
    socket.emit('game:state', engine.stateFor(null));

    const on = (event, handler) => socket.on(event, (data, ack) => {
      const res = handler(data || {});
      if (typeof ack === 'function') ack(res);
    });

    on('player:join', data => {
      const res = engine.join(data);
      if (res.ok) {
        socket.playerId = res.playerId;
        socket.emit('game:state', engine.stateFor(socket.playerId));
      }
      return res;
    });
    on('player:draw', d => engine.draw(socket.playerId, d.source));
    on('player:claim', d => engine.claim(socket.playerId, d.routeId, d.color));
    on('player:pass', () => engine.pass(socket.playerId));

    on('host:add_bot', () => engine.addBot());
    on('host:remove_player', d => engine.removePlayer(d.playerId));
    on('host:start', () => engine.start());
    on('host:skip_turn', () => engine.pass(engine.stateFor(null).turnId));
    on('host:reset', d => engine.reset(d));

    socket.on('disconnect', () => {
      if (!socket.playerId) return;
      // Pemain yang sama bisa masih tersambung lewat tab lain.
      const stillOpen = [...io.sockets.values()].some(s => s.playerId === socket.playerId);
      if (!stillOpen) engine.setConnected(socket.playerId, false);
    });
  });
};
