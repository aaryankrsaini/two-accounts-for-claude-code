// Builds claude-2-easy-setup.vsix, the version to share.
// The editor's details page only shows pictures from the web, so its README points to GitHub.
// The guide folder has the same README with its own pictures, which also work offline.
const fs = require('fs');
const path = require('path');
const { writeVsix } = require('../lib/panel-build');

const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const online = manifest.repository.url.replace('github.com', 'raw.githubusercontent.com').replace(/\.git$/, '/main/docs/images/');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/\n## For developers\n[\s\S]*$/, '');
const details = readme.replaceAll('](docs/images/', `](${online}`);
const guide = readme.replaceAll('](docs/images/', '](images/');
manifest.contributes.commands.push({ command: 'claudeTwoAccounts.openGuide', category: 'Two Accounts', title: 'Open Guide' });

const files = new Map([
  ['package.json', { data: Buffer.from(JSON.stringify(manifest, null, 2)) }],
  ['README.md', { data: Buffer.from(details) }],
  ['guide/README.md', { data: Buffer.from(guide) }],
]);
for (const name of fs.readdirSync(path.join(docs, 'images'))) files.set(`guide/images/${name}`, { file: path.join(docs, 'images', name) });
const lib = fs.readdirSync(path.join(root, 'lib')).map((name) => `lib/${name}`);
for (const name of ['extension.js', 'CHANGELOG.md', 'LICENSE', 'media/icon.png', ...lib]) files.set(name, { file: path.join(root, name) });

const out = path.join(root, 'claude-2-easy-setup.vsix');
writeVsix(out, files).then((version) => console.log(`Built ${out} (${version})`));
