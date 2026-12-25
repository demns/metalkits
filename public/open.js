// Every link, such as /7002, is a small readable page. This loads the full site over it; without JavaScript the text stays.
(() => {
window.KITS_IMG = async n => '/images/' + n + '.webp';
document.documentElement.classList.add('js');
const done = new Promise(r => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r());
fetch('/page.html').then(r => { if (!r.ok) throw r.status; return r.text(); }).then(async html => {
  await done;
  if (!/<\/html>\s*$/.test(html)) throw 'incomplete';
  const head = document.head.innerHTML.split('<!--head-->')[1].split('<!--/head-->')[0];
  html = html.replace(/<meta name="robots" content="noindex"><title>.*?<\/title>/, () => head);
  document.open(); document.write(html); document.close();
}).catch(() => document.documentElement.classList.remove('js'));
navigator.serviceWorker?.register('/sw.js').catch(() => {});
})();
