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
