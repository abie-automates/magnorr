// Build step: pull client logos into assets/logos. Never fails the build;
// the page falls back to a text wordmark if a file is missing.
const fs = require('fs');
const path = require('path');
const L = {
  'just-russel.svg': 'https://justrussel.com/wp-content/uploads/logo-light.svg',
  'fini.png': 'https://framerusercontent.com/images/mBRZuujubLhzchlsySqnVkhAdko.png',
};
(async () => {
  const dir = path.join(__dirname, '..', 'assets', 'logos');
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, url] of Object.entries(L)) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 200) throw new Error('too small');
      fs.writeFileSync(path.join(dir, name), b);
      console.log('logo ok', name, b.length);
    } catch (e) { console.log('logo skipped', name, String(e)); }
  }
})();
