// Adds/updates/removes "From our shop" boxes (Grid & Glow Co. Etsy products) in blog posts,
// driven by etsy-promos.json. Usage: node build-etsy-promos.mjs
import fs from 'fs';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const cfg = JSON.parse(fs.readFileSync(ROOT + 'etsy-promos.json', 'utf8'));
const START = '<!-- ETSY-PROMO:START -->';
const END = '<!-- ETSY-PROMO:END -->';
const blockRe = new RegExp(`\\n?\\s*${START}[\\s\\S]*?${END}`, 'g');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const byPost = new Map();
for (const p of cfg.promos) for (const slug of p.posts) if (!byPost.has(slug)) byPost.set(slug, p);

function box(p) {
  return `
    ${START}
    <style>
      .gg-shop { display: flex; gap: 22px; align-items: center; margin: 40px 0; padding: 20px 22px; border-radius: 12px; background: #141414; border: 1px solid #2a2a2a; box-shadow: 0 1px 2px rgba(0,0,0,.5), 0 14px 34px -18px rgba(255,85,0,.28); }
      .gg-shop img { width: 104px; height: auto; flex: none; border-radius: 4px; box-shadow: 0 6px 16px -6px rgba(0,0,0,.7); transform: rotate(-3deg); }
      .gg-shop-tag { font-family: 'Barlow Condensed', sans-serif; font-size: 12px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #FF5500; margin: 0 0 4px !important; }
      .gg-shop h3 { margin: 0 0 6px !important; font-size: 21px !important; }
      .gg-shop p.gg-shop-blurb { font-size: 14px !important; line-height: 1.55 !important; color: #a9a9a6 !important; margin: 0 0 12px !important; }
      .gg-shop a.gg-shop-btn { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 6px; background: #FF5500; color: #fff; font-size: 13px; font-weight: 600; text-decoration: none; transition: transform .15s ease, opacity .15s ease; }
      .gg-shop a.gg-shop-btn:hover { transform: translateY(-1px); opacity: .92; }
      .gg-shop a.gg-shop-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
      .gg-shop a.gg-shop-btn:active { transform: none; opacity: .85; }
      @media (max-width: 560px) { .gg-shop { flex-direction: column; align-items: flex-start; } .gg-shop img { width: 88px; } }
    </style>
    <aside class="gg-shop" aria-label="From our shop">
      <img src="${esc(p.image)}" alt="${esc(p.title)} cover" loading="lazy" width="104">
      <div>
        <p class="gg-shop-tag">From our shop</p>
        <h3>${esc(p.title)}</h3>
        <p class="gg-shop-blurb">${esc(p.blurb)}</p>
        <a class="gg-shop-btn" href="${esc(p.url)}" target="_blank" rel="noopener">Get it on Etsy · ${esc(p.price)} &#8594;</a>
      </div>
    </aside>
    ${END}`;
}

function insert(html, block) {
  for (const marker of [/(\s*)<h2>How We (Chose|Picked|Tested)/, /(\s*)<h2>(Bottom Line|The Bottom Line|Final Verdict)/, /(\s*)<h2>(Frequently Asked|FAQ)/]) {
    const m = html.match(marker);
    if (m) return html.slice(0, m.index) + block + html.slice(m.index);
  }
  return null;
}

let added = 0, removed = 0; const warn = [];
for (const f of fs.readdirSync(ROOT + 'blog')) {
  if (!f.endsWith('.html')) continue;
  const slug = f.replace(/\.html$/, '');
  const path = ROOT + 'blog/' + f;
  let html = fs.readFileSync(path, 'utf8');
  const had = html.includes(START);
  const promo = byPost.get(slug);
  if (!had && !promo) continue;
  html = html.replace(blockRe, '');
  if (promo) {
    const next = insert(html, box(promo));
    if (!next) { warn.push(slug + ': no insertion point'); continue; }
    html = next; added++;
  } else removed++;
  fs.writeFileSync(path, html);
}
for (const slug of byPost.keys()) if (!fs.existsSync(ROOT + 'blog/' + slug + '.html')) warn.push(slug + ': post not found');
console.log(`Etsy promo boxes: ${added} written, ${removed} removed`);
if (warn.length) console.log('Warnings:\n  ' + warn.join('\n  '));
