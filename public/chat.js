const history = [];
const log = document.getElementById('log');
const box = document.getElementById('box');
const sendButton = document.getElementById('send');
const status = document.getElementById('status');
let pending = false;

function add(role, text) {
  const p = document.createElement('p');
  p.textContent = role + ': ' + text;
  log.appendChild(p);
}

async function send() {
  const text = box.value.trim();
  if (pending || !text) return;
  if (text.length > 1000) {
    status.textContent = 'Please use at most 1000 characters.';
    return;
  }

  pending = true;
  box.disabled = true;
  sendButton.disabled = true;
  status.textContent = 'Waiting for a reply…';

  const userMessage = { role: 'user', content: text };
  const recent = [...history.slice(-8), userMessage];

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: recent }),
    });
    const data = await response.json();
    if (!response.ok || typeof data.reply !== 'string') {
      throw new Error(data.error || 'Could not get a response.');
    }
    add('You', text);
    add('AI', data.reply);
    history.push(userMessage, { role: 'assistant', content: data.reply.slice(0, 1000) });
    if (history.length > 8) history.splice(0, history.length - 8);
    box.value = '';
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message || 'Could not get a response. Try again.';
  } finally {
    pending = false;
    box.disabled = false;
    sendButton.disabled = false;
    box.focus();
  }
}
sendButton.addEventListener('click', send);
box.addEventListener('keydown', event => {
  if (event.key === 'Enter') send();
});
