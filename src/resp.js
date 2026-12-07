function parseCommand(str) {
  const lines = str.split('\r\n');
  const count = parseInt(lines[0].slice(1)); // "*3" se 3
  const args = [];
  for (let i = 0; i < count; i++) {
    args.push(lines[2 + i * 2]);
  }
  return args; // ['SET', 'name', 'satish']



  // TODO: "*3\r\n$3\r\nSET\r\n$4\r\nname\r\n$6\r\nsatish\r\n"
  //       se ['SET', 'name', 'satish'] return karo
}

module.exports = { parseCommand };