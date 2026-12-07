const net = require('net');

const c = net.connect(6379, () => c.write('*1\r\n$4\r\nPING\r\n'));
c.on('data', (d) => {
  console.log('reply:', JSON.stringify(d.toString()));
  c.end();
});