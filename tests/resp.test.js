const { tryParse } = require('../src/resp');

test('parses a complete command', () => {
  expect(tryParse('*1\r\n$4\r\nPING\r\n')).toEqual({ args: ['PING'], consumed: 14 });
});

test('parses SET with three arguments', () => {
  const r = tryParse('*3\r\n$3\r\nSET\r\n$4\r\nname\r\n$6\r\nsatish\r\n');
  expect(r.args).toEqual(['SET', 'name', 'satish']);
});

test('returns null for a partial command', () => {
  expect(tryParse('*3\r\n$3\r\nSE')).toBeNull();
});

test('returns null when the value is cut short', () => {
  expect(tryParse('*2\r\n$3\r\nGET\r\n$4\r\nna')).toBeNull();
});

test('reports consumed so a second command can follow', () => {
  const buf = '*1\r\n$4\r\nPING\r\n*1\r\n$4\r\nPING\r\n';
  const first = tryParse(buf);
  expect(first.consumed).toBe(14);
  expect(tryParse(buf.slice(first.consumed)).args).toEqual(['PING']);
});