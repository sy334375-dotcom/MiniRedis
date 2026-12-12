# MiniRedis

A Redis-like in-memory database built from scratch in Node.js, with no Redis libraries. It speaks the RESP protocol over TCP.

## Features
- RESP parser that handles partial and pipelined commands
- Commands: PING, SET (EX, NX), GET, DEL, EXISTS, INCR, EXPIRE, PEXPIREAT, TTL
- Lazy and active key expiry
- Append-only file (AOF) persistence, replayed on startup
- Incomplete trailing AOF command is truncated after a crash

## Run

    npm install
    npm run dev

Server listens on port 6379. Run tests with `npm test`.

## Design
- **Single-threaded event loop:** commands run one at a time, so SET NX and INCR are atomic without locks.
- **Framing:** each socket keeps a buffer; a command runs only once it is fully received.
- **Expiry:** expired keys are removed on access (lazy) and by a periodic sweep (active).
- **Persistence:** every write is appended to appendonly.aof in RESP format. EXPIRE is stored as an absolute timestamp (PEXPIREAT), so TTLs survive restarts correctly.
- **Durability:** fsync every second by default; set FSYNC=always to fsync on every write.

## Benchmark
20,000 SETs from 20 concurrent clients on my laptop:

| Mode | ops/s |
|------|-------|
| fsync every second | <your number> |
| FSYNC=always | <your number> |

## Booking demo
`booking/` is an Express service that uses MiniRedis through the `ioredis` client (`protocol: 2`) for seat holds (`SET ... EX 300 NX`).

Load test: 1000 concurrent hold requests on 100 seats -> <held> holds granted, <rejected> rejected, 0 seats held by more than one user (<ms> ms).

## Limitations
- Only string values
- No AOF rewrite or compaction
- Lengths are counted in JS characters, not bytes, for non-ASCII values
- Not tested with redis-cli yet "Works with the ioredis client (RESP2)"
