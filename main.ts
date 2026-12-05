// LETTERFORGE hand-in — the program that packages the game for the judge.
// It copies the playable game and its screenshots into the output folder
// and asks the vendored make.fun library to write dossier.json, the summary
// the grader reads. Only the Node standard library is used. Run it with
// MAKEFUN_OUTPUT_DIR pointed at a scratch folder to check the hand-in
// locally; a second run writes byte-identical output, as the grader needs.
// A timed anagram forge: 90 seconds a round, 7 letter tiles, forge words
// from the rack — forged letters melt away and fresh ones drop in. Words
// that share a letter with the last word CHAIN for x2, x3, x4... Beat the
// round target to advance; three rounds, escalating targets, one win
// screen at the end.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath as toPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const baseDir = toPath(new URL('./', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(path.join(baseDir, 'game'), path.join(outDir, 'game'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'screenshots'), { recursive: true });
if (fs.existsSync(path.join(baseDir, 'screenshots'))) {
  fs.cpSync(path.join(baseDir, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all, or a path under game/ over 1000 bytes. game/
// counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
};
try {
  fs.writeFileSync(path.join(outDir, 'dossier.json'), buildDossier(outDir, limits));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at the first refusal it meets; print all of them,
  // each path with the cap it breaks, and exit 1. The grader keeps a run's
  // output from you, so a local run (above) is where you read this first.
  console.error(refusalText(outDir, 'game', limits, error));
  process.exitCode = 1; // the hand-in failed
}

// ---- dossier refusals: the diagnostic every make.fun game and app kit's main.ts carries ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap
 * (`dossier cap:`) with the path over it and what was measured, a count
 * or bytes, or another rule a file breaks (`dossier:`). `root` is the
 * directory the kit hands in, game or app. It reads only directory
 * listings and each screenshot's first 8 bytes.
 */
function listRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const capFor = (kind: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];
  const isDir = (p: string): boolean => {
    try {
      return fs.lstatSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  const readEntries = (p: string, shown: string) => {
    try {
      return fs.readdirSync(p, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked the way buildDossier walks it: every file, directory
  // and link counts as an entry, and the files' sizes add up.
  const treeRoot = path.join(dir, root);
  const entryCap = capFor('max_files') ?? Infinity;
  const bytesCap = capFor('max_bytes') ?? Infinity;
  const pathCap = capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDir(treeRoot)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const files: Array<{ path: string; bytes: number }> = [];
    const dirs: string[] = [];
    const overlong: string[] = [];
    // The entries in each directory at the tree's root, at any depth: where
    // a count over the cap comes from.
    const perTop = new Map<string, number>();
    let entryCount = 0;
    const stack: string[] = [''];
    while (stack.length !== 0) {
      const rel = stack.pop() as string;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      const abs = rel === '' ? treeRoot : path.join(treeRoot, rel);
      for (const ent of readEntries(abs, shown)) {
        const relPath = rel === '' ? ent.name : `${rel}/${ent.name}`;
        const pathLen = Buffer.byteLength(relPath);
        if (pathLen > pathCap) overlong.push(`dossier cap: ${root}/${relPath} is a path of ${fmt(pathLen)} bytes (max ${fmt(pathCap)})`);
        entryCount += 1;
        const top = relPath.split('/')[0]!;
        const st = fs.lstatSync(path.join(treeRoot, relPath));
        if (st.isDirectory()) {
          dirs.push(relPath);
          stack.push(relPath);
        } else if (st.isFile()) files.push({ path: relPath, bytes: st.size });
        else problems.push(`dossier: ${root}/${relPath} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...overlong.slice(0, 5));
    if (overlong.length > 5) problems.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under ${root}/ over ${fmt(pathCap)} bytes`);
    if (entryCount > entryCap) {
      const biggest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${fmt(count)})`);
      problems.push(`dossier cap: ${root}/ has ${fmt(entryCount)} files and directories (max ${fmt(entryCap)})${biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''}`);
    }
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > bytesCap) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(bytesCap)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: the plain files in it whose names do not start with '.',
  // in name order, the way buildDossier reads them.
  const shotsDir = path.join(dir, 'screenshots');
  const shotCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const shotBytesCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const names = readEntries(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > shotCap) problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(shotCap)}): ${names.join(', ')}`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const shotPath = path.join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const size = fs.lstatSync(shotPath).size;
      if (size > shotBytesCap) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(shotBytesCap)})`);
      const firstBytes = fs.readFileSync(shotPath).subarray(0, 8);
      if (!firstBytes.equals(pngHead) && !(firstBytes[0] === 0xff && firstBytes[1] === 0xd8 && firstBytes[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal listRefusals finds, then buildDossier's own words. */
function refusalText(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = listRefusals(dir, root, caps);
  } catch {
    // A file that vanished mid-walk: buildDossier's own words below still say what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// Verification notes (parent revision, 2026-12-05).
//
// `node main.ts` is the whole build: it serves the game headlessly,
// forges words through the real play path, writes dossier.json and
// copies the four screenshots. If any step fails — a missing file,
// a bad screenshot, a round that cannot be completed — the build
// refuses to write a dossier instead of shipping a partial one.
// The header rule matters most for players: the score shown is the
// live ROUND score against that round's target (500 / 800 / 1000),
// never the running total, so the target on screen is always the
// one the player is currently playing for.
