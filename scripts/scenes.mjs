// Writes assets/images/scenes/*.svg, one moving picture per CTEM stage and one
// for AI work. Run: node scripts/scenes.mjs (no dependencies), then commit what it wrote.
// Each plays once and stands still on its last frame; with reduced motion only
// the last frame shows. The site is dark, so are the colours. The website draws
// the same scenes in src/components/Scene.astro. They are not the logo.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const box = (x, y, cls = "", s = 8) => `<rect class="${cls}" x="${x}" y="${y}" width="${s}" height="${s}" rx="1"/>`;
const tick = (x, y) => `<path class="tick" pathLength="1" d="M${x + 3.4} ${y + 7.4}l2.6 2.6l4.8-5.4"/>`;
const X = [16, 30, 44, 58, 72];
const Y = [14, 28, 42];
const grid = (cls) => X.flatMap((x, i) => Y.map((y, j) => box(x, y, cls(i, j)))).join("");
const scenes = {
  scoping: grid((i, j) => ((i === 1 || i === 2) && j < 2 ? "in" : "out")) + '<path class="tl" d="M27 20V11H36"/><path class="br" d="M55 30V39H46"/>',
  discovery: grid((i, j) => `c${i}${(i === 3 && j === 0) || (i === 1 && j === 2) ? " new" : ""}`) + '<path class="beam" d="M8 8V56"/>',
  prioritization: '<rect class="r1" x="16" y="11" width="30" height="7" rx="1"/><rect class="r2" x="16" y="23" width="64" height="7" rx="1"/><rect class="r3" x="16" y="35" width="18" height="7" rx="1"/><rect class="r4" x="16" y="47" width="46" height="7" rx="1"/>',
  validation: [17, 41, 65].map((x, i) => box(x, 22, `v${i}`, 14)).join("") + tick(41, 22) + '<path class="probe" d="M17 43H31"/>',
  mobilization: '<path class="mid" d="M48 5V59"/>' + [6, 25, 44].map((y, i) => `<g class="m${i}">${box(20, y, "", 14)}${box(20, y, "done", 14)}${tick(20, y)}</g>`).join(""),
  reading: [12, 21, 30, 39, 48].map((y, i) => `<path class="ln" d="M20 ${y + 2}H${[76, 64, 70, 52, 72][i]}"/>`).join("") + '<rect class="hl" x="15" y="9" width="66" height="10" rx="2"/><path class="keep" d="M20 32H70"/>',
};
const css = `.scene { display: block; }
.scene * { transform-box: view-box; animation: 4s ease-in-out 1 backwards; }
.scene rect { fill: var(--scene-ink); }
.scene path { fill: none; stroke: var(--scene-ink); stroke-width: 2.4; stroke-linecap: square; }
.scene .tick { stroke: var(--scene-ground); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; }
.scene .out { opacity: .22; animation-name: scene-out; }
.scene .in { fill: var(--scene-mark); animation-name: scene-in; }
.scene .tl { animation-name: scene-tl; }
.scene .br { animation-name: scene-br; }
@keyframes scene-out { 0%, 12% { opacity: 1; } 36% { opacity: .22; } }
@keyframes scene-in { 0%, 24% { fill: var(--scene-ink); } 40% { fill: var(--scene-mark); } }
@keyframes scene-tl { 0%, 10% { transform: translate(-17px, -3px); } 36% { transform: none; } }
@keyframes scene-br { 0%, 10% { transform: translate(31px, 17px); } 36% { transform: none; } }
.scene .new { fill: var(--scene-mark); }
.scene .beam { stroke: var(--scene-mark); opacity: 0; animation-name: scene-beam; animation-timing-function: linear; }
@keyframes scene-beam { 0% { transform: none; opacity: 0; } 4% { opacity: 1; } 56% { transform: translateX(80px); opacity: 1; } 60%, 100% { transform: translateX(80px); opacity: 0; } }
.scene .c0 { animation-name: scene-c0; }
@keyframes scene-c0 { 0%, 8% { opacity: .14; } 13% { opacity: 1; } }
.scene .c1 { animation-name: scene-c1; }
@keyframes scene-c1 { 0%, 17% { opacity: .14; } 22% { opacity: 1; } }
.scene .c2 { animation-name: scene-c2; }
@keyframes scene-c2 { 0%, 26% { opacity: .14; } 31% { opacity: 1; } }
.scene .c3 { animation-name: scene-c3; }
@keyframes scene-c3 { 0%, 35% { opacity: .14; } 40% { opacity: 1; } }
.scene .c4 { animation-name: scene-c4; }
@keyframes scene-c4 { 0%, 44% { opacity: .14; } 49% { opacity: 1; } }
.scene .r1 { transform: translate(0, 24px); animation-name: scene-r; }
.scene .r2 { transform: translate(0, -12px); fill: var(--scene-mark); animation-name: scene-r2; }
.scene .r3 { transform: translate(0, 12px); animation-name: scene-r; }
.scene .r4 { transform: translate(0, -24px); animation-name: scene-r; }
@keyframes scene-r { 0%, 16% { transform: none; } }
@keyframes scene-r2 { 0%, 16% { transform: none; fill: var(--scene-ink); } }
.scene .v0, .scene .v2 { opacity: .22; }
.scene .v0 { animation-name: scene-v0; }
.scene .v1 { fill: var(--scene-mark); animation-name: scene-v1; }
.scene .v2 { animation-name: scene-v2; }
.scene .v1 ~ .tick { animation-name: scene-tick; }
.scene .probe { opacity: 0; animation-name: scene-probe; }
@keyframes scene-v0 { 0%, 16% { opacity: 1; } 24% { opacity: .22; } }
@keyframes scene-v1 { 0%, 38% { fill: var(--scene-ink); } 44% { fill: var(--scene-mark); } }
@keyframes scene-v2 { 0%, 64% { opacity: 1; } 72% { opacity: .22; } }
@keyframes scene-tick { 0%, 40% { stroke-dashoffset: 1; } 50% { stroke-dashoffset: 0; } }
@keyframes scene-probe { 0% { opacity: 0; transform: none; } 5%, 18% { opacity: 1; transform: none; } 28%, 42% { transform: translateX(24px); } 52%, 66% { opacity: 1; transform: translateX(48px); } 72%, 100% { opacity: 0; transform: translateX(48px); } }
.scene .mid { stroke-dasharray: 3 5; stroke-width: 1.6; opacity: .4; }
.scene .m0, .scene .m1, .scene .m2 { transform: translateX(42px); }
.scene .done { fill: var(--scene-mark); }
.scene .m0 { animation-name: scene-m0; }
.scene .m0 .done { animation-name: scene-n0; }
.scene .m0 .tick { animation-name: scene-k0; }
@keyframes scene-m0 { 0%, 8% { transform: none; } 22% { transform: translateX(42px); } }
@keyframes scene-n0 { 0%, 18% { opacity: 0; } 24% { opacity: 1; } }
@keyframes scene-k0 { 0%, 22% { stroke-dashoffset: 1; } 30% { stroke-dashoffset: 0; } }
.scene .m1 { animation-name: scene-m1; }
.scene .m1 .done { animation-name: scene-n1; }
.scene .m1 .tick { animation-name: scene-k1; }
@keyframes scene-m1 { 0%, 28% { transform: none; } 42% { transform: translateX(42px); } }
@keyframes scene-n1 { 0%, 38% { opacity: 0; } 44% { opacity: 1; } }
@keyframes scene-k1 { 0%, 42% { stroke-dashoffset: 1; } 50% { stroke-dashoffset: 0; } }
.scene .m2 { animation-name: scene-m2; }
.scene .m2 .done { animation-name: scene-n2; }
.scene .m2 .tick { animation-name: scene-k2; }
@keyframes scene-m2 { 0%, 48% { transform: none; } 62% { transform: translateX(42px); } }
@keyframes scene-n2 { 0%, 58% { opacity: 0; } 64% { opacity: 1; } }
@keyframes scene-k2 { 0%, 62% { stroke-dashoffset: 1; } 70% { stroke-dashoffset: 0; } }
.scene .ln { opacity: .35; stroke-width: 3; }
.scene .keep { stroke: var(--scene-mark); stroke-width: 3; animation-name: scene-keep; }
.scene .hl { fill: var(--scene-mark); opacity: 0; animation-name: scene-hl; }
@keyframes scene-keep { 0%, 46% { opacity: 0; } 54% { opacity: 1; } }
@keyframes scene-hl { 0% { opacity: .18; transform: none; } 12% { transform: none; } 20%, 30% { transform: translate(0, 9px); } 38%, 52% { transform: translate(0, 18px); } 60%, 70% { transform: translate(0, 27px); } 78%, 88% { opacity: .18; transform: translate(0, 36px); } 96%, 100% { opacity: 0; transform: translate(0, 36px); } }
@media (prefers-reduced-motion: reduce) { .scene * { animation: none; } }`;
const out = fileURLToPath(new URL("../assets/images/scenes/", import.meta.url));
fs.mkdirSync(out, { recursive: true });
for (const [name, body] of Object.entries(scenes)) {
  fs.writeFileSync(`${out}${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 0 80 64" width="120" height="96"><style>svg { --scene-ink: #FAFAF9; --scene-mark: #14B8A6; --scene-ground: #0A1628; }\n${css}</style><g class="scene">${body}</g></svg>\n`);
}
