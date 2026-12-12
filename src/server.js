const net = require('net');
const fs = require('fs');
const path = require('path');
const { tryParse } = require('./resp');

const AOF_FILE = path.join(__dirname, '..', 'appendonly.aof');
const store = new Map(); // key -> { value, expiresAt }
let replaying = false;
let aofFd = null;

function encode(args) {
  return `*${args.length}\r\n` +
    args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('');
}

function logToAof(args) {
  if (replaying || aofFd === null) return;
  fs.writeSync(aofFd, encode(args));
  if (process.env.FSYNC === 'always') fs.fsyncSync(aofFd);
}

function getEntry(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry;
}

function execute(args) {
  const cmd = args[0].toUpperCase();

  if (cmd === 'PING') return '+PONG\r\n';
  if (cmd === 'CLIENT' || cmd === 'SELECT' || cmd === 'QUIT') return '+OK\r\n';
  if (cmd === 'COMMAND') return '*0\r\n';
  if (cmd === 'INFO') {
    const info = '# Server\r\nredis_version:0.0.0-miniredis\r\n';
    return `$${Buffer.byteLength(info)}\r\n${info}\r\n`;
  }
  if (cmd === 'ECHO') {
    const msg = args[1] || '';
    return `$${Buffer.byteLength(msg)}\r\n${msg}\r\n`;
  }

  if (cmd === 'SET') {
    const [, key, value, ...opts] = args;
    let ttlSec = null;
    let nx = false;
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i].toUpperCase();
      if (o === 'EX') ttlSec = Number(opts[++i]);
      else if (o === 'NX') nx = true;
    }
    if (ttlSec !== null && !(ttlSec > 0)) return '-ERR invalid expire time\r\n';
    if (nx && getEntry(key)) return '$-1\r\n';
    const expiresAt = ttlSec === null ? null : Date.now() + ttlSec * 1000;
    store.set(key, { value, expiresAt });
    logToAof(['SET', key, value]);
    if (expiresAt !== null) logToAof(['PEXPIREAT', key, String(expiresAt)]);
    return '+OK\r\n';
  }

  if (cmd === 'GET') {
    const entry = getEntry(args[1]);
    if (!entry) return '$-1\r\n';
    return `$${Buffer.byteLength(entry.value)}\r\n${entry.value}\r\n`;
  }

  if (cmd === 'DEL') {
    const existed = getEntry(args[1]) !== undefined;
    if (existed) {
      store.delete(args[1]);
      logToAof(['DEL', args[1]]);
    }
    return existed ? ':1\r\n' : ':0\r\n';
  }

  if (cmd === 'EXISTS') return getEntry(args[1]) ? ':1\r\n' : ':0\r\n';

  if (cmd === 'INCR') {
    const entry = getEntry(args[1]);
    const current = entry ? Number(entry.value) : 0;
    if (!Number.isInteger(current)) return '-ERR value is not an integer\r\n';
    store.set(args[1], {
      value: String(current + 1),
      expiresAt: entry ? entry.expiresAt : null,
    });
    logToAof(['INCR', args[1]]);
    return `:${current + 1}\r\n`;
  }

  if (cmd === 'EXPIRE') {
    const entry = getEntry(args[1]);
    if (!entry) return ':0\r\n';
    entry.expiresAt = Date.now() + Number(args[2]) * 1000;
    logToAof(['PEXPIREAT', args[1], String(entry.expiresAt)]);
    return ':1\r\n';
  }

  if (cmd === 'PEXPIREAT') {
    const entry = getEntry(args[1]);
    if (!entry) return ':0\r\n';
    entry.expiresAt = Number(args[2]);
    logToAof(['PEXPIREAT', args[1], args[2]]);
    return ':1\r\n';
  }

  if (cmd === 'TTL') {
    const entry = getEntry(args[1]);
    if (!entry) return ':-2\r\n';
    if (entry.expiresAt === null) return ':-1\r\n';
    return `:${Math.ceil((entry.expiresAt - Date.now()) / 1000)}\r\n`;
  }

  console.log('unknown command:', args.join(' '));
  return '-ERR unknown command\r\n';
}

function loadAof() {
  if (!fs.existsSync(AOF_FILE)) return;
  const text = fs.readFileSync(AOF_FILE, 'utf8');
  let pos = 0;
  replaying = true;
  while (pos < text.length) {
    const r = tryParse(text.slice(pos));
    if (!r) break;
    pos += r.consumed;
    execute(r.args);
  }
  replaying = false;
  if (pos < text.length) {
    console.log('AOF: truncating incomplete trailing command');
    fs.truncateSync(AOF_FILE, Buffer.byteLength(text.slice(0, pos)));
  }
  console.log(`AOF: replayed, ${store.size} keys`);
}

loadAof();
aofFd = fs.openSync(AOF_FILE, 'a');

// fsync har second (FSYNC=always ho toh har write pe upar hota hai)
setInterval(() => fs.fsyncSync(aofFd), 1000);

// active expiry: jo key kabhi padhi nahi gayi, use bhi saaf karo
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt !== null && now >= entry.expiresAt) store.delete(key);
  }
}, 1000);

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
        socket.write(execute(result.args));
      }
    } catch (err) {
      console.log('error:', err.message);
      socket.write('-ERR internal error\r\n');
    }
  });

  socket.on('close', () => console.log('client disconnected'));
  socket.on('error', (err) => console.log('socket error:', err.message));
});

server.listen(6379, () => console.log('MiniRedis v7b on 6379'));
