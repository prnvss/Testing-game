// Zips the built plugin into store-studio/release/store-studio.zip, ready to upload to WordPress.
import {execFileSync} from 'node:child_process';
import {mkdirSync, rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const at = p => fileURLToPath(new URL(p, import.meta.url));
mkdirSync(at('../release'), {recursive: true});
rmSync(at('../release/store-studio.zip'), {force: true});
execFileSync('zip', ['-qrX', at('../release/store-studio.zip'), 'store-studio', '-x', '*.DS_Store'], {cwd: at('../plugin'), stdio: 'inherit'});
console.log('store-studio/release/store-studio.zip');
