#!/usr/bin/env node
/**
 * 인생여권 — 배포용 JS 난독화(암호화) 빌드
 *
 *   src/js/*.js  (읽기 쉬운 원본 소스, 보존)   ──javascript-obfuscator──▶   js/*.js  (배포되는 난독화 번들)
 *
 * · index.html 은 그대로 js/<file>.js 를 로드한다. (Vercel·GitHub Pages 정적 배포 대상)
 * · 원본은 src/js/ 에만 두고, 배포 폴더 js/ 는 이 스크립트의 산출물이다.
 * · 전역(renameGlobals: false)은 건드리지 않는다 — index.html 의 inline onclick 핸들러
 *   (startGame, selectGender, openSheet …)와 window.LifeGame / window.__phaserGame 핸드오프,
 *   countries.js·birth.js 가 서로 공유하는 전역 상수(COUNTRIES, flagOf, drawBirthOrigin …)가 그대로 동작한다.
 *
 * 실행:  npm install && npm run build:obf        (또는 node scripts/build-obf.mjs [--check])
 *        --check : js/ 번들이 src/js/ 보다 최신인지만 확인(빌드 안 함)
 */
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src', 'js');
const OUT = join(ROOT, 'js');

// 파일별 난독화 강도 — 엔진(game.js)은 문자열 암호화 + 제어흐름 평탄화까지, 데이터(countries.js)는 가볍게.
const BASE = {
  compact: true,
  target: 'browser',
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  renameProperties: false,
  simplify: true,
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayIndexShift: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersChainedCalls: false,
  stringArrayWrappersParametersMaxCount: 3,
  stringArrayWrappersType: 'variable',
  // 문자열 호출 변환(stringArrayCallsTransform)은 game.js 를 800KB 넘게 불려 모바일 초기 로딩에
  // 해가 되므로 끈다. 문자열은 RC4 암호화된 배열에서 런타임에 복호화된다.
  stringArrayCallsTransform: false,
  splitStrings: false,
  unicodeEscapeSequence: false,
  selfDefending: true,
  debugProtection: false,
  disableConsoleOutput: false,
  log: false,
};

const PROFILES = {
  // 엔진(game.js): RC4 문자열 배열 + 제어흐름 평탄화 + 문자열 분할 → 약 320KB (원본 125KB)
  'game.js': { ...BASE, stringArrayThreshold: 0.9, splitStrings: true, splitStringsChunkLength: 8, controlFlowFlattening: true, controlFlowFlatteningThreshold: 0.2 },
  'scene.js': { ...BASE, stringArrayThreshold: 0.85, splitStrings: true, splitStringsChunkLength: 8, controlFlowFlattening: true, controlFlowFlatteningThreshold: 0.2 },
  'birth.js': { ...BASE, stringArrayThreshold: 0.85, splitStrings: true, splitStringsChunkLength: 8, controlFlowFlattening: true, controlFlowFlatteningThreshold: 0.2 },
  // countries.js : 순수 데이터 표(86개국·세계 지도 마스크). 문자열 배열 암호화만 적용한다.
  'countries.js': { ...BASE, stringArrayThreshold: 0.7, controlFlowFlattening: false, splitStrings: false, selfDefending: false },
};

const checkOnly = process.argv.includes('--check');
mkdirSync(OUT, { recursive: true });

const files = readdirSync(SRC).filter((f) => f.endsWith('.js')).sort();
let totalIn = 0, totalOut = 0, stale = [];

for (const file of files) {
  const srcPath = join(SRC, file);
  const outPath = join(OUT, file);
  const src = readFileSync(srcPath, 'utf8');
  const profile = PROFILES[file] || BASE;
  totalIn += Buffer.byteLength(src);

  if (checkOnly) {
    if (!existsSync(outPath) || statSync(outPath).mtimeMs < statSync(srcPath).mtimeMs) stale.push(file);
    continue;
  }

  const t0 = Date.now();
  const result = JavaScriptObfuscator.obfuscate(src, {
    ...profile,
    inputFileName: `src/js/${file}`,
    sourceMap: false,
  });
  const code = `/* 인생여권 배포용 번들 — 원본: src/js/${file} (javascript-obfuscator로 난독화됨). 직접 수정하지 말고 src/js/ 를 고친 뒤 npm run build:obf */\n` + result.getObfuscatedCode();
  writeFileSync(outPath, code, 'utf8');
  const outBytes = Buffer.byteLength(code);
  totalOut += outBytes;
  console.log(`${file.padEnd(14)} ${(Buffer.byteLength(src) / 1024).toFixed(1).padStart(7)}KB → ${(outBytes / 1024).toFixed(1).padStart(7)}KB  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

if (checkOnly) {
  if (stale.length) {
    console.error('STALE bundles (run npm run build:obf):', stale.join(', '));
    process.exit(1);
  }
  console.log('js/ bundles are up to date with src/js/ ✅');
} else {
  console.log(`TOTAL ${(totalIn / 1024).toFixed(1)}KB → ${(totalOut / 1024).toFixed(1)}KB  (${files.length} files)`);
}
