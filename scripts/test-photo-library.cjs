const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function photoLibrary({ os = 'android', entries = [], fail = false } = {}) {
  const calls = [];
  function load(file, modules) {
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(code, { module, exports: module.exports, require: id => {
      calls.push(id);
      return modules[id];
    } });
    return module.exports;
  }
  const metadata = load('src/features/lounge/photo-metadata.ts', {});
  class Query {
    eq() { return this; }
    within() { return this; }
    limit() { return this; }
    offset(value) { this.start = value; return this; }
    async exeForMetadata() { return entries.slice(this.start, this.start + 100); }
  }
  const helper = load('src/features/lounge/photo-library.ts', {
    './photo-metadata': metadata,
    'react-native': { Platform: { OS: os, Version: 35 } },
    'expo-media-library': { Query, AssetField: {}, MediaType: {} },
    'expo-media-library/legacy': {
      async getAssetInfoAsync(id) {
        calls.push({ originalId: id });
        if (fail) throw new Error('access denied');
        return { location: { latitude: 35.2, longitude: 128.1 } };
      },
    },
  });
  return { ...helper, calls };
}
const asset = { uri: 'file:///cache/photo.jpg', fileName: 'original.jpg', width: 3000, height: 4000 };
const entry = { id: 'content://media/external_primary/images/media/42', filename: 'original.jpg', width: 3000, height: 4000 };

test('missing picker asset ID can recover GPS from a unique matching original', async () => {
  const helper = photoLibrary({ entries: [entry] });
  const result = await helper.readSelectedPhotoMetadata(asset, true);
  assert.equal(result.gps.latitude, 35.2);
  assert.ok(helper.calls.some(call => call.originalId === '42'));
});

test('duplicate filenames or mismatched dimensions never select an arbitrary original', async () => {
  const duplicate = photoLibrary({ entries: [entry, { ...entry, id: entry.id.replace('42', '43') }] });
  assert.equal((await duplicate.readSelectedPhotoMetadata(asset, true)).locationIssue, 'original-ambiguous');
  assert.ok(!duplicate.calls.some(call => call.originalId));
  const wrongSize = photoLibrary({ entries: [{ ...entry, height: 3000 }] });
  assert.equal((await wrongSize.readSelectedPhotoMetadata(asset, true)).locationIssue, 'original-missing');
});

test('original lookup scans metadata pages and accepts rotated dimensions', async () => {
  const entries = Array.from({ length: 100 }, (_, i) => ({ ...entry, filename: i + '.jpg' }));
  entries.push({ ...entry, width: 4000, height: 3000 });
  const helper = photoLibrary({ entries });
  assert.equal((await helper.readSelectedPhotoMetadata(asset, true)).gps.longitude, 128.1);
});

test('original read errors are distinguishable from a photo without GPS', async () => {
  const helper = photoLibrary({ fail: true });
  assert.equal((await helper.readSelectedPhotoMetadata({ ...asset, assetId: '42' }, true)).locationIssue, 'original-read-failed');
});

test('iOS and existing EXIF coordinates do not invoke Android original lookup', async () => {
  const helper = photoLibrary({ os: 'ios' });
  const result = await helper.readSelectedPhotoMetadata({ ...asset, exif: { GPSLatitude: 37, GPSLongitude: 127 } }, true);
  assert.equal(result.gps.latitude, 37);
  assert.ok(!helper.calls.includes('expo-media-library'));
  assert.ok(!helper.calls.includes('expo-media-library/legacy'));
  const android = photoLibrary();
  assert.equal((await android.readSelectedPhotoMetadata(asset, false)).gps, null);
  assert.ok(!android.calls.includes('expo-media-library'));
});
