// How docs/drawings were made: Playwright draws them in the running app with
// real pointer input, saves (to a mocked API, capturing the strokes) and
// exports the PNG and GIF. Run against `yarn build && yarn preview --port 5055`.
// Draws pictures in Redux Paint with real pointer input, then exports them.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OUT = __dirname;

const seq = (a, b, step) => { const r = []; for (let v = a; step > 0 ? v <= b : v >= b; v += step) r.push(v); return r; };
// Points along a polyline, about every `gap` logical px.
const densify = (pts, gap = 14) => {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
};
const spiral = (cx, cy, r, step = 14, sx = 1, sy = 1) => {
  const pts = []; for (let t = 0; ; t += 0.12) { const rr = (step * t) / (2 * Math.PI); if (rr > r) break; pts.push([cx + Math.cos(t) * rr * sx, cy + Math.sin(t) * rr * sy]); } return pts;
};
const ellipse = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 48) => seq(0, n, 1).map((i) => { const t = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const disc = (cx, cy, r, sx = 1, sy = 1) => [...spiral(cx, cy, r, 14, sx, sy), ...ellipse(cx, cy, r * sx, r * sy, Math.atan2(0, 1), Math.PI * 2, 72)];
const bezier = (a, b, c, d, n = 40) => seq(0, n, 1).map((i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u*u*u*a[k] + 3*u*u*t*b[k] + 3*u*t*t*c[k] + t*t*t*d[k]); });
const wave = (y, amp, len, x0 = -10, x1 = 1034, phase = 0) => seq(x0, x1, 16).map((x) => [x, y + Math.sin(x / len + phase) * amp]);

async function painter(page) {
  const box = await page.locator("canvas").boundingBox();
  const sx = box.width / 1024, sy = box.height / 768;
  const at = ([x, y]) => [box.x + Math.min(Math.max(x, 0), 1023.5) * sx, box.y + Math.min(Math.max(y, 0), 767.5) * sy];
  const btn = (name, exact = true) => page.getByRole("button", { name, exact }).click();
  return {
    colour: (name) => btn(name),
    size: (px) => btn({ 2: /Fine/, 5: /Medium/, 10: /Thick \(10/, 20: /Extra thick/ }[px], false),
    async line(pts, gap) {
      const d = gap === 0 ? pts : densify(pts, gap);
      await page.mouse.move(...at(d[0])); await page.mouse.down();
      for (const p of d.slice(1)) await page.mouse.move(...at(p));
      await page.mouse.up();
    },
    async dot(p) { await page.mouse.click(...at(p)); },
  };
}

const pictures = {
  async "Sunset Sail"(p) {
    // Sky, warm towards the horizon.
    await p.size(20);
    const sky = [["Violet", 0, 98], ["Rose", 98, 196], ["Orange", 196, 294], ["Light yellow", 294, 404]];
    for (const [c, a, b] of sky) { await p.colour(c); for (const y of seq(a, b, 14)) await p.line(wave(y, 2, 90, -10, 1034, 1), 0); }
    // Sun, half set.
    await p.colour("Yellow"); await p.line(disc(512, 392, 92), 0);
    await p.colour("Orange"); await p.line(ellipse(512, 392, 96, 96, Math.PI, Math.PI * 2), 10);
    // Sea.
    const sea = [["Navy", 402, 484], ["Blue", 484, 568], ["Dark blue", 568, 652], ["Navy", 652, 780]];
    for (const [c, a, b] of sea) { await p.colour(c); for (const y of seq(a, b, 12)) await p.line(wave(y, 3, 40, -10, 1034, y / 7), 0); }
    // The sun's reflection.
    await p.colour("Yellow"); await p.size(10);
    for (const [i, y] of seq(418, 740, 26).entries()) { const w = 60 + i * 9, o = (i % 2) * 22; await p.line([[512 - w + o, y], [512 + w - o, y]]); }
    await p.colour("Orange"); await p.size(5);
    for (const [i, y] of seq(431, 740, 26).entries()) { const w = 40 + i * 7; await p.line([[512 - w, y], [512 - w / 3, y]]); await p.line([[512 + w / 4, y], [512 + w, y]]); }
    // Boat: hull, mast and two sails.
    await p.colour("Brown"); await p.size(10);
    for (const y of seq(458, 486, 9)) await p.line([[170 + (y - 458), y], [330 - (y - 458) * 0.8, y]]);
    await p.colour("Black"); await p.size(5); await p.line([[250, 456], [250, 270]]);
    await p.colour("White"); await p.size(10);
    // Fill inside the outlines: the brush is 10px, so stop 5px short.
    for (const y of seq(300, 438, 8)) await p.line([[261, y], [256 + (y - 280) * (94 / 164) - 6, y]]);
    for (const y of seq(326, 438, 8)) await p.line([[244 - (y - 304) * (61 / 140) + 6, y], [239, y]]);
    await p.colour("Black"); await p.size(2);
    await p.line([[256, 280], [350, 444], [256, 444]]); await p.line([[244, 304], [183, 444], [244, 444]]);
    // Gulls.
    await p.size(5);
    for (const [x, y, s] of [[700, 150, 1], [770, 120, 0.8], [640, 200, 0.6]])
      await p.line([[x - 30 * s, y], [x - 15 * s, y - 14 * s], [x, y], [x + 15 * s, y - 14 * s], [x + 30 * s, y]], 6);
  },

  async "Moon Cat"(p) {
    // Night sky.
    await p.colour("Navy"); await p.size(20);
    for (const y of seq(10, 760, 18)) await p.line([[-10, y], [1034, y]], 40);
    // Moon with a glow.
    await p.colour("Light yellow"); await p.line(disc(760, 210, 120), 0);
    await p.colour("Yellow"); await p.line(disc(760, 210, 96), 0);
    await p.colour("Light yellow"); await p.size(10);
    for (const [x, y, r] of [[720, 170, 14], [800, 250, 18], [790, 160, 8]]) await p.line(ellipse(x, y, r, r), 6);
    // Stars: taps leave dots.
    await p.colour("White"); await p.size(5);
    for (const s of [[80, 70], [180, 160], [300, 60], [420, 140], [520, 50], [610, 120], [950, 80], [980, 330], [880, 420], [60, 300], [240, 380], [400, 300], [560, 240], [130, 470]]) await p.dot(s);
    await p.size(2);
    for (const s of [[140, 40], [350, 210], [470, 90], [900, 30], [1000, 200], [30, 180], [660, 330], [320, 460]]) await p.dot(s);
    // The roof.
    await p.colour("Maroon"); await p.size(20);
    for (const y of seq(600, 830, 16)) await p.line([[-10, y], [1034, y - 30]], 40);
    await p.colour("Brown"); await p.size(5);
    for (const y of seq(616, 800, 32)) await p.line([[-10, y], [1034, y - 30]], 40);
    // Cat silhouette: body, head, ears, tail.
    await p.colour("Black"); await p.size(20);
    await p.line(disc(300, 520, 86, 0.8, 1), 0);
    await p.line(disc(300, 395, 58), 0);
    for (const ear of [[[262, 360], [255, 300], [298, 345]], [[300, 345], [345, 300], [338, 360]]]) {
      await p.line([...ear, ear[0]], 6); await p.size(10); await p.line([[(ear[0][0] + ear[2][0]) / 2, 352], ear[1]]); await p.size(20);
    }
    await p.size(10);
    await p.line(bezier([340, 590], [480, 640], [520, 520], [430, 470]), 0);
    await p.line(bezier([430, 470], [390, 445], [420, 400], [450, 420]), 0);
    // Eyes and whiskers.
    await p.colour("Lime"); await p.size(10); await p.dot([280, 390]); await p.dot([322, 390]);
    await p.colour("Black"); await p.size(2); await p.dot([280, 390]); await p.dot([322, 390]);
    await p.colour("Silver");
    for (const [a, b] of [[[290, 412], [220, 400]], [[290, 418], [222, 425]], [[312, 412], [382, 400]], [[312, 418], [380, 425]]]) await p.line([a, b], 8);
  },
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1100 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  const saved = {};
  await page.route(/\/\.netlify\/functions\/projects/, (r) => {
    if (r.request().method() === "POST") { const b = JSON.parse(r.request().postData()); saved[b.name] = b; return r.fulfill({ json: { ...b, id: "x" + Object.keys(saved).length, deleteKey: "k" } }); }
    r.fulfill({ json: [] });
  });
  for (const [name, draw] of Object.entries(pictures)) {
    await page.goto("http://localhost:5055/");
    const p = await painter(page);
    const t0 = Date.now();
    await draw(p);
    // Save (to capture the strokes and set the file name), then export.
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByLabel("Project name").fill(name);
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Done" }).click();
    const png = page.waitForEvent("download"); await page.getByRole("button", { name: "Export picture as PNG" }).click(); await (await png).saveAs(path.join(OUT, `${name}.png`));
    const g0 = Date.now();
    const gif = page.waitForEvent("download", { timeout: 120000 }); await page.getByRole("button", { name: "Export replay as GIF" }).click();
    const dl = await gif; const file = path.join(OUT, dl.suggestedFilename()); await dl.saveAs(file);
    const pts = saved[name].strokes.reduce((n, s) => n + s.points.length, 0);
    fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(saved[name]));
    console.log(name, { strokes: saved[name].strokes.length, points: pts, drawSecs: (Date.now() - t0) / 1000, gifSecs: (Date.now() - g0) / 1000, gifKB: Math.round(fs.statSync(file).size / 1024), file: dl.suggestedFilename(), status: await page.locator("footer [role=status]").textContent() });
  }
  await browser.close();
})();
