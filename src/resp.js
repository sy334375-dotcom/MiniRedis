function parseCommand(str) {
  const lines = str.split('\r\n');
  const count = parseInt(lines[0].slice(1));
  const args = [];
  for (let i = 0; i < count; i++) {
    args.push(lines[2 + i * 2]);
  }
  return args;
}

// Poori command mili toh { args, consumed }, adhoori ho toh null
function tryParse(buf) {
  let pos = buf.indexOf('\r\n');
  if (pos === -1) return null;            // pehli line hi poori nahi aayi

  const count = parseInt(buf.slice(1, pos)); // "*3" se 3
  pos += 2;                                  // \r\n ke baad

  const args = [];
  for (let i = 0; i < count; i++) {
    const lineEnd = buf.indexOf('\r\n', pos);
    if (lineEnd === -1) return null;         // "$n" wali line adhoori

    const len = parseInt(buf.slice(pos + 1, lineEnd)); // "$6" se 6
    const start = lineEnd + 2;               // word yahan se shuru
    if (buf.length < start + len + 2) return null; // word adhoora hai

    args.push(buf.slice(start, start + len));
    pos = start + len + 2;                   // agle element pe
  }
  return { args, consumed: pos };
}

module.exports = { parseCommand, tryParse };