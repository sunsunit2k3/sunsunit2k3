import fs from "node:fs";
import assert from "node:assert/strict";
import { SaxesParser } from "saxes";
import sharp from "sharp";
import { streaks, shares } from "./model.mjs";
const md = fs.readFileSync("README.md", "utf8");
const paths = [...md.matchAll(/(?:src|srcset)="(profile\/cards\/[^"]+)"/g)].map(
  (m) => m[1],
);
assert.equal(new Set(paths).size, 32);
assert.equal(md.match(/ alt="[^"]+"/g)?.length, 16);
// Each row fills the available width. SVG padding provides a consistent
// visual gap without changing the row's outer edges.
const layoutRows = [...md.matchAll(/<p align="left">\s*([\s\S]*?)\s*<\/p>/g)];
assert.equal(layoutRows.length, 10);
for (const [, row] of layoutRows) {
  const cells = [...row.matchAll(/<img src="([^"]+)" width="(\d+)%" alt="/g)];
  assert(cells.length === 1 || cells.length === 2 || cells.length === 4);
  assert.equal(
    cells.reduce((sum, cell) => sum + Number(cell[2]), 0),
    100,
  );
  assert.doesNotMatch(
    row,
    /<\/picture>\s+<(?:picture|a)\b|<\/a>\s+<(?:picture|a)\b/,
  );
  const n = cells.length;
  const slot = 1280 / n;
  const cardWidth = n === 1 ? 1280 : n === 2 ? 630 : 305;
  let previousRight = 0;
  for (const [i, [, file, percent]] of cells.entries()) {
    assert.equal(Number(percent), 100 / n);
    for (const theme of ["light", "dark"]) {
      const svg = fs.readFileSync(
        file.replace("-light.svg", "-" + theme + ".svg"),
        "utf8",
      );
      const [, x, width] = svg.match(/viewBox="(-?[\d.]+) 0 ([\d.]+) [\d.]+"/);
      assert.equal(Number(width), slot);
      const inset = n === 1 ? 0 : ((slot - cardWidth) * i) / (n - 1);
      assert.equal(Number(x) || 0, -inset || 0);
      const firstRect = svg.match(/<rect x="1" y="1" width="(\d+)"/);
      assert.equal(Number(firstRect[1]), cardWidth - 2);
      if (theme === "light") {
        const left = slot * i + inset;
        assert.equal(left - previousRight, i === 0 ? 0 : 20);
        previousRight = left + cardWidth;
      }
    }
  }
  assert.equal(previousRight, 1280);
}
for (const path of paths) {
  const svg = fs.readFileSync(path, "utf8");
  const parser = new SaxesParser({ xmlns: true });
  parser.on("opentag", (tag) =>
    assert(
      ["svg", "title", "style", "rect", "g", "text", "path"].includes(
        tag.local,
      ),
    ),
  );
  parser.write(svg).close();
  assert.match(svg, /data:font\/woff2;base64,d09GMg/);
  assert.match(svg, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(
    svg.replace(/base64,[^)]*/g, ""),
    /NaN|undefined|href=|url\((?!data:)/,
  );
  const result = await sharp(Buffer.from(svg)).resize(150).png().toBuffer();
  assert(result.length > 100);
}
assert.deepEqual(streaks([1, 1, 0, 1, 0].map((count) => ({ count }))), {
  best: [0, 1],
  run: [3],
});
assert.deepEqual(streaks([{ count: 0 }]), { best: [], run: [] });
assert.equal(
  shares({ a: 1, b: 1, c: 1 }).reduce((s, x) => s + x.pct, 0),
  100,
);
console.log(
  "Passed XML, rasterization, embedded font and motion checks for all 32 SVGs.",
);
