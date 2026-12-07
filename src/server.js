const net = require('net');
const { parseCommand } = require('./resp');

const store = new Map();

const server = net.createServer((socket) => {
  console.log('client connected');

  socket.on('data', (data) => {
    const args = parseCommand(data.toString());
    const cmd = args[0].toUpperCase();

    if (cmd === 'PING') {
      socket.write('+PONG\r\n');
    } else if (cmd === 'SET') {
      store.set(args[1], args[2]);
      socket.write('+OK\r\n');
    } else if (cmd === 'GET') {
      const value = store.get(args[1]);
      if (value === undefined) {
        socket.write('$-1\r\n');
      } else {
        socket.write(`$${Buffer.byteLength(value)}\r\n${value}\r\n`);
      }
    } else {
      socket.write('-ERR unknown command\r\n');
    }
  });

  socket.on('close', () => console.log('client disconnected'));
  socket.on('error', (err) => console.log('socket error:', err.message));
});

server.listen(6379, () => console.log('MiniRedis on 6379'));