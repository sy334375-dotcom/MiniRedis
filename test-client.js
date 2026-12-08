const net = require('net');

function encode(...args) {
  return `*${args.length}\r\n` +
    args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('');
}

const cmds = [
  ['SET', 'count', '5'],
  ['INCR', 'count'],
  ['GET', 'count'],
  ['EXISTS', 'count'],
  ['DEL', 'count'],
  ['EXISTS', 'count'],
];

const c = net.connect(6379, () => {
  cmds.forEach((cmd, i) => setTimeout(() => c.write(encode(...cmd)), i * 200));
  setTimeout(() => c.end(), cmds.length * 200 + 200);
});
c.on('data', (d) => console.log('reply:', JSON.stringify(d.toString())));