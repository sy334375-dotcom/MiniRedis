# MiniRedis

A Redis-like in-memory database built from scratch in Node.js, with no Redis libraries.

## Features
- TCP server speaking the RESP protocol
- Commands: PING, SET (with EX / NX), GET, DEL, EXISTS, INCR, EXPIRE, TTL
- Lazy and active key expiry
- Append-only file (AOF) persistence with replay on startup
- Handles partial and pipelined commands

## Run
npm install
npm run dev
