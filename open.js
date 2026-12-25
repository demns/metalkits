// Every link, such as /7002, is a small page that loads the same site. Pictures load when they come into view.
window.KITS_IMG = async n => '/images/' + n + '.webp';
fetch('/page.html').then(r => r.text()).then(html => { document.open(); document.write(html); document.close(); });
