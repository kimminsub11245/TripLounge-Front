const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function adapter(file, apiRequest) {
  const module = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(
      fs.readFileSync(`src/features/lounge/${file}-api.ts`, 'utf8'),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
    {
      module,
      exports: module.exports,
      require(name) {
        if (name === '../auth/session') return { apiRequest };
        throw Error(name);
      },
    },
  );
  return module.exports;
}
test('friend pagination preserves UUIDs even when nicknames match', async () => {
  const calls = [];
  const api = adapter('friend', async (path) => {
    calls.push(path);
    return {
      items: [
        {
          id: calls.length === 1 ? 'first-id' : 'second-id',
          nickname: '같은이름',
          avatar_url: 'https://example.com/a.png',
        },
      ],
      total: 2,
    };
  });
  const friends = await api.getFriends();
  assert.equal(
    JSON.stringify(friends.map((f) => f.id)),
    JSON.stringify(['first-id', 'second-id']),
  );
  assert.equal(friends[1].avatarUrl, 'https://example.com/a.png');
  assert.deepEqual(calls, [
    '/friends?page=1&limit=50',
    '/friends?page=2&limit=50',
  ]);
});
test('friend requests use pending direction, normalized code, and server status transitions', async () => {
  const calls = [];
  const api = adapter('friend', async (...args) => {
    calls.push(args);
    return {};
  });
  await api.getFriendCode();
  await api.getFriendRequests('SENT', 2);
  await api.sendFriendRequest(' abc1234 ');
  await api.respondFriendRequest('request-id', 'ACCEPTED');
  await api.respondFriendRequest('request-id', 'REJECTED');
  await api.respondFriendRequest('request-id', 'CANCELLED');
  await api.removeFriend('friend-id');
  assert.equal(calls[0][0], '/friends/code');
  assert.equal(
    calls[1][0],
    '/friend-requests?direction=SENT&status=PENDING&page=2&limit=20',
  );
  assert.equal(calls[2][2].friendCode, 'ABC1234');
  assert.equal(calls[3][0], '/friend-requests/request-id');
  assert.equal(calls[3][1], 'PATCH');
  assert.deepEqual(
    calls.slice(3, 6).map((c) => c[2].status),
    ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  );
  assert.deepEqual(calls[6], ['/friends/friend-id', 'DELETE']);
});
test('comment and reply pagination preserves tombstones, authors and ownership', async () => {
  const calls = [];
  const page = {
    items: [
      {
        id: 9,
        deletedAt: '2026-11-06',
        author: null,
        isMine: false,
        replyCount: 2,
      },
    ],
    total: 21,
  };
  const api = adapter('comment', async (...args) => {
    calls.push(args);
    return page;
  });
  assert.equal(await api.getComments('12', 20), page);
  assert.equal(await api.getReplies(9, 20), page);
  assert.equal(calls[0][0], '/posts/12/comments?limit=20&offset=20');
  assert.equal(calls[1][0], '/comments/9/replies?limit=20&offset=20');
});
test('top-level comments omit parent ID; replies and edits use distinct payloads', async () => {
  const calls = [];
  const api = adapter('comment', async (...args) => {
    calls.push(args);
  });
  await api.createComment('12', ' 댓글 ');
  await api.createComment('12', ' 답글 ', 9);
  await api.updateComment(10, ' 수정 ');
  await api.deleteComment(10);
  assert.equal(
    JSON.stringify(calls),
    JSON.stringify([
      ['/posts/12/comments', 'POST', { content: '댓글' }],
      [
        '/posts/12/comments',
        'POST',
        { content: '답글', parentCommentId: 9 },
      ],
      ['/comments/10', 'PATCH', { content: '수정' }],
      ['/comments/10', 'DELETE'],
    ]),
  );
});
test('permission and database failures are not converted into local success', async () => {
  const request = async () => {
    throw Error('권한 없음');
  };
  await assert.rejects(
    adapter('comment', request).deleteComment(10),
    /권한 없음/,
  );
  await assert.rejects(
    adapter('friend', request).respondFriendRequest('id', 'ACCEPTED'),
    /권한 없음/,
  );
});
