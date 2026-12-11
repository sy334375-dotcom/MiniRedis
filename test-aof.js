const net = require('net');
const enc = (a) => `*${a.length}\r\n` + a.map((x) => `$${Buffer.byteLength(x)}\r\n${x}\r\n`).join('');
const cmds = process.argv[2] === 'write'
  ? [['SET', 'persist', 'hello'], ['SET', 'temp', 'x', 'EX', '60'], ['INCR', 'counter']]
  : [['GET', 'persist'], ['TTL', 'temp'], ['GET', 'counter']];
const c = net.connect(6379, () => {
  cmds.forEach((cmd, i) => setTimeout(() => c.write(enc(cmd)), i * 200));
  setTimeout(() => c.end(), cmds.length * 200 + 200);
});
c.on('data', (d) => console.log(JSON.stringify(d.toString())));