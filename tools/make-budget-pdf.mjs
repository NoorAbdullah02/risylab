import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const xlsx = join(root, 'docs', 'RisyLab-Budget-and-Plan.xlsx');
const pdf = join(root, 'docs', 'RisyLab-Budget-and-Plan.pdf');

if (!existsSync(xlsx)) {
  console.error('Missing docs/RisyLab-Budget-and-Plan.xlsx. Run `npm run budget` first.');
  process.exit(1);
}

const candidates = ['/snap/bin/libreoffice', 'soffice', 'libreoffice'];
const found = candidates.filter((bin) => {
  try {
    execFileSync(bin, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})[0];

if (!found) {
  console.error('LibreOffice is not installed. Install it, or open the xlsx and export a PDF by hand.');
  process.exit(1);
}

execFileSync(found, ['--headless', '--convert-to', 'pdf', '--outdir', join(root, 'docs'), xlsx], { stdio: 'inherit' });

if (!existsSync(pdf)) {
  console.error('The PDF was not created. LibreOffice may be confined (snap) and unable to write to that folder.');
  process.exit(1);
}

console.log(`PDF ready: docs/RisyLab-Budget-and-Plan.pdf (${Math.round(statSync(pdf).size / 1024)} kB)`);
