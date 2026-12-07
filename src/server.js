const net = require('net');

const server = net.createServer((socket) => {
  console.log('client connected');

  socket.on('data', (data) => {
    console.log(JSON.stringify(data.toString()));
    socket.write('+PONG\r\n');
  });

  socket.on('close', () => console.log('client disconnected'));
  socket.on('error', (err) => console.log('socket error:', err.message));
});

server.listen(6379, () => console.log('MiniRedis on 6379'));