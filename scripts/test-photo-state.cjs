const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

// Run the real reducers together, replacing only the app's external dependencies.
function loadModule(name) {
  const extension = name === './store' ? 'tsx' : 'ts';
  const source = fs.readFileSync(`src/features/lounge/${name}.${extension}`, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require(dependency) {
      if (dependency === 'react') return { createContext: () => ({}) };
      if (dependency === './draft' || dependency.endsWith('-reducer') || dependency === '../diary/diary-document') {
        return loadModule(dependency);
      }
      return {};
    },
  });
  return module.exports;
}

const { loungeReducer, initialState, makeDraft } = loadModule('./store');
const { mockState } = loadModule('./mock-data');

test('only test fixtures contain sample posts, friends, searches and notices', () => {
  for (const key of ['posts', 'friends', 'received', 'recent', 'notices']) {
    assert.equal(initialState[key].length, 0);
    assert.ok(mockState[key].length > 0);
  }
});

test('saving resets the draft, liking and restoring keep a single post', () => {
  const post = mockState.posts[0];
  const saved = loungeReducer(mockState, { type: 'saved', post });
  assert.notEqual(saved.draft.draftKey, mockState.draft.draftKey);
  const liked = loungeReducer(saved, { type: 'like', id: post.id });
  const removed = loungeReducer(liked, { type: 'delete', id: post.id });
  const restored = loungeReducer(removed, { type: 'restore' });
  assert.equal(restored.posts.length, mockState.posts.length);
  assert.equal(restored.posts[0].likes, post.likes + 1);
});

test('mate acceptance creates a notice that can be marked read', () => {
  const send = { type: 'send', name: '메이트', code: 'ABC123' };
  const pending = loungeReducer(initialState, send);
  assert.equal(loungeReducer(pending, send), pending);
  const accepted = loungeReducer(pending, {
    type: 'request', code: send.code, direction: 'sent', status: 'accepted',
  });
  assert.equal(accepted.friends[0].name, send.name);
  assert.equal(accepted.notices[0].read, false);
  const read = loungeReducer(accepted, { type: 'read', id: accepted.notices[0].id });
  assert.equal(read.notices[0].read, true);
});

test('manual photo location survives a delayed editor change and upload response', () => {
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

test('deleted photos and details cannot return through a delayed editor snapshot', () => {
  const draft = makeDraft();
  const blocks = [{ type: 'text', runs: [{ text: '본문' }] }, { type: 'photo', photo: 'photo' }];
  Object.assign(draft.days[0], { photos: ['photo'], blocks, photoDetails: { photo: { place: '이전 주소', time: '' } } });
  let state = loungeReducer({ ...initialState, draft }, { type: 'photo-remove', day: 0, photo: 'photo' });
  state = loungeReducer(state, { type: 'draft-editor', day: 0, blocks, draftKey: draft.draftKey });
  state = loungeReducer(state, { type: 'photo-location', day: 0, photo: 'photo', info: { place: '늦은 업로드', time: '' }, draftKey: draft.draftKey });
  assert.equal(state.draft.days[0].photos.length, 0);
  assert.equal(state.draft.days[0].blocks.length, 1);
  assert.equal(state.draft.days[0].photoDetails.photo, undefined);
  assert.equal(state.draft.days[0].body, '본문');
});

test('adding photos and delayed editor messages preserve a saved manual address', () => {
  const draft = makeDraft();
  draft.days[0].photos = ['photo'];
  let state = { ...initialState, draft };
  state = loungeReducer(state, { type: 'photo-details', day: 0, photo: 'photo', info: { place: '수동 주소', address: '수동 주소', latitude: 36, longitude: 127, time: '', locationSource: 'manual' } });
  state = loungeReducer(state, { type: 'photos-add', day: 0, photos: ['new'], details: { new: { place: '', time: '' } }, draftKey: draft.draftKey });
  state = loungeReducer(state, { type: 'draft-editor', day: 0, blocks: [{ type: 'text', runs: [{ text: '이전 본문' }] }, { type: 'photo', photo: 'photo' }], draftKey: draft.draftKey });
  assert.equal(state.draft.days[0].photos.length, 2);
  assert.equal(state.draft.days[0].photoDetails.photo.address, '수동 주소');
  assert.equal(state.draft.days[0].photoDetails.photo.latitude, 36);
});

test('a new draft rejects callbacks from the previous draft even for the same photo URI', () => {
  const oldDraft = makeDraft(), draft = makeDraft();
  assert.notEqual(oldDraft.draftKey, draft.draftKey);
  draft.days[0].photos = ['same'];
  const state = { ...initialState, draft };
  for (const action of [
    { type: 'draft-editor', blocks: [{ type: 'text', runs: [{ text: '이전 본문' }] }] },
    { type: 'photos-add', photos: ['old'], details: { old: { place: '', time: '' } } },
    { type: 'photo-location', photo: 'same', info: { place: '이전 주소', time: '' } },
  ]) assert.equal(loungeReducer(state, { ...action, day: 0, draftKey: oldDraft.draftKey }), state);
});

test('keyboard deletion removes only photos already delivered to that editor', () => {
  const draft = makeDraft();
  draft.days[0].photos = ['deleted-in-editor', 'new-not-yet-visible'];
  draft.days[0].photoDetails = { 'deleted-in-editor': { place: '주소', time: '' } };
  const state = loungeReducer({ ...initialState, draft }, {
    type: 'draft-editor', day: 0, draftKey: draft.draftKey,
    visiblePhotos: ['deleted-in-editor'], blocks: [{ type: 'text', runs: [{ text: '본문' }] }],
  });
  assert.equal(state.draft.days[0].photos.length, 1);
  assert.equal(state.draft.days[0].photos[0], 'new-not-yet-visible');
  assert.equal(state.draft.days[0].photoDetails['deleted-in-editor'], undefined);
});
