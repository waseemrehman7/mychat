require('dotenv').config();
const k = process.env.GROQ_API_KEY || '';
console.log('key starts:', k.slice(0, 4), '| length:', k.length, '| model:', process.env.MODEL);
const express = require('express');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static('public'));
app.use('/api/', rateLimit({ windowMs: 60_000, max: 10 }));

app.post('/api/chat', async (req, res) => {
  const messages = (req.body.messages || []).slice(-10).map(m => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content).slice(0, 1000),
  }));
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
        reasoning_effort: 'low',
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error(data);
      return res.status(502).json({ reply: 'Model error: ' + (data.error?.message || r.status) });
    }
    res.json({ reply: data.choices?.[0]?.message?.content || '(empty reply)' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ reply: 'Server error.' });
  }
});

app.listen(3000, () => console.log('Running on http://localhost:3000'));