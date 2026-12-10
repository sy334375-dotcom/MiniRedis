const { tryParse } = require('./src/resp');

console.log(tryParse('*1\r\n$4\r\nPING\r\n'));
console.log(tryParse('*3\r\n$3\r\nSE'));
console.log(tryParse('*3\r\n$3\r\nSET\r\n$4\r\nname\r\n$6\r\nsatish\r\n'));