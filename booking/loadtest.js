const SEATS = 100;
const USERS = 1000;
const RUN = Date.now(); // har run ki alag seats, purani holds se takrao nahi

(async () => {
  const t0 = Date.now();
  const results = await Promise.all(
    Array.from({ length: USERS }, (_, i) => {
      const seat = `${RUN}-${i % SEATS}`;
      return fetch(`http://localhost:3000/seats/${seat}/hold?user=u${i}`, { method: 'POST' })
        .then((r) => ({ seat, status: r.status }))
        .catch(() => ({ seat, status: 0 }));
    })
  );

  const byStatus = {};
  const winners = new Map();
  for (const r of results) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    if (r.status === 200) winners.set(r.seat, (winners.get(r.seat) || 0) + 1);
  }
  const held = byStatus[200] || 0;
  const oversold = [...winners.values()].filter((n) => n > 1).length;

  console.log({
    users: USERS,
    seats: SEATS,
    held,
    seatsHeldByMoreThanOneUser: oversold,
    byStatus, // 200 = hold mila, 409 = seat pehle se held, 500 = server error, 0 = connect nahi hua
    ms: Date.now() - t0,
  });
})();