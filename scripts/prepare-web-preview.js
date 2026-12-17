// Makes the `expo export --platform web` output work when hosted under any sub-path
// (e.g. as a web preview), not only at the site root.
// Usage: node scripts/prepare-web-preview.js dist
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || 'dist';
const jsDir = path.join(dir, '_expo/static/js/web');
const bundles = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js'));

for (const f of bundles) {
  const p = path.join(jsDir, f);
  let s = fs.readFileSync(p, 'utf8');
  // Asset URLs like "/assets/..." become relative to the page's folder at runtime.
  s = s.replace(/([=:,(])"\/assets\//g, '$1(self.__HC_BASE||"/")+"assets/');
  fs.writeFileSync(p, s);
}

const entry = bundles.find((f) => f.startsWith('entry-'));
const loader = `<script>
(function(){
  var b = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
  self.__HC_BASE = b;
  // Expo Router reads the path; start the app at "/" wherever the files are hosted.
  try { if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash); } catch (e) {}
  var s = document.createElement('script');
  s.src = b + 'web/${entry}';
  document.body.appendChild(s);
})();
</script>`;

let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
html = html.replace(/<script src="\/_expo[^>]*><\/script>/g, '');
html = html.replace('<link rel="icon" href="/favicon.ico"/>', '');
html = html.replace(
  '<title>TribeMate</title>',
  '<title>TribeMate</title>\n    <meta name="claude:search" content="Web preview of the TribeMate mobile app prototype, a global community and resident discovery app for residents, expats and travellers. Ask the assistant for anything nearby, browse food, stays, shopping, health, services, rides, events and embassy help by city, and join communities by language or home country. Clean teal travel-app design with light and dark themes." />\n    <style>html,body{background:#F4F6FA}@media (prefers-color-scheme:dark){html,body{background:#0A1220}}</style>',
);
html = html.replace('</body>', `${loader}\n</body>`);
fs.writeFileSync(path.join(dir, 'index.html'), html);
// Some hosts reserve names starting with "_": serve the bundle from web/ instead.
fs.mkdirSync(path.join(dir, 'web'), { recursive: true });
fs.renameSync(path.join(jsDir, entry), path.join(dir, 'web', entry));
fs.rmSync(path.join(dir, '_expo'), { recursive: true, force: true });
console.log('Prepared', entry);
