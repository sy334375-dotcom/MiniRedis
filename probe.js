const net = require('net');

const enc = (a) =>
  `*${a.length}\r\n` + a.map((x) => `$${Buffer.byteLength(x)}\r\n${x}\r\n`).join('');

const c = net.connect(6379, () => {
  c.write(enc(['CLIENT', 'SETINFO', 'LIB-NAME', 'x']));
  setTimeout(() => c.write(enc(['ECHO', 'hi'])), 200);
  setTimeout(() => c.end(), 600);
});
c.on('data', (d) => console.log(JSON.stringify(d.toString())));