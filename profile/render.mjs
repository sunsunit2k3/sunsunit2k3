import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import sharp from "sharp";
import * as logos from "simple-icons";
import subset from "subset-font";
import { sample, shares, streaks, letters } from "./model.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = (p) => JSON.parse(fs.readFileSync("profile/" + p));
const cfg = read("config.json");
const cached = fs.existsSync("profile/data/github.json")
  ? read("data/github.json")
  : null;
const demo = cached?.username !== cfg.username;
const data = demo ? sample() : cached;
const font = fs.readFileSync(
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2",
);
const photo = await sharp("profile/" + cfg.photo)
  .resize(40, 40)
  .ensureAlpha()
  .raw()
  .toBuffer();
const name = cfg.name
  .normalize("NFD")
  .replace(/\p{M}/gu, "")
  .toUpperCase()
  .replaceAll("Đ", "D");
if (!/^[A-Z0-9 ]{1,8}$/.test(name) || cfg.stack.length > 16)
  throw Error("Check name and stack limits");
const icons = Object.fromEntries(
  Object.values(logos).map((i) => [i.slug, i.path]),
);
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const number = (n) => n.toLocaleString("en-US");
const rows = [];
fs.mkdirSync("profile/cards", { recursive: true });
const generated = new Set();
for (const dark of [false, true]) {
  const theme = dark ? "dark" : "light";
  const [bg, border, ink, muted, ...q] = (
    dark
      ? "091422 28465E E8F6FF 91ACC4 13263C 15506A 128AA4 16CBDF 79F4FF"
      : "F3F9FF B8D4E7 102C48 48657C DFEEF7 B5E5EB 62CBDA 0086A0 075976"
  )
    .split(" ")
    .map((x) => "#" + x);
  const accent = dark ? q[4] : q[3];
  const violet = dark ? "#A78BFA" : "#7046CE";
  const colors = dark
    ? ["#3CE7F3", "#A78BFA", "#60A5FA", "#4ADE80", "#FBBF24", "#F472B6"]
    : ["#0089A6", "#8053DA", "#3479C5", "#25884C", "#C18715", "#C45192"];
  const columnsUsed = new Map();
  const rect = (x, y, w, h, fill, r = 3, extra = "") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const sq = (x, y, s, c, delay, kind = "pop", r = 2) =>
    rect(x, y, s, s, c, r, delay == null ? "" : anim(delay, kind));
  const anim = (delay, kind = "pop") =>
    `class="${kind}" style="animation-delay:${Math.round(delay)}ms"`;
  const group = (body, d = 0, k = "pop") => `<g ${anim(d, k)}>${body}</g>`;
  const t = (
    x,
    y,
    value,
    size = 22,
    fill = ink,
    anchor = "start",
    max = Infinity,
  ) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-size="${Math.min(size, Math.floor(max / (0.61 * String(value).length)))}">${escape(value)}</text>`;
  const arrow = (x, y, c = accent) =>
    `<path d="M${x} ${y}l18 -18m-16 0h16v16" stroke="${c}" stroke-width="3" fill="none"/>`;
  function logo(label, x, y, s, c) {
    const key = label.toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = icons[key === "nodejs" ? "nodedotjs" : key];
    const alt = {
      linkedin:
        "M3 9h3v12H3zM3 3h3v3H3zM10 21V9h3v2q7-6 8 3v7h-3v-7q-2-5-5 0v7z",
      email: "M2 5h20v14H2zM2 6l10 8L22 6",
      java: "M4 11h13v4q0 5-6 5H9q-5 0-5-5zM17 12h2q5 2-2 5M3 23h17M10 9Q5 6 12 2M14 9q-2-2 2-5",
      postgis: "M12 22Q-4 3 12 2Q28 3 12 22ZM9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
      aws: "M6 18a4 4 0 0 1 0-8a6 6 0 0 1 12 0a4 4 0 0 1 0 8Z M9 13l3-3 3 3M12 10v11",
    };
    return `<path transform="translate(${x} ${y}) scale(${s / 24})" fill="${path ? c : "none"}" stroke="${path ? "none" : c}" stroke-width="1.65" stroke-linejoin="round" d="${path || alt[key] || "M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18"}"/>`;
  }
  function title(label, w = 1280, right = "") {
    return group(
      many(4, (i) =>
        sq(
          36 + (i % 2) * 13,
          32 + Math.floor(i / 2) * 13,
          10,
          i === 3 ? violet : q[i + 1],
          i * 60,
        ),
      ) +
        t(76, 54, label, 28) +
        t(w - 36, 52, right, 18, muted, "end"),
      0,
    );
  }
  const badge = demo ? "Sample data" : "";
  async function card(id, w, h, alt, body, href = "") {
    const chars = [...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)]
      .map((m) =>
        m[1]
          .replaceAll("&amp;", "&")
          .replaceAll("&gt;", ">")
          .replaceAll("&lt;", "<")
          .replaceAll("&quot;", '"'),
      )
      .join("");
    const encoded = (
      await subset(font, [...new Set(chars)].join(""), {
        targetFormat: "woff2",
      })
    ).toString("base64");
    const css = `@font-face{font-family:JB;src:url(data:font/woff2;base64,${encoded}) format('woff2')}text{font-family:JB,monospace;font-variant-ligatures:none}
 .wave,.pop,.drop,.flip,.line,.glow{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite both}
 .drop{animation-name:drop}.flip{animation-name:flip}.line{animation-name:line;transform-origin:top}.glow{animation-name:glow}
 .wave{animation-name:wave} @keyframes wave{0%,88%,100%{opacity:0}3%,82%{opacity:1}}
 @keyframes pop{0%,88%,100%{opacity:0;transform:scale(.55)}3%{opacity:1;transform:scale(1.07)}5%,82%{opacity:1;transform:scale(1)}}
 @keyframes drop{0%{opacity:0;transform:translateY(-28px)}4%,82%{opacity:1;transform:none}88%,100%{opacity:0}}
 @keyframes flip{0%,88%,100%{opacity:0;transform:rotateY(90deg)}5%,82%{opacity:1;transform:none}}
 @keyframes line{0%,88%,100%{transform:scaleY(0)}10%,82%{transform:scaleY(1)}}
 @keyframes glow{0%,88%,100%{opacity:0;transform:scale(.3)}3%,10%,18%,82%{opacity:1;transform:none;fill:${accent}}14%{fill:${dark ? "#E0FCFF" : "#3AE5EE"};transform:scale(1.09)}}
 @media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
    // All rows occupy exactly 1280 units. The inner gaps are transparent
    // space inside the SVG slots, so GFM's inline image spacing cannot
    // shrink an entire row or push the last card onto a new line.
    const columns = w === 1280 ? 1 : w === 630 ? 2 : 4;
    const column = (columnsUsed.get(w) || 0) % columns;
    columnsUsed.set(w, (columnsUsed.get(w) || 0) + 1);
    const slot = 1280 / columns;
    const inset = columns === 1 ? 0 : ((slot - w) * column) / (columns - 1);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${slot}" height="${h}" viewBox="${-inset} 0 ${slot} ${h}" role="img"><title>${escape(alt)}</title><style>${css}</style>${rect(1, 1, w - 2, h - 2, bg, 22, `stroke="${border}" stroke-width="2"`)}${body}</svg>`;
    const file = `${id}-${theme}.svg`;
    generated.add(file);
    fs.writeFileSync("profile/cards/" + file, svg);
    if (!dark)
      rows.push({
        id,
        alt,
        href,
        width: 100 / columns,
      });
  }
  const tones = dark
    ? ["#103147", "#17546A", q[2], q[3], q[4], "#A4F7FF", "#D9FCFF"]
    : ["#093852", q[4], "#066C88", q[3], "#29ADC0", q[2], q[1]];
  const diagonals = Array(79).fill("");
  many(1600, (i) => {
    const v = photo[i * 4],
      a = photo[i * 4 + 3],
      x = i % 40,
      y = i >> 0;
    diagonals[x + Math.floor(i / 40)] += sq(
      34 + 9 * x,
      31 + 9 * Math.floor(y / 40),
      7.65,
      a < 120
        ? q[0]
        : tones[[36, 68, 95, 119, 148, 178].filter((k) => v > k).length],
      null,
      "pop",
      1.6,
    );
    return "";
  });
  let hero = diagonals.map((body, i) => group(body, i * 12, "wave")).join("");
  hero += group(
    t(450, 66, "@" + cfg.username, 23, accent) +
      t(1232, 66, "main", 20, muted, "end") +
      sq(1157, 52, 12, accent),
    80,
  );
  const step = 16,
    offset = Math.floor((48 - (name.length * 6 - 1)) / 2);
  hero += many(48 * 11, (i) => {
    const x = i % 48,
      y = Math.floor(i / 48),
      col = x - offset,
      letter = name[Math.floor(col / 6)];
    const lit = letters[letter]?.[y - 2] & (16 >> col % 6);
    const r = (Math.sin(i * 452.9) * 10000) % 1;
    const px = 452 + step * x,
      py = 100 + y * step;
    return (
      sq(
        px,
        py,
        13,
        r > 0.94 ? q[2] : r > 0.55 ? q[1] : q[0],
        null,
        "pop",
        2.5,
      ) +
      (lit ? sq(px, py, 13, accent, 300 + 24 * x + 12 * y, "glow", 2.5) : "")
    );
  });
  hero += group(
    t(450, 334, cfg.role, 31, ink, "start", 786) +
      t(450, 378, cfg.location, 23, muted) +
      many(5, (i) => sq(1116 + i * 23, 361, 17, q[i], 650 + i * 100)),
    400,
  );
  await card(
    "header",
    1280,
    420,
    `${cfg.fullName} / ${cfg.name} — ${cfg.role}, ${cfg.location}`,
    hero,
  );
  let log =
    title("git log --graph", 1280, "about me") +
    rect(49, 106, 4, 174, q[2], 1, anim(120, "line"));
  cfg.about.forEach(([msg, date], i) => {
    const y = 112 + i * 57;
    const hash = createHash("sha1").update(msg).digest("hex").slice(0, 7);
    log += group(
      sq(39, y - 17, 24, bg) +
        sq(43, y - 13, 16, i ? q[2] : accent) +
        t(83, y + 3, hash, 22, accent) +
        (!i ? t(206, y + 3, "(HEAD -> main)", 21, accent) : "") +
        t(i ? 206 : 407, y + 3, msg, 23, ink, "start", i ? 850 : 658) +
        t(1240, y + 3, date, 21, muted, "end"),
      120 + 380 * i,
    );
  });
  await card(
    "about",
    1280,
    328,
    cfg.about.map((a) => a.join(" · ")).join(" / "),
    log,
  );
  const stack = cfg.stack
    .map((item, i) => {
      const x = 35 + (i % 8) * 153,
        y = 86 + Math.floor(i / 8) * 152;
      return group(
        rect(x, y, 139, 139, q[0], 14) +
          logo(item, x + 45, y + 25, 49, i % 3 === 1 ? violet : accent) +
          t(x + 69.5, y + 113, item, 20, ink, "middle", 128),
        i * 84,
        "flip",
      );
    })
    .join("");
  await card(
    "stack",
    1280,
    107 + 152 * Math.ceil(cfg.stack.length / 8),
    "Stack — " + cfg.stack.join(", "),
    title("Tech stack") + stack,
  );
  const metrics = ["commits", "prs", "issues", "stars", "repos"].map(
    (k) => data[k],
  );
  const labels = ["Commits", "PRs", "Issues", "Stars", "Repos"];
  let stats = title("GitHub stats", 630, badge);
  metrics.forEach((v, i) => {
    const x = 95 + 110 * i,
      h = Math.ceil(
        (9 * Math.log1p(v)) / Math.max(1, Math.log1p(Math.max(...metrics))),
      );
    stats += group(
      t(x, 356, labels[i], 20, muted, "middle") +
        t(x, 302 - h * 23, number(v), 25, ink, "middle", 100),
      250 + i * 100 + h * 69,
    );
    stats += many(h * 3, (j) =>
      sq(
        x - 32 + 23 * (j % 3),
        296 - 23 * Math.floor(j / 3),
        19,
        q[4 - Math.floor(j / 9)],
        i * 118 + j * 32,
        "drop",
        3,
      ),
    );
  });
  await card(
    "stats",
    630,
    394,
    [badge, ...labels.map((l, i) => l + " " + metrics[i])]
      .filter(Boolean)
      .join(" · "),
    stats,
  );
  const parts = shares(data.languages);
  const blocks = parts.flatMap((p, i) => Array(p.pct).fill(colors[i]));
  let lang =
    title("Languages", 630, badge) +
    many(100, (i) =>
      sq(
        36 + (i % 10) * 27,
        89 + 27 * Math.floor(i / 10),
        23,
        blocks[i] || q[0],
        i * 14,
        "pop",
        4,
      ),
    );
  parts.forEach(({ name, pct }, i) => {
    const y = 117 + i * 43;
    lang += group(
      sq(337, y - 15, 15, colors[i]) +
        t(366, y, name, 21, ink, "start", 157) +
        t(594, y, pct + "%", 21, muted, "end"),
      i * 170,
    );
  });
  if (!parts.length) lang += t(340, 221, "No language data", 21, muted);
  await card(
    "languages",
    630,
    394,
    [badge, ...parts.map((p) => p.name + " " + p.pct + "%")]
      .filter(Boolean)
      .join(" · "),
    lang,
  );
  const { days, total } = data,
    { run, best } = streaks(days);
  const date = (i) => new Date(days[i].date + "T00:00:00Z");
  const fmt = (i) =>
    date(i).toLocaleString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
    });
  const range = (a) =>
    a.length
      ? fmt(a[0]) + (a.length > 1 ? " - " + fmt(a.at(-1)) : "")
      : "No active days";
  const start = date(0).getUTCDay(),
    pitch = 16;
  let graph = title(
    "Contribution streak",
    1280,
    [badge, days[0].date + " / " + days.at(-1).date]
      .filter(Boolean)
      .join("   ·   "),
  );
  let last = -100;
  days.forEach((d, i) => {
    const x = 39 + Math.floor((i + start) / 7) * pitch,
      y = 128 + ((i + start) % 7) * pitch;
    if ((!i || date(i).getUTCDate() === 1) && x - last > 53 && x < 850) {
      graph += t(x, 106, fmt(i).split(" ")[0], 18, muted);
      last = x;
    }
    const k = best.indexOf(i);
    graph += sq(x, y, 13, q[d.level], i * 2);
    if (k >= 0)
      graph +=
        sq(x, y, 13, violet, 1150 + (k * 1320) / best.length, "pop") +
        rect(x + 4, y + 4, 5, 5, bg, 1, anim(1150 + (k * 1320) / best.length));
  });
  graph +=
    t(39, 284, "Less", 18, muted) +
    many(5, (i) => sq(96 + i * 20, 271, 14, q[i], i * 90)) +
    t(202, 284, "More", 18, muted) +
    sq(696, 271, 14, violet) +
    sq(700, 275, 6, bg) +
    t(723, 284, "Longest streak", 18, muted);
  graph += rect(912, 83, 2, 205, border);
  [
    ["Contributions", number(total), days[0].date + " / " + days.at(-1).date],
    ["Current", run.length + (run.length === 1 ? " day" : " days"), range(run)],
    [
      "Longest",
      best.length + (best.length === 1 ? " day" : " days"),
      range(best),
    ],
  ].forEach(([key, value, period], i) => {
    const y = 105 + i * 76;
    graph += group(
      t(943, y, key, 21) +
        t(1244, y, value, 23, i === 2 ? violet : accent, "end", 143) +
        t(943, y + 27, period, 18, muted),
      420 + i * 400,
    );
  });
  await card(
    "streak",
    1280,
    325,
    `${badge} ${total} contributions, ${run.length} current days, ${best.length} longest (${range(best)})`,
    graph,
  );
  await card(
    "projects",
    1280,
    86,
    "Selected projects",
    title("Selected projects") +
      many(14, (i) => sq(931 + 23 * i, 35, 16, q[Math.floor(i / 3)], i * 95)),
  );
  for (const [i, p] of cfg.projects.entries()) {
    let content = group(
      logo("GitHub", 32, 30, 30, accent) +
        t(78, 55, p.name, 28, ink, "start", 480) +
        arrow(574, 53),
    );
    const lines = [""];
    for (const word of p.description.split(/\s+/)) {
      if (lines.at(-1).length + word.length > 42) lines.push("");
      lines[lines.length - 1] = (lines.at(-1) + " " + word).trim();
    }
    if (lines.length > 3) throw Error("Shorten description for " + p.name);
    lines.forEach(
      (line, j) =>
        (content += group(
          t(33, 105 + j * 30, line, 22, muted, "start", 560),
          260 + j * 125,
        )),
    );
    content += group(sq(34, 212, 15, accent) + t(60, 226, p.language, 20), 670);
    let end = 597;
    for (const tag of [...p.tags].reverse()) {
      const w = tag.length * 11 + 26;
      end -= w;
      content += group(
        rect(end, 201, w, 37, q[0], 7) +
          t(end + w / 2, 226, tag, 18, muted, "middle"),
        900 - end * 0.5,
      );
      end -= 10;
    }
    await card(
      "project-" + (i + 1),
      630,
      265,
      p.name + " — " + p.description + " " + p.language,
      content,
      p.url,
    );
  }
  for (const [i, [label, url]] of Object.entries(cfg.links).entries()) {
    const c = url ? ink : muted;
    const content = group(
      logo(label, 26, 30, 32, c) +
        t(76, 54, label, 24, c) +
        (url ? arrow(253, 54) : t(276, 53, "off", 17, muted, "end")),
      i * 250,
      "flip",
    );
    await card(
      "link-" + (i + 1),
      305,
      92,
      label + (url ? "" : " (unconfigured)"),
      content,
      label === "Email" && url && !url.startsWith("mailto:")
        ? "mailto:" + url
        : url,
    );
  }
  const foot =
    group(t(36, 63, "$", 25, accent) + t(66, 63, "git push origin main", 23)) +
    many(31, (i) =>
      sq(373 + i * 17, 48, 13, q[2 + Math.floor(i / 11)], 220 + i * 52),
    ) +
    group(t(1243, 63, "Everything up-to-date", 23, ink, "end"), 2020);
  await card(
    "footer",
    1280,
    110,
    "git push origin main — Everything up-to-date",
    foot,
  );
}
for (const f of fs.readdirSync("profile/cards"))
  if (/^[\w-]+-(dark|light)\.svg$/.test(f) && !generated.has(f))
    fs.unlinkSync("profile/cards/" + f);
let md = "<!-- Generated from profile/config.json -->\n\n";
for (let i = 0; i < rows.length; ) {
  const n = rows[i].width === 100 ? 1 : rows[i].width === 50 ? 2 : 4;
  md +=
    '<p align="left">\n' +
    rows
      .slice(i, i + n)
      .map(({ id, width, alt, href }) => {
        const root = "profile/cards/" + id;
        const image = `<picture><source media="(prefers-color-scheme: dark)" srcset="${root}-dark.svg"><img src="${root}-light.svg" width="${width}%" alt="${escape(alt)}"></picture>`;
        if (href && !/^(https:\/\/|mailto:)/.test(href))
          throw Error("Use HTTPS or mailto");
        return href ? `<a href="${escape(href)}">${image}</a>` : image;
      })
      .join("") +
    "\n</p>\n\n";
  i += n;
}
fs.writeFileSync("README.md", md.trimEnd() + "\n");
console.log(
  "Rendered",
  generated.size,
  "cards.",
  demo ? "Sample data" : "GitHub data",
);
