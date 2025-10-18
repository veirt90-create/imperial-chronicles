// server.js — Imperial Chronicles (Fly.io ready)
const fs = require('fs');
const path = require('path');
const express = require('express');
const http = require('http');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { Server } = require('socket.io');

// ---------- Configuration ----------
const PORT = process.env.PORT || 8080;
const DATA_DIR = process.env.FLY_DATA_DIR || path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const USERS_FILE = path.join(DATA_DIR, 'users.json');
const MSG_FILE = path.join(DATA_DIR, 'messages.json');
const COLOSSEUM_FILE = path.join(DATA_DIR, 'colosseum.json');

// ---------- Express App ----------
const app = express();
app.use(cors({ origin: '*', methods: ['GET', 'POST'] }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });

// ---------- Helpers ----------
function readJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file));
  } catch {
    return fallback;
  }
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------- Data ----------
const users = readJSON(USERS_FILE, {});
let messages = readJSON(MSG_FILE, null);
let colosseum = readJSON(COLOSSEUM_FILE, { events: [], votes: {} });

if (!messages) {
  const now = Date.now();
  messages = [
    { id: 'm1', user: 'ike', name: 'Ike', text: 'Senators, the northern provinces report unrest.', time: new Date(now - 6 * 60000).toISOString() },
    { id: 'm2', user: 'benita', name: 'Benita', text: 'The priesthood offers blessings for the legions.', time: new Date(now - 5 * 60000).toISOString() },
    { id: 'm3', user: 'doris', name: 'Doris', text: 'I propose a patrol sweep at dawn.', time: new Date(now - 4 * 60000).toISOString() }
  ];
  writeJSON(MSG_FILE, messages);
}

// ---------- API ----------
app.get('/api/messages', (req, res) => res.json(messages));
app.get('/api/colosseum', (req, res) => res.json(colosseum));
app.get('/api/users', (req, res) => {
  const meta = Object.fromEntries(Object.keys(users).map(k => [k, {
    username: users[k].username,
    name: users[k].name,
    title: users[k].title,
    avatar: users[k].avatar,
    color: users[k].color
  }]));
  res.json(meta);
});

// ---------- Socket.IO ----------
const online = {};

io.on('connection', socket => {
  console.log('Socket connected', socket.id);

  socket.on('login', async (payload, ack) => {
    const username = payload?.username?.toLowerCase();
    const password = payload?.password || '';
    if (!username || !users[username]) return ack({ ok: false, error: 'Unknown user' });
    const valid = await bcrypt.compare(password, users[username].passwordHash);
    if (!valid) return ack({ ok: false, error: 'Invalid password' });

    socket.user = username;
    online[username] = socket.id;
    io.emit('presence', { online: Object.keys(online) });

    ack({ ok: true, user: users[username], messages, colosseum });
  });

  socket.on('logout', () => {
    if (socket.user) delete online[socket.user];
    io.emit('presence', { online: Object.keys(online) });
  });

  socket.on('chat:message', payload => {
    if (!socket.user) return;
    const msg = {
      id: 'm' + Date.now(),
      user: socket.user,
      name: users[socket.user].name,
      text: payload.text,
      time: new Date().toISOString()
    };
    messages.push(msg);
    writeJSON(MSG_FILE, messages);
    io.emit('chat:message', msg);
  });

  socket.on('colosseum:create', (payload, ack) => {
    if (!socket.user) return ack({ ok: false, error: 'not authenticated' });
    const ev = {
      id: 'e' + Date.now(),
      author: socket.user,
      name: users[socket.user].name,
      title: payload.title,
      description: payload.description || '',
      createdAt: new Date().toISOString(),
      votes: { ike: 0, benita: 0, doris: 0 }
    };
    colosseum.events.unshift(ev);
    writeJSON(COLOSSEUM_FILE, colosseum);
    io.emit('colosseum:event', ev);
    ack({ ok: true, event: ev });
  });

  socket.on('colosseum:vote', (payload, ack) => {
    if (!socket.user) return ack({ ok: false, error: 'not authenticated' });
    const { eventId, voteFor } = payload;
    const ev = colosseum.events.find(e => e.id === eventId);
    if (!ev) return ack({ ok: false, error: 'event not found' });

    colosseum.votes[eventId] = colosseum.votes[eventId] || {};
    colosseum.votes[eventId][socket.user] = voteFor;
    ev.votes = { ike: 0, benita: 0, doris: 0 };
    Object.values(colosseum.votes[eventId]).forEach(v => {
      if (ev.votes[v] !== undefined) ev.votes[v] += 1;
    });

    writeJSON(COLOSSEUM_FILE, colosseum);
    io.emit('colosseum:votes', { eventId, votes: ev.votes });
    ack({ ok: true, votes: ev.votes });
  });

  socket.on('disconnect', () => {
    if (socket.user) delete online[socket.user];
    io.emit('presence', { online: Object.keys(online) });
  });
});

server.listen(PORT, () => console.log(`🟢 Server running on port ${PORT}`));
