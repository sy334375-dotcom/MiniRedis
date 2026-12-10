const net = require('net');
const { tryParse } = require('./resp');

const store = new Map();

function handle(args, socket) {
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
  } else if (cmd === 'DEL') {
    socket.write(store.delete(args[1]) ? ':1\r\n' : ':0\r\n');
  } else if (cmd === 'EXISTS') {
    socket.write(store.has(args[1]) ? ':1\r\n' : ':0\r\n');
  } else if (cmd === 'INCR') {
    const current = store.has(args[1]) ? Number(store.get(args[1])) : 0;
    if (!Number.isInteger(current)) {
      socket.write('-ERR value is not an integer\r\n');
    } else {
      store.set(args[1], String(current + 1));
      socket.write(`:${current + 1}\r\n`);
    }
  } else {
    socket.write('-ERR unknown command\r\n');
  }
}

const server = net.createServer((socket) => {
  console.log('client connected');
  let buffer = '';

  socket.on('data', (data) => {
    buffer += data.toString();
    try {
      while (true) {
        const result = tryParse(buffer);
        if (!result) break;
        buffer = buffer.slice(result.consumed);
        handle(result.args, socket);
      }
    } catch (err) {
      console.log('error:', err.message);
      socket.write('-ERR internal error\r\n');
    }
  });

  socket.on('close', () => console.log('client disconnected'));
  socket.on('error', (err) => console.log('socket error:', err.message));
});

server.listen(6379, () => console.log('MiniRedis v4 on 6379'));
