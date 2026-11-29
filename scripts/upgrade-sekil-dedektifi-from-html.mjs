/**
 * Takes Şekil Dedektifi standalone HTML and writes public/sekil-dedektifi/index.html
 * with D2P branding, local Three.js, and panel back-link.
 *
 * Usage: node scripts/upgrade-sekil-dedektifi-from-html.mjs "<path-to-html>"
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = process.argv[2];
if (!srcPath || !fs.existsSync(srcPath)) {
  console.error("Usage: node scripts/upgrade-sekil-dedektifi-from-html.mjs <path-to-html>");
  process.exit(1);
}

let html = fs.readFileSync(srcPath, "utf8");

html = html.replace(
  /\n<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Baloo\+2:[^"]+" rel="stylesheet">\n/,
  "\n",
);

html = html.replace(
  /<title>Şekil Dedektifi[^<]*<\/title>/,
  '<title>Şekil Dedektifi | D2P Academy</title>\n<meta name="robots" content="noindex, nofollow">',
);

html = html.replace(
  /:root\{\s*--bg:#e8eeff; --panel:#ffffff; --ink:#1f2a4a; --muted:#5d6890; --line:#cfd8f5;\s*--accent:#2f6bff; --sun:#ffc21a; --chip:#eef2ff; --scene:#dbe5ff; --danger:#e5484d;\s*--lift:0 3px 0 #c3cdee;/,
  `:root{
  --bg:#FAF8F5; --panel:#FFFFFF; --ink:#1C1917; --muted:#5C534D; --line:#D8E8E5;
  --accent:#2A9D8F; --sun:#FFB703; --chip:#E6F5F3; --scene:#F0EBE4; --danger:#E63946;
  --brand:#E63946; --lift:0 3px 0 #E8E1D8;`,
);

html = html.replace(
  /:root:not\(\[data-theme="light"\]\)\{\s*--bg:#141a2e; --panel:#1f2742; --ink:#eef2ff; --muted:#a4afd6; --line:#33406a;\s*--accent:#6f97ff; --sun:#ffc93d; --chip:#28325a; --scene:#1a2340; --danger:#ff6b6f;\s*--lift:0 3px 0 #0d1222;/g,
  `:root:not([data-theme="light"]){
    --bg:#1A1714; --panel:#221E1A; --ink:#F5F0EB; --muted:#A89F96; --line:#3D3832;
    --accent:#33B5A5; --sun:#FFB703; --chip:#1A3D38; --scene:#14110F; --danger:#F0525E;
    --brand:#F0525E; --lift:0 3px 0 #0d0b09;`,
);

html = html.replace(
  /:root\[data-theme="dark"\]\{\s*--bg:#141a2e; --panel:#1f2742; --ink:#eef2ff; --muted:#a4afd6; --line:#33406a;\s*--accent:#6f97ff; --sun:#ffc93d; --chip:#28325a; --scene:#1a2340; --danger:#ff6b6f;\s*--lift:0 3px 0 #0d1222;/,
  `:root[data-theme="dark"]{
  --bg:#1A1714; --panel:#221E1A; --ink:#F5F0EB; --muted:#A89F96; --line:#3D3832;
  --accent:#33B5A5; --sun:#FFB703; --chip:#1A3D38; --scene:#14110F; --danger:#F0525E;
  --brand:#F0525E; --lift:0 3px 0 #0d0b09;`,
);

html = html.replace(
  'font-family:"Baloo 2","Trebuchet MS","Segoe UI",system-ui,sans-serif;',
  'font-family:ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,sans-serif;',
);

html = html.replace(
  'g.font=\'700 30px "Baloo 2", "Trebuchet MS", sans-serif\';',
  "g.font='700 30px ui-rounded, \"Segoe UI\", system-ui, sans-serif';",
);

html = html.replace(".logo{width:34px;height:34px;flex:0 0 auto}\n", "");
html = html.replace(
  /h1\{font-size:1\.2rem;line-height:1;margin:0;font-weight:800;letter-spacing:-\.01em\}\nh1 small\{display:block;font-size:\.78rem;font-weight:600;color:var\(--muted\);letter-spacing:0;margin-top:3px\}\n/,
  "",
);

html = html.replace(
  /\.icon-btn\{\s*margin-left:auto;border:0;background:var\(--panel\);border-radius:12px;\s*padding:6px 12px;font-weight:700;font-size:\.92rem;box-shadow:var\(--lift\);\s*\}/,
  `.brand{display:flex;align-items:center;gap:10px;min-width:0}
.brand-logo{display:block;height:36px;width:auto;max-width:100px;object-fit:contain;flex:none}
.brand-tx{display:flex;flex-direction:column;gap:1px;min-width:0;padding-left:10px;border-left:1px solid var(--line)}
.brand-tx b{font-size:1.05rem;font-weight:800;letter-spacing:-.01em;line-height:1.1}
.brand-tx span{font-size:.72rem;font-weight:600;color:var(--muted)}
.panel-btn,.icon-btn{
  border:0;background:var(--panel);border-radius:12px;
  padding:6px 12px;font-weight:700;font-size:.92rem;box-shadow:var(--lift);
  color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;
}
.panel-btn{margin-left:auto}
.icon-btn{margin-left:6px}
@media (max-width:560px){.brand-tx span{display:none}.brand-logo{height:32px;max-width:86px}.icon-btn{padding:6px 10px;font-size:.82rem}}`,
);

html = html.replace(
  /<header>\s*<svg class="logo"[\s\S]*?<\/svg>\s*<h1>Şekil Dedektifi<small>3B cisimler, 2B gölgeler<\/small><\/h1>\s*<button class="icon-btn" id="helpBtn">Ne öğreniyoruz\?<\/button>\s*<\/header>/,
  `<header>
  <div class="brand" title="Şekil Dedektifi">
    <img class="brand-logo" src="/d2p-logo.svg" alt="D2P" width="100" height="60" decoding="async">
    <span class="brand-tx"><b>Şekil Dedektifi</b><span>3B cisimler, 2B gölgeler</span></span>
  </div>
  <a class="panel-btn" id="btn-panel" href="/dashboard" title="Panele dön">← Panel</a>
  <button class="icon-btn" id="helpBtn">Ne öğreniyoruz?</button>
</header>`,
);

html = html.replace(
  '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n<script>',
  `<script>
(function () {
  var from = new URLSearchParams(location.search).get("from");
  var panel = document.getElementById("btn-panel");
  if (!panel) return;
  if (from === "student") panel.href = "/student-dashboard";
  else if (from === "instructor") panel.href = "/instructor";
  else panel.href = "/dashboard";
})();
</script>
<script src="/sekil-dedektifi/vendor/three.min.js"></script>
<script>`,
);

html = html.replaceAll("rgba(47,107,255,.16)", "rgba(42,157,143,.18)");
html = html.replaceAll("g.strokeStyle='#2f6bff'", "g.strokeStyle='#2A9D8F'");
html = html.replaceAll("g.fillStyle='#2f6bff'", "g.fillStyle='#2A9D8F'");
html = html.replaceAll(
  "GridHelper(10,10,0x2f6bff,0x7f9ce8)",
  "GridHelper(10,10,0x2A9D8F,0x9BC9C2)",
);
html = html.replaceAll("0xff7a00", "0xE63946");
html = html.replaceAll("0x2a1600", "0x3A1014");
html = html.replaceAll("WALL_HEX=0xfbfcff", "WALL_HEX=0xFAF8F5");
html = html.replaceAll("g.fillStyle='#fbfcff'", "g.fillStyle='#FAF8F5'");
html = html.replaceAll(
  "table=new THREE.Mesh(new THREE.BoxGeometry(10,.12,10),new THREE.MeshStandardMaterial({color:0x9ec5ff",
  "table=new THREE.Mesh(new THREE.BoxGeometry(10,.12,10),new THREE.MeshStandardMaterial({color:0xC5E8E3",
);

const outDir = path.join(root, "public", "sekil-dedektifi");
fs.mkdirSync(path.join(outDir, "vendor"), { recursive: true });
const out = path.join(outDir, "index.html");
fs.writeFileSync(out, html, "utf8");

const vendorSrc = path.join(root, "node_modules", "three", "build", "three.min.js");
const vendorDest = path.join(outDir, "vendor", "three.min.js");
if (fs.existsSync(vendorSrc)) {
  fs.copyFileSync(vendorSrc, vendorDest);
}

console.log("wrote", out);
console.log("bytes", Buffer.byteLength(html));
console.log("google fonts", html.includes("fonts.googleapis"));
console.log("cdn three", html.includes("cdnjs"));
console.log("btn-panel", html.includes("btn-panel"));
console.log("local three", html.includes("/sekil-dedektifi/vendor/three.min.js"));
console.log("vendor exists", fs.existsSync(vendorDest));
