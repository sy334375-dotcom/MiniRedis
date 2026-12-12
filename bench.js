const net = require('net');

const N = 20000;
const CLIENTS = 20;

const enc = (a) =>
  `*${a.length}\r\n` + a.map((x) => `$${Buffer.byteLength(x)}\r\n${x}\r\n`).join('');

const t0 = Date.now();

const worker = () =>
  new Promise((resolve) => {
    const c = net.connect(6379);
    let i = 0;
    const next = () => {
      if (i++ >= N / CLIENTS) {
        c.end();
        return resolve();
      }
      c.write(enc(['SET', `k${Math.random()}`, 'v']));
    };
    c.on('connect', next);
    c.on('data', next);
  });

Promise.all(Array.from({ length: CLIENTS }, worker)).then(() => {
  const s = (Date.now() - t0) / 1000;
  console.log(`${N} SETs, ${CLIENTS} clients: ${s}s = ${Math.round(N / s)} ops/s`);
});