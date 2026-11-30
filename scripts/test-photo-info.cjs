const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

// Exercise the actual screen callbacks without pretending to emulate a native map.
function screen(initial) {
  const slots = [];
  let cursor = 0, saved, backs = 0;
  const hooks = {
    useState(value) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof value === 'function' ? value() : value;
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; }];
    },
    useRef(value) {
      const i = cursor++;
      return slots[i] ||= { current: value };
    },
    useEffect() {},
  };
  const runtime = {
    jsx: (type, props) => ({ type, props }),
    jsxs: (type, props) => ({ type, props }),
  };
  const module = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/features/lounge/PhotoInfo.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    module, exports: module.exports, Date,
    require(name) {
      if (name === 'react') return hooks;
      if (name === 'react/jsx-runtime') return runtime;
      if (name === 'expo-router') return { router: { back() { backs++; } } };
      if (name === './DiaryMap') return 'DiaryMap';
      if (name === 'expo-image') return { Image: 'Image' };
      if (name === 'react-native') return { Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View' };
      if (name === './ui') return { Button: 'Button', Page: 'Page', C: {}, S: {} };
      throw Error(name);
    },
  });
  function render() {
    cursor = 0;
    return module.exports.PhotoInfo({ date: '2026-11-30', image: {}, initial, onSave(info) { saved = info; } });
  }
  function find(node, type) {
    if (!node) return undefined;
    if (Array.isArray(node)) return node.map(n => find(n, type)).find(Boolean);
    return node.type === type ? node : find(node.props?.children, type);
  }
  return {
    select(point) { find(render(), 'DiaryMap').props.onSelect(point); },
    resolve(point) { find(render(), 'DiaryMap').props.onAddressResolved(point); },
    save() { render().props.bottom.props.onPress(); return saved; },
    points() { return find(render(), 'DiaryMap').props.points; },
    backs: () => backs,
  };
}

for (const initial of [
  { place: '', time: '', locationStatus: '사진 위치 정보를 읽지 못했어요.' },
  { place: '원래 주소', address: '원래 주소', latitude: 35, longitude: 128, time: '14:01', locationSource: 'exif' },
]) test(`manual selection survives save and reopening (${initial.locationSource || 'no GPS'})`, () => {
  const first = screen(initial);
  first.select({ address: '변경한 주소', latitude: 36, longitude: 127 });
  const saved = first.save();
  assert.equal(saved.address, '변경한 주소');
  assert.equal(saved.latitude, 36);
  assert.equal(saved.locationSource, 'manual');
  assert.equal(first.backs(), 1);
  const reopened = screen(saved);
  assert.equal(reopened.points()[0].address, '변경한 주소');
  reopened.select({ address: '두 번째 주소', latitude: 37, longitude: 126 });
  assert.equal(reopened.save().address, '두 번째 주소');
});

test('a manual pin on a photo without GPS accepts the address resolved after selection', () => {
  const first = screen({ place: '', time: '', locationStatus: '사진 위치 정보를 읽지 못했어요.' });
  first.select({ latitude: 35, longitude: 128, address: '', place: '' });
  first.resolve({ latitude: 35, longitude: 128, address: '늦게 확인된 주소' });
  const saved = first.save();
  assert.equal(saved.address, '늦게 확인된 주소');
  assert.equal(saved.place, '늦게 확인된 주소');
  assert.equal(saved.locationSource, 'manual');
});

test('an old resolved address never replaces a newer manual pin or explicit address', () => {
  const first = screen({ place: '', time: '' });
  first.select({ latitude: 36, longitude: 127, address: '' });
  first.resolve({ latitude: 35, longitude: 128, address: '이전 좌표 주소' });
  assert.notEqual(first.save().address, '이전 좌표 주소');
  first.select({ latitude: 36, longitude: 127, address: '검색으로 선택한 주소' });
  first.resolve({ latitude: 36, longitude: 127, address: '다른 자동 주소' });
  assert.equal(first.save().address, '검색으로 선택한 주소');
});
