// Runs after `next build`. The root layout is shared by both languages, so the export marks every
// page lang="en"; this writes the real language and direction into the Hebrew pages, for crawlers
// and screen readers that read the HTML before any script runs.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const fix = file => {
    const html = readFileSync(file, 'utf8'), next = html.replace('<html lang="en" dir="ltr"', '<html lang="he" dir="rtl"');
    if (next === html) throw new Error(`static-lang: <html> tag not found in ${file}`);
    writeFileSync(file, next);
    return 1;
};
const walk = dir => readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.html') ? fix(join(dir, e.name)) : 0), 0);
console.log(`static-lang: ${walk('out/he') + fix('out/index.html')} Hebrew pages marked`);
