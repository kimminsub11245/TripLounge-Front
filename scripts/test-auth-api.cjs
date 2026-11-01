const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function auth(fetch, os = 'web', config = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(
    fs.readFileSync('src/features/auth/session.ts', 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const redirects = [];
  const storage = config.storage || new Map();
  const returnUrl = config.returnUrl || 'triploungefront://auth/callback';
  const browserCalls = [];
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    require: (name) => {
      if (name === 'react')
        return { useSyncExternalStore: (_, snapshot) => snapshot() };
      if (name === 'react-native') return { Platform: { OS: os } };
      if (name === 'expo-linking') return { createURL: () => returnUrl };
      if (name === 'expo-secure-store')
        return {
          getItemAsync: async (key) => storage.get(key) || null,
          setItemAsync: async (key, value) => storage.set(key, value),
          deleteItemAsync: async (key) => storage.delete(key),
        };
      if (name === 'expo-web-browser')
        return {
          openAuthSessionAsync: async (url, redirect) => {
            browserCalls.push({ url, redirect });
            return config.open
              ? config.open(url, redirect)
              : { type: 'success', url: `${redirect}?code=native-code` };
          },
        };
      throw Error('Unexpected import: ' + name);
    },
    process: {
      env: {
        EXPO_PUBLIC_BACKEND_URL: config.webUrl || 'https://api.example.test',
        EXPO_PUBLIC_NATIVE_BACKEND_URL: config.nativeUrl,
      },
    },
    fetch,
    FormData,
    AbortSignal,
    Date,
    URL,
    __DEV__: false,
    window: { location: { assign: (url) => redirects.push(url) } },
  });
  return { ...module.exports, redirects, storage, browserCalls };
}
const session = {
  accessToken: 'access',
  expiresAt: 9999999999,
  user: { id: 'owner' },
};
const reply = (data, status = 200) => ({
  status,
  ok: status < 400,
  json: async () =>
    status < 400
      ? { success: true, data }
      : { success: false, error: { message: 'expired' } },
});
test('web OAuth uses team endpoints and credential cookies', async () => {
  const calls = [];
  const client = auth(async (url, options) => {
    calls.push({ url, ...options });
    return reply(
      url.endsWith('/oauth/kakao')
        ? { url: 'https://provider.example.test' }
        : session,
    );
  });
  await client.signIn('kakao');
  assert.equal(client.redirects[0], 'https://provider.example.test');
  await client.completeSignIn('code');
  assert.equal(calls[1].url, 'https://api.example.test/auth/web/session');
  assert.equal(calls[1].credentials, 'include');
  assert.deepEqual(JSON.parse(calls[1].body), { code: 'code' });
  await client.apiRequest('/posts/42');
  assert.equal(calls[2].headers.Authorization, 'Bearer access');
  await client.signOut();
  assert.equal(calls[3].url, 'https://api.example.test/auth/web/logout');
  assert.equal(client.useSession(), null);
});
test('expired refresh stops the post request rather than sending an empty token', async () => {
  const paths = [];
  const client = auth(async (url) => {
    paths.push(url);
    return url.endsWith('/session')
      ? reply({ ...session, expiresAt: 1 })
      : reply(null, 401);
  });
  await client.completeSignIn('code');
  await assert.rejects(client.apiRequest('/posts/42'), /로그인/);
  assert.equal(paths.length, 2);
  assert.ok(paths[1].endsWith('/session/refresh'));
});
test('401 retries once with the renewed token', async () => {
  const tokens = [];
  const client = auth(async (url, options) => {
    if (url.endsWith('/session')) return reply(session);
    if (url.endsWith('/refresh'))
      return reply({ ...session, accessToken: 'renewed' });
    tokens.push(options.headers.Authorization);
    return tokens.length === 1 ? reply(null, 401) : reply({ id: 42 });
  });
  await client.completeSignIn('code');
  assert.equal((await client.apiRequest('/posts/42')).id, 42);
  assert.deepEqual(tokens, ['Bearer access', 'Bearer renewed']);
});
test('concurrent refreshes share one request', async () => {
  let count = 0;
  const client = auth(async () => {
    count++;
    return reply(session);
  });
  await Promise.all([client.restoreSession(), client.restoreSession()]);
  assert.equal(count, 1);
});

const nativeSession = { ...session, refreshToken: 'refresh-first' };
const oauthReply = () => ({
  ...reply({
    url: 'https://project.supabase.co/auth/v1/authorize?provider=kakao&redirect_to=http%3A%2F%2Flocalhost%3A8081%2Fauth%2Fcallback&code_challenge=challenge',
  }),
  headers: {
    get: () =>
      'trip_lounge_oauth=signed-verifier; Path=/auth; HttpOnly; SameSite=Lax',
  },
});
for (const os of ['ios', 'android']) {
  test(`${os} exchanges the app callback with the PKCE cookie and stores only the refresh token`, async () => {
    const calls = [];
    const client = auth(
      async (url, options) => {
        calls.push({ url, ...options });
        return url.includes('/oauth/')
          ? oauthReply()
          : reply(url.endsWith('/sessions') ? nativeSession : { id: 42 });
      },
      os,
      { nativeUrl: 'https://mobile-api.example.test' },
    );
    assert.equal(await client.signIn('kakao'), true);
    assert.equal(
      calls[0].url,
      'https://mobile-api.example.test/auth/oauth/kakao',
    );
    const browser = new URL(client.browserCalls[0].url);
    assert.equal(
      browser.searchParams.get('redirect_to'),
      'triploungefront://auth/callback',
    );
    assert.equal(browser.searchParams.get('code_challenge'), 'challenge');
    assert.equal(browser.searchParams.has('access_token'), false);
    assert.equal(calls[1].url, 'https://mobile-api.example.test/auth/sessions');
    assert.equal(calls[1].headers.Cookie, 'trip_lounge_oauth=signed-verifier');
    assert.deepEqual(JSON.parse(calls[1].body), { code: 'native-code' });
    assert.equal(client.storage.has('triplounge.oauth'), false);
    const saved = JSON.parse(client.storage.get('triplounge.refresh'));
    assert.equal(saved.refreshToken, 'refresh-first');
    assert.equal(saved.accessToken, undefined);
    assert.equal(client.useSession().refreshToken, undefined);
    await client.apiRequest('/posts/42');
    assert.equal(calls[2].headers.Authorization, 'Bearer access');
  });
}
test('native relaunch refreshes the saved session and persists the rotated refresh token', async () => {
  const storage = new Map([
    [
      'triplounge.refresh',
      JSON.stringify({
        backendUrl: 'https://api.example.test',
        refreshToken: 'refresh-first',
      }),
    ],
  ]);
  const calls = [];
  const client = auth(
    async (url, options) => {
      calls.push({ url, ...options });
      return reply({
        ...nativeSession,
        accessToken: 'renewed',
        refreshToken: 'refresh-second',
      });
    },
    'ios',
    { storage },
  );
  await Promise.all([client.restoreSession(), client.restoreSession()]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.example.test/auth/sessions/refresh');
  assert.deepEqual(JSON.parse(calls[0].body), {
    refreshToken: 'refresh-first',
  });
  assert.equal(client.useSession().accessToken, 'renewed');
  assert.equal(
    JSON.parse(storage.get('triplounge.refresh')).refreshToken,
    'refresh-second',
  );
});
test('native rejected refresh clears the stored login and never requests a post', async () => {
  const storage = new Map([
    [
      'triplounge.refresh',
      JSON.stringify({
        backendUrl: 'https://api.example.test',
        refreshToken: 'revoked',
      }),
    ],
  ]);
  const client = auth(async () => reply(null, 401), 'android', { storage });
  assert.equal(await client.restoreSession(), null);
  assert.equal(storage.size, 0);
  await assert.rejects(client.apiRequest('/posts/42'), /로그인/);
});
test('native temporary refresh failure preserves the login for retry', async () => {
  const storage = new Map([
    [
      'triplounge.refresh',
      JSON.stringify({
        backendUrl: 'https://api.example.test',
        refreshToken: 'valid',
      }),
    ],
  ]);
  const client = auth(async () => reply(null, 503), 'ios', { storage });
  await assert.rejects(client.restoreSession());
  assert.equal(storage.has('triplounge.refresh'), true);
});
test('native logout revokes the bearer session and removes secure storage', async () => {
  const calls = [];
  const client = auth(async (url, options) => {
    calls.push({ url, ...options });
    return url.includes('/oauth/')
      ? oauthReply()
      : reply(nativeSession, url.endsWith('/current') ? 204 : 200);
  }, 'ios');
  await client.signIn('kakao');
  await client.signOut();
  assert.equal(calls[2].url, 'https://api.example.test/auth/sessions/current');
  assert.equal(calls[2].method, 'DELETE');
  assert.equal(calls[2].headers.Authorization, 'Bearer access');
  assert.equal(client.useSession(), null);
  assert.equal(client.storage.size, 0);
});
test('canceling native authentication does not create a session', async () => {
  let calls = 0;
  const client = auth(
    async () => {
      calls++;
      return oauthReply();
    },
    'ios',
    { open: async () => ({ type: 'cancel' }) },
  );
  assert.equal(await client.signIn('google'), false);
  assert.equal(calls, 1);
  assert.equal(client.storage.size, 0);
  assert.equal(client.useSession(), null);
});
test('unrelated native callback URL is rejected before exchanging its code', async () => {
  let calls = 0;
  const client = auth(
    async () => {
      calls++;
      return oauthReply();
    },
    'ios',
    {
      open: async () => ({
        type: 'success',
        url: 'other://auth/callback?code=untrusted',
      }),
    },
  );
  await assert.rejects(client.signIn('kakao'), /복귀 주소/);
  assert.equal(calls, 1);
});
test('native callback requires the saved PKCE cookie', async () => {
  const client = auth(async () => {
    throw Error('must not fetch');
  }, 'ios');
  await assert.rejects(
    client.completeSignIn('unsolicited'),
    /로그인을 시작한 정보/,
  );
});
test('native loopback server fails with a setup message before fetching', async () => {
  const client = auth(
    async () => {
      throw Error('must not fetch');
    },
    'ios',
    { webUrl: 'http://localhost:3000' },
  );
  await assert.rejects(client.signIn('kakao'), /앱용 서버 주소/);
});
