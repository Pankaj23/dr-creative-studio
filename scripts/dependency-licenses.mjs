import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const allowed = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'CC0-1.0', '0BSD', 'BlueOak-1.0.0', 'CC-BY-4.0', 'Unlicense', '(MIT OR CC0-1.0)']);
const inventory = [];
const notices = [];
const blocked = [];
for (const [location, entry] of Object.entries(lock.packages)) {
  if (!location) continue;
  const installed = fs.existsSync(path.join(root, location, 'package.json'));
  if (!installed) {
    if (!entry.optional) blocked.push(`${location} missing nonoptional package`);
    continue;
  }
  const directory = path.join(root, location);
  const pkg = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));
  const license = pkg.license;
  if (!allowed.has(license)) blocked.push(`${pkg.name}@${pkg.version}: ${license ?? 'UNKNOWN'}`);
  const files = fs.readdirSync(directory).filter(file => /^(licen[cs]e|notice|copying)(\.|$)/i.test(file) && fs.statSync(path.join(directory, file)).isFile());
  const esbuildBinary = pkg.name.startsWith('@esbuild/') && pkg.version === '0.28.2' && license === 'MIT';
  const inheritedNotice = esbuildBinary ? 'node_modules/esbuild/LICENSE.md' : null;
  if (!files.length && (!inheritedNotice || !fs.existsSync(inheritedNotice))) blocked.push(`${pkg.name}@${pkg.version}: no license notice file`);
  inventory.push(`| ${pkg.name} | ${pkg.version} | ${license} | ${files.length ? location + '/' + files.join(', ') : inheritedNotice} |`);
  for (const file of files) notices.push(`\n===== ${pkg.name}@${pkg.version} / ${file} =====\n${fs.readFileSync(path.join(directory, file), 'utf8')}`);
  if (!files.length && inheritedNotice) notices.push(`\n===== ${pkg.name}@${pkg.version} / upstream esbuild notice =====\n${fs.readFileSync(inheritedNotice, 'utf8')}`);
}
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/DEPENDENCY-INVENTORY.md', `# Installed dependency inventory\n\nGenerated from exact npm lockfile and installed manifests, including development tools and host-platform compiler binaries. Other platforms' optional compiler binaries stay locked but are omitted by npm on this OS.\n\n| Package | Version | SPDX license | Evidence in fresh install |\n| --- | --- | --- | --- |\n${inventory.join('\n')}\n\nRequired license/notice texts are retained in THIRD-PARTY-NOTICES.txt. See DEPENDENCIES.md for release, runtime and bundled-code review.\n`);
fs.writeFileSync('docs/THIRD-PARTY-NOTICES.txt', notices.join('\n'));
if (blocked.length) { console.error(blocked.join('\n')); process.exitCode = 1; } else console.log(`License check passed for ${inventory.length} installed packages; notice files retained.`);
