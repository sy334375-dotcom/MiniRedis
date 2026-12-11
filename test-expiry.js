const net = require('net');

const steps = [
  [0, ['SET', 'a', '1']],
  [200, ['EXPIRE', 'a', '2']],
  [400, ['TTL', 'a']],
  [2900, ['GET', 'a']],
  [3100, ['TTL', 'a']],
];

function encode(args) {
  return `*${args.length}\r\n` +
    args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('');
}

const sent = [];
const c = net.connect(6379, () => {
  steps.forEach(([delay, cmd]) =>
    setTimeout(() => { sent.push(cmd.join(' ')); c.write(encode(cmd)); }, delay));
  setTimeout(() => c.end(), 3500);
});
c.on('data', (d) => console.log(sent.shift().padEnd(14), '->', JSON.stringify(d.toString())));