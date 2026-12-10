const net = require('net');
const { tryParse } = require('./resp');

const store = new Map(); // key -> { value, expiresAt }

function getEntry(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry;
}

function handle(args, socket) {
  const cmd = args[0].toUpperCase();

  if (cmd === 'PING') {
    socket.write('+PONG\r\n');
  } else if (cmd === 'SET') {
    store.set(args[1], { value: args[2], expiresAt: null });
    socket.write('+OK\r\n');
  } else if (cmd === 'GET') {
    const entry = getEntry(args[1]);
    if (!entry) {
      socket.write('$-1\r\n');
    } else {
      socket.write(`$${Buffer.byteLength(entry.value)}\r\n${entry.value}\r\n`);
    }
  } else if (cmd === 'DEL') {
    const existed = getEntry(args[1]) !== undefined;
    store.delete(args[1]);
    socket.write(existed ? ':1\r\n' : ':0\r\n');
  } else if (cmd === 'EXISTS') {
    socket.write(getEntry(args[1]) ? ':1\r\n' : ':0\r\n');
  } else if (cmd === 'INCR') {
    const entry = getEntry(args[1]);
    const current = entry ? Number(entry.value) : 0;
    if (!Number.isInteger(current)) {
      socket.write('-ERR value is not an integer\r\n');
    } else {
      store.set(args[1], {
        value: String(current + 1),
        expiresAt: entry ? entry.expiresAt : null,
      });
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

server.listen(6379, () => console.log('MiniRedis v6a on 6379'));
