const net = require('net');

const c = net.connect(6379, () => {
  c.write('*3\r\n$3\r\nSE');
  setTimeout(() => c.write('T\r\n$4\r\nname\r\n$6\r\nsatish\r\n'), 300);
  setTimeout(
    () => c.write('*2\r\n$3\r\nGET\r\n$4\r\nname\r\n*1\r\n$4\r\nPING\r\n'),
    600
  );
  setTimeout(() => c.end(), 1000);
});
c.on('data', (d) => console.log('reply:', JSON.stringify(d.toString())));