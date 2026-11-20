// Builds partner-deals.html and the "Sponsored Partner Deal" boxes inside blog posts
// from deals.json. Usage: node build-deals.mjs
// Re-run any time deals.json changes (or just to clear out expired promos).
import fs from 'fs';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const data = JSON.parse(fs.readFileSync(ROOT + 'deals.json', 'utf8'));
const PID = data.cjPublisherId;
const today = new Date().toISOString().slice(0, 10);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cjLink = (linkId, domain = 'www.dpbolvw.net') => `https://${domain}/click-${PID}-${linkId}`;
const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const discount = h => (h.match(/(\d+)%/) || [])[1];

// Promos still running (or upcoming) at build time. The browser script also hides
// any that expire between builds.
const promos = data.promos.filter(p => p.end >= today);
const expired = data.promos.filter(p => p.end < today);

// ── Partner Deals page ────────────────────────────────────────────────────────
function promoCard(p) {
  const pct = discount(p.headline);
  const label = p.headline.replace(/^Up to \d+% Off\s*/i, '');
  return `
      <article class="deal-card" data-starts="${p.start}" data-ends="${p.end}">
        <div class="deal-top">
          <span class="deal-brand">${esc(p.brand)}</span>
          <span class="deal-cat">${esc(p.category)}</span>
        </div>
        ${pct ? `<p class="deal-pct"><small>Up to</small>${pct}<span>%</span><small>off</small></p>` : ''}
        <h3 class="deal-title">${esc(pct ? label : p.headline)}</h3>
        <p class="deal-ends"><span class="dot" aria-hidden="true"></span>Ends ${fmtDate(p.end)}</p>
        <a class="deal-btn" href="${cjLink(p.linkId, p.domain)}" target="_blank" rel="noopener sponsored">Shop the Sale <i aria-hidden="true">&#8594;</i></a>
      </article>`;
}

function brandCard(b) {
  return `
      <a class="brand-card" href="${cjLink(b.linkId, b.domain)}" target="_blank" rel="noopener sponsored">
        <span class="brand-cat">${esc(b.category)}</span>
        <span class="brand-name">${esc(b.name)}</span>
        <span class="brand-blurb">${esc(b.blurb)}</span>
        <span class="brand-cta">Visit ${esc(b.name.split(' ')[0])} <i aria-hidden="true">&#8594;</i></span>
      </a>`;
}

const pageTpl = fs.readFileSync(ROOT + '_templates/partner-deals.html', 'utf8');
const page = pageTpl
  .replace('{{PROMO_COUNT}}', String(promos.length))
  .replace('{{BRAND_COUNT}}', String(data.brands.length))
  .replace('{{UPDATED}}', new Date(data.updated + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))
  .replace('{{PROMOS}}', promos.map(promoCard).join(''))
  .replace('{{BRANDS}}', data.brands.map(brandCard).join(''));
fs.writeFileSync(ROOT + 'partner-deals.html', page);

// ── In-post sponsored boxes ───────────────────────────────────────────────────
const START = '<!-- PARTNER-SPOT:START -->';
const END = '<!-- PARTNER-SPOT:END -->';
const spotRe = new RegExp(`\\n?\\s*${START}[\\s\\S]*?${END}`, 'g');

const byPost = new Map();
for (const p of promos) for (const slug of p.posts || []) {
  if (!byPost.has(slug)) byPost.set(slug, []);
  byPost.get(slug).push(p);
}

function spotHtml(list) {
  const rows = list.map(p => `
        <li data-starts="${p.start}" data-ends="${p.end}"><a href="${cjLink(p.linkId, p.domain)}" target="_blank" rel="noopener sponsored"><span><strong>${esc(p.headline)}</strong><em>${esc(p.brand)} &middot; ends ${fmtDate(p.end)}</em></span><i aria-hidden="true">&#8594;</i></a></li>`).join('');
  return `
    ${START}
    <style>
      .gg-spot { position: relative; margin: 40px 0; padding: 22px 24px 18px; border-radius: 12px; background: radial-gradient(ellipse at 0% 0%, rgba(255,85,0,0.10), transparent 60%), #121212; border: 1px solid rgba(255,85,0,0.28); box-shadow: 0 1px 2px rgba(0,0,0,0.5), 0 12px 32px -16px rgba(255,85,0,0.25); }
      .gg-spot-tag { display: inline-block; font-family: 'Barlow Condensed', sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #FF5500; margin-bottom: 4px; }
      .gg-spot h3 { margin: 0 0 12px !important; font-size: 22px !important; }
      .gg-spot ul { list-style: none; padding: 0 !important; margin: 0 0 10px !important; display: grid; gap: 8px; }
      .gg-spot li { margin: 0 !important; }
      .gg-spot li a { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-radius: 8px; background: #181818; border: 1px solid #262626; text-decoration: none; color: #F0F0EE; transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1), border-color 0.2s ease; }
      .gg-spot li a:hover { transform: translateY(-2px); border-color: rgba(255,85,0,0.5); }
      .gg-spot li a:focus-visible { outline: 2px solid #FF5500; outline-offset: 2px; }
      .gg-spot li a:active { transform: scale(0.99); }
      .gg-spot li span { display: flex; flex-direction: column; gap: 2px; }
      .gg-spot li strong { font-size: 15px; font-weight: 600; }
      .gg-spot li em { font-style: normal; font-size: 12px; color: #888; }
      .gg-spot li i { font-style: normal; color: #FF5500; }
      .gg-spot-foot { font-size: 12px !important; color: #777 !important; margin: 0 !important; line-height: 1.6 !important; }
      .gg-spot-foot a { color: #aaa; }
    </style>
    <aside class="gg-spot" aria-label="Sponsored partner deal">
      <span class="gg-spot-tag">Sponsored Partner Deal</span>
      <h3>Limited-Time Sale${list.length > 1 ? 's' : ''}</h3>
      <ul>${rows}
      </ul>
      <p class="gg-spot-foot">Paid partner link: GearGrid earns a commission if you buy. Our picks above are chosen independently. <a href="/partner-deals.html">See all partner deals</a></p>
    </aside>
    <script>(function(){var n=Date.now();document.querySelectorAll('.gg-spot li[data-ends]').forEach(function(li){var s=new Date(li.dataset.starts+'T00:00:00-06:00'),e=new Date(li.dataset.ends+'T23:59:59-06:00');if(n<s||n>e)li.remove();});document.querySelectorAll('.gg-spot').forEach(function(b){if(!b.querySelector('li'))b.remove();});})();</script>
    ${END}`;
}

// Where to put the box: just before "How We Chose", else "Bottom Line", else the FAQ, else end of the article body.
function insertSpot(html, block) {
  for (const marker of [/(\s*)<h2>How We (Chose|Picked|Tested)/, /(\s*)<h2>(Bottom Line|The Bottom Line|Final Verdict)/, /(\s*)<h2>(Frequently Asked|FAQ)/]) {
    const m = html.match(marker);
    if (m) return html.slice(0, m.index) + block + html.slice(m.index);
  }
  const i = html.indexOf('<div class="article-body">');
  if (i === -1) return null;
  const close = html.indexOf('\n  </div>\n</div>', i);
  return close === -1 ? null : html.slice(0, close) + block + html.slice(close);
}

let added = 0, removed = 0;
const missing = [];
for (const f of fs.readdirSync(ROOT + 'blog')) {
  if (!f.endsWith('.html')) continue;
  const slug = f.replace(/\.html$/, '');
  const path = ROOT + 'blog/' + f;
  let html = fs.readFileSync(path, 'utf8');
  const had = html.includes(START);
  const want = byPost.get(slug);
  if (!had && !want) continue;
  html = html.replace(spotRe, '');
  if (want) {
    const next = insertSpot(html, spotHtml(want));
    if (!next) { missing.push(slug + ' (no insertion point)'); continue; }
    html = next; added++;
  } else removed++;
  fs.writeFileSync(path, html);
}
for (const slug of byPost.keys()) if (!fs.existsSync(ROOT + 'blog/' + slug + '.html')) missing.push(slug + ' (post not found)');

console.log(`partner-deals.html: ${promos.length} active promos, ${data.brands.length} brands`);
console.log(`In-post boxes: ${added} written, ${removed} removed`);
if (expired.length) console.log(`Expired promos skipped (safe to delete from deals.json): ${expired.map(p => p.id).join(', ')}`);
if (missing.length) console.log('Warnings:\n  ' + missing.join('\n  '));
