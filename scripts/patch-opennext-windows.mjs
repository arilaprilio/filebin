// OpenNext copies traced package links with fs.symlinkSync(). On Windows,
// directory junctions avoid the administrator privilege required by symlinks.
import fs from 'node:fs';

if (process.platform === 'win32') {
  const file = 'node_modules/@opennextjs/aws/dist/build/copyTracedFiles.js';
  if (fs.existsSync(file)) {
    const source = fs.readFileSync(file, 'utf8');
    const from = 'symlinkSync(symlink, to);';
    const to = 'symlinkSync(symlink, to, "junction");';
    if (source.includes(from)) {
      fs.writeFileSync(file, source.replace(from, to));
      console.log('Applied Windows junction workaround for OpenNext.');
    }
  }
}
