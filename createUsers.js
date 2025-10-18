// createUsers.js — generates hashed users.json
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const USERS_FILE = path.join(DATA_DIR, 'users.json');

const users = {
  ike: {
    username: 'ike',
    name: 'Ike',
    title: 'Imperial Strategist',
    avatar: 'I',
    color: 'linear-gradient(135deg,#FFD700,#B8860B)'
  },
  benita: {
    username: 'benita',
    name: 'Benita',
    title: 'High Priestess',
    avatar: 'B',
    color: 'linear-gradient(135deg,#4B0082,#8A2BE2)'
  },
  doris: {
    username: 'doris',
    name: 'Doris',
    title: 'Legion Commander',
    avatar: 'D',
    color: 'linear-gradient(135deg,#8B0000,#DC143C)'
  }
};

(async () => {
  for (const k of Object.keys(users)) {
    users[k].passwordHash = await bcrypt.hash('password', 10);
  }
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  console.log('✅ users.json created in ./data');
})();
