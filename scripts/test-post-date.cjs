const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
process.env.TZ = 'Asia/Seoul';
const source = ts.transpileModule(fs.readFileSync('src/features/diary/post-date.ts', 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS},
}).outputText;
const target = {exports:{}};
vm.runInNewContext(source, {exports:target.exports, Date});
const {postCreatedLabel} = target.exports;

test('creation time shows the local date and time, including UTC date rollover', () => {
  const label = postCreatedLabel('2026-11-30T16:05:00Z');
  assert.match(label, /^작성 /);
  assert.ok(label.includes('2026. 12. 01.'));
  assert.ok(label.includes('01:05'));
});

test('missing or invalid creation time is not replaced by the current date', () => {
  assert.equal(postCreatedLabel(), '작성일 정보 없음');
  assert.equal(postCreatedLabel('invalid'), '작성일 정보 없음');
});
