const express = require('express');
const Redis = require('ioredis');

const redis = new Redis(6379, '127.0.0.1', { enableReadyCheck: false, protocol: 2 });
redis.on('error', (e) => console.log('redis error:', e.message));
const app = express();

let errCount = 0;
function fail(res, where, e) {
  if (errCount++ < 3) console.log(`${where} error:`, e.message);
  res.status(500).json({ error: e.message });
}

// Seat hold: 5 minute ke liye, sirf tab jab seat pehle se held na ho
app.post('/seats/:id/hold', async (req, res) => {
  try {
    const ok = await redis.set(`hold:${req.params.id}`, req.query.user, 'EX', 300, 'NX');
    res.status(ok === 'OK' ? 200 : 409).json({ held: ok === 'OK' });
  } catch (e) {
    fail(res, 'hold', e);
  }
});

// Confirm: sirf wahi user jisne hold kiya tha
app.post('/seats/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const holder = await redis.get(`hold:${id}`);
    if (holder !== req.query.user) return res.status(409).json({ confirmed: false });
    const ok = await redis.set(`booked:${id}`, holder, 'NX');
    if (ok === 'OK') await redis.del(`hold:${id}`);
    res.status(ok === 'OK' ? 200 : 409).json({ confirmed: ok === 'OK' });
  } catch (e) {
    fail(res, 'confirm', e);
  }
});

app.get('/seats/:id', async (req, res) => {
  try {
    const booked = await redis.get(`booked:${req.params.id}`);
    const holder = await redis.get(`hold:${req.params.id}`);
    res.json({ booked, holder });
  } catch (e) {
    fail(res, 'get', e);
  }
});

app.listen(3000, () => console.log('booking on 3000'));