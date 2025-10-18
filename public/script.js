// public/script.js

// --- Story data with hardcoded filenames (use the filenames you provided)
const stories = [
  { id:'story1', title:'The Revolt of Spartacus', era:'Roman Republic, 73–71 BC', images:['s-14.jpg','spartacus-s3-e3.jpg','spartacus1.png'], content:'In 73 BC, Spartacus led the slave uprising with thousands of escaped gladiators...' },
  { id:'story2', title:'Cleopatra & Julius Caesar', era:'Ptolemaic Egypt, 48–44 BC', images:['cleo2.webp','cloe1.jpg'], content:"Cleopatra's cunning secured her throne and an alliance with Caesar..." },
  { id:'story3', title:"Mark Antony's Last Stand", era:'Roman Civil War, 31 BC', images:['mark.jpg','mark1.jpg'], content:"Antony's love and politics ended at Actium..." },
  { id:'story4', title:'The Tudor Scandals', era:'Tudor England, 16th Century', images:['tu1.webp','tudor.jpg','tur2.jpg'], content:'Court intrigue and the consequences of power...' },
  { id:'story5', title:"Caesar's Gallic Wars", era:'Roman Expansion, 58–50 BC', images:['gal.jpg','gall.jpg'], content:'Caesar’s campaigns expanded Rome and his power...' },
  { id:'story6', title:'The Ides of March', era:'Roman Republic, 44 BC', images:['rome.jpg','mark.jpg'], content:"The assassination of Julius Caesar, and its aftermath..." },
  { id:'story7', title:'Marcus Aurelius: The Philosopher Emperor', era:'Roman Empire, 121–180 AD', images:['mark.jpg'], content:'Marcus Aurelius practiced Stoicism while ruling in war...' },
  { id:'story8', title:'The Origin of Gnosis', era:'Early Christian Era', images:['j2.jpg','j1.jpg'], content:'Mystic teachings seeking inner knowledge and revelation...' },
  { id:'story9', title:'Jesus and Mary Magdalene', era:'1st Century Judea', images:['j-m.jpg','jesus-m.png','mary.jpg'], content:'A story of partnership, compassion, and spiritual controversy...' }
];

function renderStories(){
  const wrap = document.getElementById('storiesContainer');
  wrap.innerHTML = '';
  stories.forEach(s => {
    const card = document.createElement('div');
    card.className = 'story-card glass-card';
    card.innerHTML = `
      <div style="display:flex;gap:0.8rem;align-items:flex-start;">
        <img src="${s.images[0] || ''}" style="width:120px;height:80px;object-fit:cover;border-radius:10px;" alt="${s.title}">
        <div>
          <h3 style="font-family:Orbitron;margin-bottom:.2rem;">${s.title}</h3>
          <div style="font-size:.85rem;color:rgba(255,255,255,.8);margin-bottom:.5rem">${s.era}</div>
          <div style="font-size:.9rem;color:rgba(255,255,255,.75)">${s.content.slice(0,140)}...</div>
        </div>
      </div>
    `;
    wrap.appendChild(card);
  });
}
renderStories();

// ---------------- Socket.IO client (Senate live chat) ----------------
const socket = io("https://imperial-live.fly.dev/");

// DOM elements
const chatSignInBtn = document.getElementById('chatSignInBtn');
const chatSignOutBtn = document.getElementById('chatSignOutBtn');
const chatUsername = document.getElementById('chatUsername');
const chatPassword = document.getElementById('chatPassword');
const chatLoginMsg = document.getElementById('chatLoginMsg');
const chatUsersList = document.getElementById('chatUsersList');
const chatMessagesWrap = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatMessageInput');
const chatSendBtn = document.getElementById('chatSendBtn');
const chatTypingDom = document.getElementById('chatTyping');

const colosseumEventsWrap = document.getElementById('colosseumEvents');
const colCreateBtn = document.getElementById('colCreateBtn');
const colTitle = document.getElementById('colTitle');
const colDesc = document.getElementById('colDesc');

let me = null;
let presenceList = [];
let serverMessages = [];

// escape
function escapeHtml(s){ return (s||'').toString().replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// render user list
function renderUsersMeta(usersMetaFromServer){
  chatUsersList.innerHTML = '';
  ['ike','benita','doris'].forEach(k => {
    const meta = (usersMetaFromServer && usersMetaFromServer[k]) ? usersMetaFromServer[k] : { username:k, name:k, title:'', avatar:k.charAt(0).toUpperCase(), color: (k==='ike'?'linear-gradient(135deg,#FFD700,#B8860B)':(k==='benita'?'linear-gradient(135deg,#4B0082,#8A2BE2)':'linear-gradient(135deg,#8B0000,#DC143C)'))};
    const item = document.createElement('div');
    item.className = 'chat-user-item';
    const avatar = document.createElement('div');
    avatar.className = 'chat-user-avatar';
    avatar.textContent = meta.avatar || meta.name.charAt(0);
    avatar.style.background = meta.color;
    const metaWrap = document.createElement('div');
    metaWrap.className = 'chat-user-meta';
    const n = document.createElement('div'); n.className = 'chat-user-name'; n.textContent = `${meta.name} • ${meta.title}`;
    const st = document.createElement('div'); st.className = 'chat-user-status'; st.textContent = presenceList.includes(k) ? 'online' : 'offline'; st.style.color = presenceList.includes(k) ? 'var(--primary)' : 'rgba(255,255,255,.6)';
    metaWrap.appendChild(n); metaWrap.appendChild(st);
    item.appendChild(avatar); item.appendChild(metaWrap);
    chatUsersList.appendChild(item);
  });
}

// append a chat message DOM
function appendMessage(m){
  const b = document.createElement('div');
  b.className = 'chat-bubble ' + ((me && m.user === me.username) ? 'me' : 'them');
  let bg = 'linear-gradient(135deg,#fff,#eee)';
  if (m.user === 'ike') bg = 'linear-gradient(135deg,#FFD700,#B8860B)';
  if (m.user === 'benita') bg = 'linear-gradient(135deg,#4B0082,#8A2BE2)';
  if (m.user === 'doris') bg = 'linear-gradient(135deg,#8B0000,#DC143C)';
  b.style.background = bg;
  const time = new Date(m.time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  b.innerHTML = `<div style="font-weight:700;margin-bottom:.3rem;">${escapeHtml(m.name || m.user)} <span style="font-weight:500;font-size:.8rem;color:rgba(0,0,0,.6);margin-left:.6rem;">${time}</span></div>
                 <div style="font-weight:600;">${escapeHtml(m.text)}</div>`;
  chatMessagesWrap.appendChild(b);
  chatMessagesWrap.scrollTop = chatMessagesWrap.scrollHeight;
}

// load initial meta and messages
fetch('/api/users').then(r=>r.json()).then(meta => { renderUsersMeta(meta); }).catch(()=>renderUsersMeta(null));
fetch('/api/messages').then(r=>r.json()).then(arr => {
  serverMessages = arr || [];
  chatMessagesWrap.innerHTML = '';
  serverMessages.forEach(m => appendMessage(m));
}).catch(()=>{});

// socket handlers
socket.on('connect', () => console.log('connected to server'));
socket.on('presence', data => {
  presenceList = data.online || [];
  renderUsersMeta();
});
socket.on('chat:message', msg => {
  serverMessages.push(msg);
  appendMessage(msg);
});
socket.on('colosseum:event', ev => {
  // refresh events
  fetch('/api/colosseum').then(r=>r.json()).then(c => { window._colosseum = c; renderColosseumEvents(); });
});
socket.on('colosseum:votes', payload => { fetch('/api/colosseum').then(r=>r.json()).then(c => { window._colosseum = c; renderColosseumEvents(); }); });

// sign in
chatSignInBtn.addEventListener('click', () => {
  const username = (chatUsername.value || '').trim().toLowerCase();
  const password = (chatPassword.value || '') ;
  if (!username || !password) { chatLoginMsg.textContent = 'Enter username & password'; return; }
  chatLoginMsg.textContent = 'Signing in...';
  socket.emit('login', { username, password }, resp => {
    if (!resp || !resp.ok) { chatLoginMsg.textContent = (resp && resp.error) ? resp.error : 'Login failed'; return; }
    me = resp.user;
    chatLoginMsg.textContent = `Senator signed in: ${me.name}`;
    chatSignInBtn.style.display = 'none';
    chatSignOutBtn.style.display = 'inline-block';
    chatUsername.disabled = true; chatPassword.disabled = true;
    chatInput.disabled = false; chatSendBtn.disabled = false;

    // load server messages
    chatMessagesWrap.innerHTML = '';
    (resp.messages || []).forEach(m => appendMessage(m));
    // set colosseum
    window._colosseum = resp.colosseum;
    renderColosseumEvents();
  });
});

// sign out
chatSignOutBtn.addEventListener('click', () => {
  socket.emit('logout');
  me = null;
  chatLoginMsg.textContent = 'Signed out';
  chatSignInBtn.style.display = 'inline-block';
  chatSignOutBtn.style.display = 'none';
  chatUsername.disabled = false; chatPassword.disabled = false;
  chatInput.disabled = true; chatSendBtn.disabled = true;
});

// send message
chatSendBtn.addEventListener('click', () => {
  if (!me) { chatLoginMsg.textContent = 'Sign in first'; return; }
  const txt = (chatInput.value || '').trim();
  if (!txt) return;
  socket.emit('chat:message', { text: txt });
  chatInput.value = '';
});

// typing indicator
let typTimer = null;
chatInput.addEventListener('input', () => {
  if (!me) return;
  chatTypingDom.textContent = `${me.name} is typing...`;
  clearTimeout(typTimer);
  typTimer = setTimeout(()=> chatTypingDom.textContent = '', 900);
});

// Colosseum UI
function renderColosseumEvents(){
  if (!window._colosseum) {
    fetch('/api/colosseum').then(r=>r.json()).then(c => { window._colosseum = c; renderColosseumEvents(); }).catch(()=>{ colosseumEventsWrap.innerHTML = '<div>No events</div>'; });
    return;
  }
  const c = window._colosseum;
  colosseumEventsWrap.innerHTML = '';
  c.events.forEach(ev => {
    const el = document.createElement('div');
    el.className = 'glass-card';
    el.style.marginBottom = '.6rem';
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong>${escapeHtml(ev.title)}</strong>
          <div style="font-size:.85rem;color:rgba(255,255,255,.7)">${escapeHtml(ev.name)} • ${new Date(ev.createdAt).toLocaleString()}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:.85rem;color:rgba(255,255,255,.8)">Votes</div>
          <div style="font-weight:700">${ev.votes.ike || 0} • ${ev.votes.benita || 0} • ${ev.votes.doris || 0}</div>
        </div>
      </div>
      <div style="margin-top:.6rem;color:rgba(255,255,255,.85)">${escapeHtml(ev.description)}</div>
      <div style="display:flex;gap:.5rem;margin-top:.6rem;">
        <button class="upload-btn" onclick="voteEvent('${ev.id}','ike')">Vote Ike</button>
        <button class="upload-btn" onclick="voteEvent('${ev.id}','benita')">Vote Benita</button>
        <button class="upload-btn" onclick="voteEvent('${ev.id}','doris')">Vote Doris</button>
      </div>
    `;
    colosseumEventsWrap.appendChild(el);
  });
}

colCreateBtn.addEventListener('click', () => {
  if (!me) { chatLoginMsg.textContent = 'Sign in to create events'; return; }
  const title = (colTitle.value || '').trim();
  const desc = (colDesc.value || '').trim();
  if (!title) { chatLoginMsg.textContent = 'Give the event a title'; return; }
  socket.emit('colosseum:create', { title, description: desc }, resp => {
    if (!resp || !resp.ok) { chatLoginMsg.textContent = (resp && resp.error) ? resp.error : 'Create failed'; return; }
    window._colosseum = window._colosseum || { events: [], votes: {} };
    window._colosseum.events.unshift(resp.event);
    renderColosseumEvents();
    colTitle.value = ''; colDesc.value = '';
  });
});

window.voteEvent = function(eventId, voteFor){
  if (!me) { chatLoginMsg.textContent = 'Sign in to vote'; return; }
  socket.emit('colosseum:vote', { eventId, voteFor }, resp => {
    if (!resp || !resp.ok) { chatLoginMsg.textContent = (resp && resp.error) ? resp.error : 'Vote failed'; return; }
    fetch('/api/colosseum').then(r=>r.json()).then(c => { window._colosseum = c; renderColosseumEvents(); });
  });
};

// initial colosseum load
fetch('/api/colosseum').then(r=>r.json()).then(c => { window._colosseum = c; renderColosseumEvents(); }).catch(()=>{});
