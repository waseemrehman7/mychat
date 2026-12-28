require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  // This demo is local-only. A public deployment needs authentication and
  // a separate threat model, not just a local IP rate limit.
  const port = req.socket.localPort;
  if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host)) {
    return res.status(403).json({ error: 'Local access only.' });
  }
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  next();
});
app.use(express.json({ limit: '32kb' }));
app.use(express.static('public'));
app.use('/api/', rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
}));

function validateMessages(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 10) return null;
  if (!input.every(m =>
    m && typeof m === 'object' &&
    (m.role === 'user' || m.role === 'assistant') &&
    typeof m.content === 'string' &&
    m.content.trim().length > 0 &&
    m.content.length <= 1000
  )) return null;
  if (input[input.length - 1].role !== 'user') return null;
  return input.map(({ role, content }) => ({ role, content }));
}

app.post('/api/chat', async (req, res) => {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Send a JSON request.' });
  }
  const messages = validateMessages(req.body?.messages);
  if (!messages) return res.status(400).json({ error: 'Invalid chat messages.' });
  if (!process.env.GROQ_API_KEY || !process.env.MODEL) {
    return res.status(503).json({ error: 'Chat service is not configured.' });
  }
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.MODEL,
        messages: [{ role: 'system', content: 'You are a friendly assistant.' }, ...messages],
        max_tokens: 1000,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      console.error('Upstream response status:', r.status);
      return res.status(502).json({ error: 'Model service unavailable.' });
    }
    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return res.status(502).json({ error: 'Model returned an empty reply.' });
    }
    return res.json({ reply });
  } catch (e) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError') {
      return res.status(504).json({ error: 'Model request timed out.' });
    }
    console.error('Model request failed.');
    return res.status(502).json({ error: 'Model service unavailable.' });
  }
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request too large.' });
  }
  if (err.status === 400) {
    return res.status(400).json({ error: 'Malformed JSON.' });
  }
  console.error('Request failed.');
  return res.status(500).json({ error: 'Server error.' });
});

if (require.main === module) {
  if (!process.env.GROQ_API_KEY || !process.env.MODEL) {
    console.error('Configure GROQ_API_KEY and MODEL in .env before starting.');
    process.exitCode = 1;
  } else {
    app.listen(3000, '127.0.0.1', () => console.log('Running on http://127.0.0.1:3000'));
  }
}
module.exports = { app, validateMessages };
