// Builds the game into one self-contained HTML file (fonts, CSS and code inlined; works offline).
// Since 6.2 the code lives in src/game.js — the whole game with three.js, as one readable file.
import { transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(root, 'dist');
fs.mkdirSync(out, { recursive: true });
// 6.3: the defence mode lives in its own file and goes in at its marker, inside the game's scope
const src = fs.readFileSync(path.join(root, 'src/game.js'), 'utf8').replace('/*__DEFENSE__*/', () => fs.readFileSync(path.join(root, 'src/defense.js'), 'utf8'));
const res = await transform(src, { minify: !process.env.NOMIN, target: 'es2020', charset: 'utf8', legalComments: 'none' });
const js = res.code.replace(/<\/script/gi, '<\\/script');
const fonts = fs.readFileSync(path.join(root, 'src/fonts.css'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
let html = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
html = html.replace('/*__FONTS__*/', () => fonts).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('built', (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB');
