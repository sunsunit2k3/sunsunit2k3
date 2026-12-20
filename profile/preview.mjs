import fs from "node:fs";
import http from "node:http";
const md = fs.readFileSync("README.md", "utf8");
function panel(mode) {
  const body = md
    .replace(/<source [^>]+>/g, "")
    .replaceAll("-light.svg", "-" + mode + ".svg")
    .replace(/<img src="(profile\/cards\/[\w-]+\.svg)"/g, (_, src) => {
      const svg = fs.readFileSync(src, "utf8");
      const uri = (s) =>
        "data:image/svg+xml;base64," + Buffer.from(s).toString("base64");
      return (
        '<source media="(prefers-reduced-motion: reduce)" srcset="' +
        uri(svg.replace("</style>", "*{animation:none!important}</style>")) +
        '"><img src="' +
        uri(svg) +
        '"'
      );
    });
  return `<section id="${mode}"><main><nav>${mode} / README.md <a href="#${mode === "light" ? "dark" : "light"}">View ${mode === "light" ? "dark" : "light"} ↓</a></nav>${body}</main></section>`;
}
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile · README preview</title><style>
body{margin:0;font:14px system-ui}section{background:white;color:#24292f;padding:24px 12px}main{max-width:830px;margin:auto}#dark{background:#0d1117;color:white}nav{display:flex;justify-content:space-between;font:600 14px monospace;margin:8px 0 22px}nav a{color:inherit}p{display:flex;justify-content:space-between;margin:0 0 12px;align-items:center;font-size:0}picture,p a{display:contents}img{height:auto}#dark nav a{transform:none}</style>${panel("light")}${panel("dark").replace("light ↓", "light ↑")}</html>`;
if (process.argv[2]) fs.writeFileSync(process.argv[2], html);
else
  http
    .createServer((req, res) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(html);
    })
    .listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173/"));
