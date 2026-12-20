export function sample() {
  const days = Array.from({ length: 365 }, (_, i) => {
    const count = (i * 31 + i * i * 3 + Math.floor(i / 7) * 5) % 19;
    const level = count < 6 ? 0 : Math.ceil((count - 5) / 4);
    return {
      date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
      count: level ? count : 0,
      level,
    };
  });
  return {
    days,
    total: days.reduce((a, d) => a + d.count, 0),
    commits: days.reduce((a, d) => a + d.count, 0) - 89,
    prs: 62,
    issues: 27,
    stars: 108,
    repos: 34,
    languages: {
      Dart: 35,
      TypeScript: 26,
      JavaScript: 17,
      Java: 12,
      PHP: 6,
      CSS: 4,
    },
  };
}
export function streaks(days) {
  let best = [],
    run = [];
  for (const [i, d] of days.entries()) {
    if (d.count) {
      run.push(i);
      if (run.length > best.length) best = run.slice();
    } else if (i !== days.length - 1) run = [];
  }
  return { best, run };
}
export function shares(map) {
  let items = Object.entries(map)
    .filter((x) => x[1] > 0)
    .sort((a, b) => b[1] - a[1]);
  if (items.length > 6)
    items = items
      .slice(0, 5)
      .concat([["Other", items.slice(5).reduce((s, x) => s + x[1], 0)]]);
  const total = items.reduce((s, x) => s + x[1], 0);
  const parts = items.map(([name, n]) => ({
    name,
    pct: Math.floor((n * 100) / total),
    fraction: ((n * 100) / total) % 1,
  }));
  const remainder = 100 - parts.reduce((s, x) => s + x.pct, 0);
  for (const x of [...parts]
    .sort((a, b) => b.fraction - a.fraction)
    .slice(0, remainder))
    x.pct++;
  return parts;
}
export const letters = Object.fromEntries(
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    .split("")
    .map((c, i) => [
      c,
      [
        "0e11111f111111",
        "1e11111e11111e",
        "0f10101010100f",
        "1e11111111111e",
        "1f10101e10101f",
        "1f10101e101010",
        "0f10101711110f",
        "1111111f111111",
        "1f04040404041f",
        "0702020212120c",
        "11121418141211",
        "1010101010101f",
        "111b1515111111",
        "11191513111111",
        "0e11111111110e",
        "1e11111e101010",
        "0e11111115120d",
        "1e11111e141211",
        "0f10100e01011e",
        "1f040404040404",
        "1111111111110e",
        "11111111110a04",
        "11111115151b11",
        "11110a040a1111",
        "11110a04040404",
        "1f01020408101f",
        "0e11131519110e",
        "040c040404040e",
        "0e11010204081f",
        "1e01010e01011e",
        "02060a121f0202",
        "1f10101e01011e",
        "0e10101e11110e",
        "1f010204080808",
        "0e11110e11110e",
        "0e11110f01010e",
      ][i]
        .match(/../g)
        .map((x) => parseInt(x, 16)),
    ]),
);
