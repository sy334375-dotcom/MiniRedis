const net = require('net');
const enc = (a) => `*${a.length}\r\n` + a.map((x) => `$${Buffer.byteLength(x)}\r\n${x}\r\n`).join('');
const steps = [
  [0, ['SET', 'seat:1', 'u1', 'EX', '3', 'NX']],
  [200, ['SET', 'seat:1', 'u2', 'EX', '3', 'NX']],
  [3500, ['SET', 'seat:1', 'u2', 'EX', '3', 'NX']],
];
const c = net.connect(6379, () => {
  steps.forEach(([d, cmd]) => setTimeout(() => c.write(enc(cmd)), d));
  setTimeout(() => c.end(), 3800);
});
c.on('data', (d) => console.log(JSON.stringify(d.toString())));