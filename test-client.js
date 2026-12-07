const net = require('net');

function encode(...args) {
  return `*${args.length}\r\n` +
    args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('');
}

const c = net.connect(6379, () => {
  c.write(encode('SET', 'name', 'satish'));
  setTimeout(() => c.write(encode('GET', 'name')), 200);
  setTimeout(() => c.write(encode('GET', 'nokey')), 400);
  setTimeout(() => c.end(), 600);
});
c.on('data', (d) => console.log('reply:', JSON.stringify(d.toString())));