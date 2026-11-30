const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function store() {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync('src/features/lounge/store.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => name === 'react' ? { createContext: () => ({}) } : {},
  });
  return module.exports;
}

test('manual photo location survives a delayed editor change and upload response', () => {
  const { loungeReducer, initialState, makeDraft } = store();
  const draft = makeDraft();
  draft.days[0].photos = ['photo', 'other'];
  draft.days[0].photoDetails = {
    photo: { place: '', time: '14:01', previewUrl: 'https://example.test/photo.jpg', locationStatus: '사진 GPS가 없어요' },
    other: { place: '다른 사진', time: '' },
  };
  let state = { ...initialState, draft };
  const info = { place: '수동 주소', address: '수동 주소', time: '14:01', latitude: 35, longitude: 128, locationSource: 'manual' };
  state = loungeReducer(state, { type: 'photo-details', day: 0, photo: 'photo', info });
  // The background editor only updates its own fields, using the current draft.
  state = loungeReducer(state, { type: 'draft-day', day: 0, fields: { body: '수정한 본문', photos: ['photo', 'other'] } });
  state = loungeReducer(state, { type: 'photo-location', day: 0, photo: 'photo', info: { place: '', time: '', locationSource: 'exif' } });
  const saved = state.draft.days[0].photoDetails.photo;
  assert.equal(saved.address, '수동 주소');
  assert.equal(saved.latitude, 35);
  assert.equal(saved.locationSource, 'manual');
  assert.equal(saved.previewUrl, 'https://example.test/photo.jpg');
  assert.equal(state.draft.days[0].body, '수정한 본문');
  assert.equal(state.draft.days[0].photoDetails.other.place, '다른 사진');
  assert.equal(draft.days[0].photoDetails.photo.place, '');
});

test('location removal clears coordinates and saving a removed photo does not restore it', () => {
  const { loungeReducer, initialState, makeDraft } = store();
  const draft = makeDraft();
  draft.days[0].photos = ['photo'];
  draft.days[0].photoDetails = { photo: { place: '주소', time: '', latitude: 35, longitude: 128 } };
  let state = loungeReducer({ ...initialState, draft }, {
    type: 'photo-details', day: 0, photo: 'photo',
    info: { place: '', time: '', address: undefined, latitude: undefined, longitude: undefined, locationSource: 'manual' },
  });
  assert.equal(state.draft.days[0].photoDetails.photo.latitude, undefined);
  state = loungeReducer(state, { type: 'draft-day', day: 0, fields: { photos: [] } });
  state = loungeReducer(state, { type: 'photo-details', day: 0, photo: 'photo', info: { place: '늦은 저장', time: '' } });
  assert.equal(state.draft.days[0].photoDetails.photo.place, '');
});
