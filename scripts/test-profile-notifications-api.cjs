const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function adapter(file, apiRequest, platform = 'web') {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    FormData,
    Blob,
    fetch,
    require(name) {
      if (name === 'react-native') return { Platform: { OS: platform } };
      if (name === 'expo-file-system' && platform === 'web') {
        return { File: class {
          constructor() {
            throw new Error('Web uploads must use the selected Blob');
          }
        } };
      }
      if (name === '../auth/session') return { apiRequest };
      throw new Error(name);
    },
  });
  return module.exports;
}
const profileFile = 'src/features/lounge/profile-api.ts';
const noticeFile = 'src/features/lounge/notification-api.ts';

test('profile uses authenticated /users/me and sends nullable avatarUrl for reset', async () => {
  const calls = [];
  const profile = {
    id: 'owner',
    nickname: '여행자',
    bio: '소개',
    avatar_url: null,
  };
  const api = adapter(profileFile, async (...args) => {
    calls.push(args);
    return profile;
  });
  assert.equal(await api.getProfile(), profile);
  assert.equal(await api.updateProfile('여행자', '소개', null), profile);
  assert.equal(calls[0][0], '/users/me');
  assert.equal(calls[1][1], 'PATCH');
  assert.equal(
    JSON.stringify(calls[1][2]),
    JSON.stringify({ nickname: '여행자', bio: '소개', avatarUrl: null }),
  );
});

test('avatar is a single multipart image; returned snake_case URL is preserved', async () => {
  const api = adapter(profileFile, async (path, method, form) => {
    assert.equal(path, '/users/me/avatar');
    assert.equal(method, 'POST');
    assert.ok(form instanceof FormData);
    assert.deepEqual([...form.keys()], ['image']);
    assert.equal(await form.get('image').text(), 'avatar');
    return { id: 'owner', avatar_url: 'https://example.com/avatar.png' };
  });
  const saved = await api.uploadAvatar({
    uri: 'blob:avatar',
    file: new Blob(['avatar'], { type: 'image/png' }),
    fileName: 'avatar.png',
    fileSize: 6,
  });
  assert.equal(saved.avatar_url, 'https://example.com/avatar.png');
});

test('oversized avatars never reach the API and upload failures remain errors', async () => {
  let calls = 0;
  const api = adapter(profileFile, async () => {
    calls++;
    throw Error('Storage unavailable');
  });
  await assert.rejects(
    api.uploadAvatar({ uri: 'blob:large', fileSize: 6 * 1024 * 1024 }),
    /5MB/,
  );
  assert.equal(calls, 0);
  await assert.rejects(
    api.uploadAvatar({ uri: 'blob:image', file: new Blob(['image']) }),
    /Storage unavailable/,
  );
});

test('notification list maps persisted read state, post target and creation time', async () => {
  const api = adapter(noticeFile, async (path) => {
    assert.equal(path, '/notifications?page=2&limit=20');
    return {
      total: 21,
      items: [
        {
          id: 'like',
          type: 'POST_LIKE',
          post_id: 42,
          read_at: null,
          created_at: '2026-11-03T00:00:00Z',
        },
        {
          id: 'request',
          type: 'FRIEND_REQUEST',
          post_id: null,
          read_at: '2026-11-03',
          created_at: '2026-11-02',
        },
      ],
    };
  });
  const reply = await api.getNotifications(2);
  assert.equal(reply.total, 21);
  assert.equal(reply.notices[0].type, 'like');
  assert.equal(reply.notices[0].read, false);
  assert.equal(reply.notices[0].postId, '42');
  assert.equal(reply.notices[0].createdAt, '2026-11-03T00:00:00Z');
  assert.equal(reply.notices[1].read, true);
  assert.equal(reply.notices[1].postId, undefined);
});

test('notification read calls match strict body contract and navigation resolves on server', async () => {
  const calls = [];
  const api = adapter(noticeFile, async (...args) => {
    calls.push(args);
    return { type: 'POST', postId: 42 };
  });
  await api.markNotificationsRead();
  await api.markNotificationsRead('notice-id');
  assert.equal(calls[0][0], '/notifications');
  assert.equal(calls[1][0], '/notifications/notice-id');
  assert.equal(calls[1][1], 'PATCH');
  assert.equal(JSON.stringify(calls[1][2]), '{"isRead":true}');
  const target = await api.getNotificationTarget('notice-id');
  assert.equal(calls[2][0], '/notifications/notice-id/target');
  assert.equal(target.postId, 42);
});
