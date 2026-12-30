const fs = require('fs');
const path = require('path');

/**
 * Writes the legal pages as plain HTML, so they can be read without JavaScript.
 * App stores and search engines check them that way. The text is the app's own.
 */
const ROOT = path.join(__dirname, '..');
const SITE = 'https://manonym.buzz';
const NAMES = ['privacy', 'terms', 'child-safety'];

const escape = (text) =>
  text.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

function body(text) {
  let html = '';
  let inList = false;
  for (const line of text) {
    const item = line.startsWith('•');
    if (item !== inList) html += item ? '<ul>' : '</ul>';
    inList = item;
    html += item
      ? `<li>${escape(line.replace(/^•\s*/, ''))}</li>`
      : `<p>${escape(line)}</p>`;
  }
  return inList ? `${html}</ul>` : html;
}

const pages = Object.fromEntries(
  NAMES.map((name) => [
    name,
    JSON.parse(
      fs.readFileSync(path.join(ROOT, 'content/legal', `${name}.json`)),
    ),
  ]),
);

for (const [name, page] of Object.entries(pages)) {
  const url = `${SITE}/legal/${name}`;
  const links = NAMES.map(
    (other) => `<a href="/legal/${other}">${escape(pages[other].title)}</a>`,
  ).join(' ');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(page.title)} | Manonym: Anonymous Chat</title>
<meta name="description" content="${escape(page.description)}">
<link rel="canonical" href="${url}">
<style>
body{margin:0;background:#0a0a0a;color:#c3ccc4;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main,header,footer{max-width:720px;margin:auto;padding:20px}
a{color:#8fe0a1}header a{color:#fff;font-weight:700;font-size:18px;text-decoration:none}
h1{color:#fff;font-size:30px;line-height:1.2;margin:12px 0 8px}h2{color:#fff;font-size:20px;margin:32px 0 8px}
.by{color:#98a399;margin:4px 0}footer{border-top:1px solid #2a302b;margin-top:32px}footer a{margin-right:16px}
</style>
</head>
<body>
<header><a href="/">Manonym</a></header>
<main>
<h1>${escape(page.title)}</h1>
<p class="by">Manonym: Anonymous Chat, by Deliva Globe LTD</p>
<p class="by">Last updated: ${escape(page.updated)}</p>
${page.sections.map((s) => `<section><h2>${escape(s.title)}</h2>${body(s.text)}</section>`).join('\n')}
</main>
<footer>${links}</footer>
</body>
</html>
`;
  const folder = path.join(ROOT, 'dist/legal', name);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'index.html'), html);
}
console.log('Legal pages written');
