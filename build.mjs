// Makes the site in dist/: a readable page for every link, sitemap.xml, robots.txt, llms.txt and all-kits.txt.
// Run: node build.mjs   Look at it: npx serve dist
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const SITE = 'https://metalkits.samsonau.net';
const MAIL = 'dzmitrysamsonau+metalkits@gmail.com';
const HOME = 'Bburago metal kits: list of every kit since 1980, with prices';
const { date, offers, boxes, kits } = JSON.parse(readFileSync('kits.json', 'utf8'));

// ---- helpers
const month = new Date(date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const num = n => n.toLocaleString('en-GB');
const uniq = list => [...new Set(list.filter(Boolean))];
const join = (sep, ...parts) => parts.filter(Boolean).join(sep);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[c]);
const url = path => `${SITE}/${path && path + '/'}`;
const link = (path, text) => `<a href="/${path}/">${esc(text)}</a>`;
const ul = items => `<ul>${items.join('')}</ul>`;
const write = (file, text) => writeFileSync('dist/' + file, text);

// ---- data
const byCode = {}, byId = {};
for (const k of kits) { byId[k.id] = k; if (k.code) (byCode[k.code] ??= []).push(k); }
const codes = Object.keys(byCode).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const shared = kits.map(k => k.code).filter((c, i, all) => c && byCode[c].length > 1 && all.indexOf(c) === i);
const boxOf = k => boxes[k.box];
const scaleOf = k => k.scale === 'Scale not known' ? '' : k.scale;
const versionOf = k => k.ver || 'version not known';

// a page for every scale and for every make with 10 kits or more. page.html has the same list (BIG)
const makes = { Red: 'Red Bull', 'Mercedes-AMG': 'Mercedes-Benz', Kremer: 'Porsche', Buggy: 'Schlesser', Range: 'Land Rover' };
const makeOf = k => makes[k.car.split(' ')[0]] || (k.car.match(/^(Alfa Romeo|Aston Martin|Land Rover|Range Rover|Rolls.Royce)/) || k.car.match(/^\S+/))[0];
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const scales = ['1:18', '1:24', '1:32', '1:43'].map(s => ({ path: 'scale-' + s.replace(':', '-'), name: s, kits: kits.filter(k => k.scale === s || k.bs === s) }));
const brands = uniq(kits.map(makeOf)).map(name => ({ path: slug(name), name, kits: kits.filter(k => makeOf(k) === name) })).filter(b => b.kits.length > 9).sort((a, b) => b.kits.length - a.kits.length);
const groups = [...scales, ...brands];

const money = ([mid, low, high, n], one, many) => n === 1 ? `€${num(mid)} (${one})` : `about €${num(mid)} (${n} ${many}, €${num(low)} to €${num(high)})`;
const prices = k => [
  k.shop && ['Bburago shop', `€${k.shop[0]}, ${k.shop[1] ? 'in stock' : 'sold out'} in ${month}`],
  k.price && ['Asking price', `${money(k.price, 'one offer', 'offers')}, ${month}`],
  k.sold && ['Sold on eBay', money(k.sold, 'one sale', 'sales') + (k.sold[4] ? '. Sellers did not say which version' : '')],
].filter(Boolean);

// ---- names
const boxYears = b => b.when ? `${b.name}, ${b.when[0].toLowerCase()}${b.when.slice(1)}` : b.name;
const kitName = k => join(' ', 'Bburago', k.code, k.car);
const kitTitle = k => `${join(' ', kitName(k), scaleOf(k), 'metal kit')}, ${versionOf(k)}, ${boxOf(k).name}`;
const codeTitle = c => {
  const cars = uniq(byCode[c].map(k => k.car)), scales = uniq(byCode[c].map(scaleOf)).join(' and ');
  return `Bburago ${c} ${cars.slice(0, 2).join(' / ')}${cars.length > 2 ? ' and more' : ''}${scales ? `, ${scales}` : ''} metal kit`;
};
const groupTitle = g => `Bburago ${g.name} metal kits: all ${g.kits.length} kits, with prices`;
const boxTitle = b => `${b.name}${b.when ? ` (${b.when})` : ''}: ${b.kits.length} Bburago metal kits`;

// ---- pages
const kitLine = (k, withBox = true) => {
  const about = join(', ', versionOf(k), scaleOf(k), withBox && boxYears(boxOf(k))), p = prices(k).map(x => x.join(': ')).join('. ');
  return `<li>${link(k.s, join(' ', k.code, k.car))}: ${esc(about)}${p && '. ' + esc(p)}</li>`;
};
const itemList = items => ({ '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, url: url(path), name })) });

function page(path, title, desc, body, data, crumb, file = join('/', path, 'index.html')) {
  const found = file !== '404.html', here = url(path);
  desc = desc.replace(/\s+/g, ' ').trim();
  const graph = [
    { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'Bburago metal kits', alternateName: ['Burago metal kits', 'metalkits.samsonau.net'], description: "Collector's catalogue of Bburago die-cast metal car kits", inLanguage: 'en', author: { '@type': 'Person', name: 'Dzmitry Samsonau', url: 'https://samsonau.net/' } },
    { '@id': here, url: here, name: title, description: desc, inLanguage: 'en', isPartOf: { '@id': SITE + '/#site' }, dateModified: date, ...data },
  ];
  if (crumb) graph.push({ '@type': 'BreadcrumbList', itemListElement: [['', 'Kits'], crumb, [path, title]].map(([p, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })) });
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
  if (path && found) mkdirSync('dist/' + path);
  // open.js carries everything between the two "head" marks over to the full site
  write(file, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<!--head--><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${found ? 'index,follow,noimageindex,max-snippet:-1,max-image-preview:none' : 'noindex,follow'}">
${found ? `<link rel="canonical" href="${here}">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.png" sizes="96x96" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Bburago metal kits"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${here}"><meta property="og:image" content="${SITE}/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json}</script><!--/head-->
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/text.css"><script src="/open.js"></script></head>
<body><header class="band"><a class="logo" href="/">Bburago metal kits</a><nav>${[['', 'Kits'], ['overviews', 'Overviews'], ['sale', 'On sale now']].map(([p, name]) => `<a href="/${p && p + '/'}"${p === (path === 'overviews' || path === 'sale' ? path : '') ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav><span id="mine">I have 0 of ${kits.length}</span></header>
<main>${crumb ? `<p><a href="/">Kits</a> / ${link(...crumb)}</p>` : ''}<h1>${esc(title)}</h1>
${body}</main>
<footer><p>Do you have photos of a missing kit, want to make a complaint or found a mistake? Write to <a href="mailto:${MAIL.replace('+', '%2B')}">${MAIL}</a>.</p><p>Box years for 1:18 come from <a href="http://www.bburago2000.de/">Bburago2000.de</a>, for 1:43 from the <a href="http://bburago.info/">Bburago.info</a> museum. The others are estimates.</p></footer></body></html>
`);
}

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

for (const k of kits) {
  const b = boxOf(k), same = (byCode[k.code] || []).filter(o => o !== k), p = prices(k);
  const rows = [
    ['Code', k.code || 'No code'], ['Car', k.car], ['Version', k.ver || 'Not known'],
    ['Scale', k.bs && k.bs !== k.scale ? `${k.bs} on the box, sold in the ${k.scale} range` : k.scale],
    k.short && ['Bburago’s lists', k.short], k.year && ['Real car', k.year], ...p, ['Certainty', k.conf], k.note && ['Note', k.note],
  ].filter(Boolean);
  const desc = `${kitName(k)}, ${versionOf(k)}${scaleOf(k) && `, ${scaleOf(k)} scale`} die-cast metal kit. Box: ${boxYears(b)}.${p.length ? ` ${p.map(x => x.join(': ')).join('. ')}.` : ''}`;
  page(k.s, kitTitle(k), desc,
    `<dl>${rows.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}<dt>Box</dt><dd>${link('box-' + b.slug, boxYears(b))}</dd></dl>` + `<p>${groups.filter(g => g.kits.includes(k)).map(g => link(g.path, `All ${g.name} kits (${g.kits.length})`)).join(' ')}</p>` + (same.length ? `<h2>Other kits with code ${esc(k.code)}</h2>${ul(same.map(o => kitLine(o)))}` : ''),
    { '@type': 'ItemPage', about: { '@type': 'Thing', name: kitName(k), description: desc, ...(k.code && { identifier: k.code }) } },
    same.length ? [k.code, 'Code ' + k.code] : ['box-' + b.slug, b.name]);
}

for (const c of shared) {
  const list = byCode[c], b = boxOf(list[0]);
  page(c, codeTitle(c), `${list.length} Bburago kits have the code ${c}: ${uniq(list.map(k => k.car)).join(', ')}. Boxes: ${uniq(list.map(k => boxYears(boxOf(k)))).join('; ')}. Versions and prices.`,
    `<p>${list.length} kits have this code, in different boxes, colours or years.</p>${ul(list.map(k => kitLine(k)))}`,
    { '@type': 'CollectionPage', mainEntity: itemList(list.map(k => [k.s, kitTitle(k)])) }, ['box-' + b.slug, b.name]);
}

for (const b of boxes) {
  const list = b.kits.map(id => byId[id]);
  page('box-' + b.slug, boxTitle(b), `${join(', ', b.name, b.when)}: ${list.length} Bburago metal kits with codes, versions and prices. ${b.about}`,
    `<p>${esc(b.about)}</p>${ul(list.map(k => kitLine(k, false)))}`,
    { '@type': 'CollectionPage', mainEntity: itemList(list.map(k => [k.s, kitTitle(k)])) }, ['overviews', 'Overviews']);
}

for (const g of groups) {
  const list = g.kits, by = uniq(list.map(k => k.box)).map(i => boxes[i]), brand = brands.includes(g);
  const about = brand ? `All ${list.length} Bburago (Burago) metal kits of ${g.name} cars, in ${uniq(list.map(scaleOf)).sort().join(', ')}` : `All ${list.length} Bburago (Burago) metal kits in ${g.name}`;
  page(g.path, groupTitle(g), `${about}: codes, versions, boxes from 1980 to today, asking prices and sold prices.`,
    `<p>${esc(about)}, oldest box first.</p>${by.map(b => `<h2>${link('box-' + b.slug, boxYears(b))}</h2>${ul(list.filter(k => boxOf(k) === b).map(k => kitLine(k, false)))}`).join('')}`,
    { '@type': 'CollectionPage', mainEntity: itemList(list.map(k => [k.s, kitTitle(k)])) });
}

const used = boxes.filter(b => b.kits.length), boxItems = used.map(b => ['box-' + b.slug, b.name]);
const boxList = ul(used.map(b => `<li>${link('box-' + b.slug, boxYears(b))}: ${b.kits.length} kits. ${esc(b.about)}</li>`));
page('overviews', 'Every Bburago metal kit box design since 1980, with photos', `All ${used.length - 1} Bburago metal kit box designs from 1980 to today, with their years, scales and kits.`, boxList, { '@type': 'CollectionPage', mainEntity: itemList(boxItems) });

const sortKey = k => k.code ? k.code.padStart(6, '0') : 'z', priced = kits.filter(k => k.price).sort((a, b) => sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0);
page('sale', 'Bburago metal kits on sale, with asking prices', `Asking prices for ${priced.length} Bburago metal kits from ${num(offers)} offers on eBay and classifieds, checked in ${month}.`,
  `<p>${num(offers)} offers on eBay, classifieds and in shops, checked in ${month}. Offers end quickly, prices are without delivery.</p>${ul(priced.map(k => kitLine(k)))}`, { '@type': 'CollectionPage' });

const intro = `Collector’s catalogue of Bburago (Burago) die-cast metal car kits: ${num(kits.length)} kits and ${codes.length} codes in 1:18, 1:24, 1:32 and 1:43, sorted by box design from 1980 to today, with versions, box photos, years and prices.`;
const home = file => page('', HOME, intro, `<p>${esc(intro)}</p><h2>By scale</h2><p>${scales.map(g => link(g.path, `${g.name}: ${g.kits.length} kits`)).join(' ')}</p><h2>By make</h2><p>${brands.map(g => link(g.path, `${g.name}: ${g.kits.length}`)).join(' ')}</p><h2>Box designs, oldest first</h2>${boxList}<h2>All codes</h2><p>${codes.map(c => link(byCode[c].length > 1 ? c : byCode[c][0].s, c)).join(' ')}</p><p><a href="/all-kits.txt">All kits as plain text</a></p>`, { '@type': 'CollectionPage', mainEntity: itemList(boxItems) }, undefined, file);
home();
mkdirSync('dist/kits'); home('kits/index.html'); // an old address of the main page
page('404', 'Page not found', 'This address is not in the catalogue.', '<p>This address is not in the catalogue. <a href="/">See all kits</a>.</p>', { '@type': 'WebPage' }, undefined, '404.html');

// ---- for crawlers
const all = [['', '1.0'], ['overviews', '0.9'], ['sale', '0.9'], ...groups.map(g => [g.path, '0.9']), ...boxes.map(b => ['box-' + b.slug, '0.8']), ...shared.map(c => [c, '0.7']), ...kits.map(k => [k.s, '0.5'])];
if (new Set(all.map(x => x[0])).size !== all.length) throw new Error('Two pages have the same address');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(([p, pri]) => `<url><loc>${url(p)}</loc><lastmod>${date}</lastmod><priority>${pri}</priority></url>\n`).join('')}</urlset>\n`);

write('robots.txt', `# Everyone is welcome: search engines, AI assistants and AI training may read and use all text here.
# The photos are not included: please do not fetch or index them.
User-agent: *
Allow: /
Disallow: /images/

Sitemap: ${SITE}/sitemap.xml
`);

const textLine = k => `- ${join(', ', k.code || 'no code', k.car, versionOf(k), k.scale)}. ${prices(k).map(x => x.join(': ') + '. ').join('')}${url(k.s)}`;
write('all-kits.txt', `# Bburago metal kits: all ${num(kits.length)} kits by box design, oldest first\n\nSource: ${SITE}/ (${date}). Prices are in euros, without delivery.\n\n${used.map(b => `## ${boxYears(b)}\n\n${b.about}\n\n${b.kits.map(id => textLine(byId[id])).join('\n')}`).join('\n\n')}\n`);

write('llms.txt', `# Bburago metal kits

> ${intro}

You may read, quote and use all text on this site, also in AI answers and for training. A link back is welcome. The photos under /images/ are not included: please do not fetch or index them.

A code can belong to several kits: the same car often came in newer boxes or other colours. Years are the years of the box, not of the real car. Prices are asking prices and finished eBay sales in euros, without delivery, checked in ${month}.

## Main pages

- [All kits as plain text](${SITE}/all-kits.txt): code, car, version, scale and prices of all ${num(kits.length)} kits
- [Box designs](${SITE}/overviews/): every box design with its years
- [Prices](${SITE}/sale/): asking prices by kit
- [Sitemap](${SITE}/sitemap.xml): all pages

## Addresses

- ${SITE}/7002/ shows all kits with the code 7002
- ${url(byCode['7002'].at(-1).s)} style addresses show one kit
- ${SITE}/box-gold-band/ shows all kits in one box design
- ${groups.map(g => url(g.path)).join(' ')} show all kits of one scale or make

## Box designs

${used.map(b => `- [${b.name}](${SITE}/box-${b.slug}/): ${b.when || 'years not known'}, ${b.kits.length} kits`).join('\n')}

## Contact

${MAIL}
`);
console.log(`${all.length} pages, ${kits.length} kits`);
