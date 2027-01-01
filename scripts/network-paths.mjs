// Writes assets/images/overview/network-paths.svg (wide) and
// network-paths-narrow.svg (phones), shown on overview/traffic.md.
// Run: node scripts/network-paths.mjs (no dependencies), then commit what it wrote.
// The site is dark, so are the colours. The picture has its own ground.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const C = { blue: "#8ab4ff", green: "#6ee7a8", red: "#ff9d94", line: "#6b7a94", text: "#f1f5f9", sub: "#b6c2d4", box: "#16263f", zone: "#0f1e35" };

const text = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${o.a ?? "middle"}" font-size="${o.size ?? 13}" font-weight="${o.w ?? 400}" fill="${o.c ?? C.text}">${s}</text>`;
const rect = (x, y, w, h, fill, stroke, dash = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}"${dash ? ' stroke-dasharray="5 4"' : ""}/>`;
const box = (x, y, w, title, sub, stroke = C.line, h = 56) =>
  rect(x, y, w, h, C.box, stroke) + text(x + w / 2, y + 23, title, { w: 600, size: 14 }) + text(x + w / 2, y + 43, sub, { c: C.sub });
const zone = (x, y, w, h, title) => rect(x, y, w, h, C.zone, C.line) + text(x + 12, y + 22, title, { a: "start", w: 600, c: C.sub });
const arrow = (d, colour, dash = "") =>
  `<path d="${d}" fill="none" stroke="${C[colour]}" stroke-width="2"${dash ? ' stroke-dasharray="6 5"' : ""} marker-end="url(#${colour})"/>`;
const cross = (x, y) =>
  `<circle cx="${x}" cy="${y}" r="10" fill="${C.zone}" stroke="${C.red}" stroke-width="2"/><path d="M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8" stroke="${C.red}" stroke-width="2"/>`;

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">` +
  "<defs>" +
  ["blue", "green", "red"].map((n) => `<marker id="${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="${C[n]}"/></marker>`).join("") +
  `</defs><rect width="${w}" height="${h}" rx="10" fill="#0a1628"/>${body}</svg>\n`;

// One organization: its network at (x, y), w wide, and its public website
// below it. Two columns; `left` and `right` are their left edges.
function org(x, y, w, name) {
  const col = (w - 36) / 2;
  const left = x + 12;
  const right = x + 24 + col;
  const lc = left + col / 2;
  const rc = right + col / 2;
  const s = y + 36;
  const p = y + 150;
  const t = y + 252;
  let o = zone(x, y, w, 326, `Organization ${name}`);
  if (name === "A") {
    o += box(left, s, w - 24, "Sensor A", "calls the platform on 443", C.green);
    o += box(left, p, col, "Proxy of A", "out to the internet", C.green);
    o += box(right, t, col, "Internal hosts", "10.20.0.0/16");
    o += arrow(`M${lc} ${s + 56}V${p - 2}`, "green") + text(lc + 8, s + 80, "public targets", { a: "start", c: C.green });
    o += arrow(`M${rc} ${s + 56}V${t - 2}`, "green") + text(rc - 8, s + 104, "internal: direct", { a: "end", c: C.green });
  } else {
    o += box(left, s, col, "Sensor B1", "calls the platform", C.green) + box(right, s, col, "Sensor B2", "calls the platform", C.green);
    o += box(left, p, col, "Proxy 1 of B", "out to the internet", C.green) + box(right, p, col, "Proxy 2 of B", "into your network", C.green);
    o += box(right, t, col, "Closed segment", "10.30.0.0/16");
    o += arrow(`M${lc} ${s + 56}V${p - 2}`, "green") + text(lc + 8, s + 80, "public targets", { a: "start", c: C.green });
    o += arrow(`M${rc} ${s + 56}V${p - 2}`, "green") + text(rc - 8, s + 104, "every target", { a: "end", c: C.green });
    o += arrow(`M${rc} ${p + 56}V${t - 2}`, "green");
  }
  o += arrow(`M${lc} ${p + 56}V${y + 352}`, "green");
  o += rect(left, y + 354, col, 56, "none", C.line, "dash") + text(lc, y + 377, `Website of ${name}`, { w: 600, size: 14 }) + text(lc, y + 397, "public, on the internet", { c: C.sub });
  return o;
}

// The internet services and the platform, centred on cx, from y = 0.
function platform(cx) {
  let o = rect(cx - 150, 14, 300, 56, "none", C.line, "dash") + text(cx, 37, "Internet services", { w: 600, size: 14 }) + text(cx, 57, "GitHub, Jira Cloud, Slack, AI providers", { c: C.sub });
  o += zone(cx - 130, 98, 260, 188, "Server side");
  o += box(cx - 90, 128, 180, "Your proxy", "optional", C.blue);
  o += box(cx - 90, 216, 180, "Platform", "shared by A and B", C.blue);
  o += arrow(`M${cx} 216V186`, "blue") + arrow(`M${cx} 128V72`, "blue");
  o += text(cx + 10, 92, "platform's calls", { a: "start", c: C.blue });
  return o;
}

const closed = (x, y, w) =>
  rect(x, y, w, 78, C.zone, C.red) +
  text(x + w / 2, y + 23, "Platform into private networks", { w: 600, c: C.red }) +
  text(x + w / 2, y + 45, "Closed by default. Once opened,") +
  text(x + w / 2, y + 63, "open for every organization.");

function wide() {
  const y = 420;
  let o = platform(400) + closed(262, 304, 236) + org(8, y, 386, "A") + org(406, y, 386, "B");
  // Sensors call the platform.
  o += arrow(`M201 ${y + 36}V258H308`, "green");
  o += `<path d="M695 ${y + 36}V258H545" fill="none" stroke="${C.green}" stroke-width="2"/>` + arrow(`M545 ${y + 36}V258H492`, "green");
  o += text(193, 330, "jobs, results", { a: "end", c: C.green }) + text(687, 330, "jobs, results", { a: "end", c: C.green });
  // The platform into the organizations' networks.
  o += arrow(`M310 232H28V${y - 2}`, "red", "dash") + cross(28, 330);
  o += arrow(`M490 232H772V${y - 2}`, "red", "dash") + cross(772, 330);
  return svg(800, y + 422, o);
}

function narrow() {
  const a = 396;
  const b = a + 430;
  const o = platform(180) + closed(12, 300, 336) + org(6, a, 348, "A") + org(6, b, 348, "B");
  return svg(360, b + 422, o);
}

const dir = fileURLToPath(new URL("../assets/images/overview/", import.meta.url));
fs.writeFileSync(`${dir}network-paths.svg`, wide());
fs.writeFileSync(`${dir}network-paths-narrow.svg`, narrow());
