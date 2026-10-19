const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function auth(fetch,os='web'){
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/features/auth/session.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const redirects=[];
 vm.runInNewContext(code,{module,exports:module.exports,require:name=>name==='react'?{useSyncExternalStore:(_,snapshot)=>snapshot()}:{Platform:{OS:os}},process:{env:{EXPO_PUBLIC_BACKEND_URL:'https://api.example.test'}},fetch,FormData,AbortSignal,Date,window:{location:{assign:url=>redirects.push(url)}}});
 return {...module.exports,redirects};
}
const session={accessToken:'access',expiresAt:9999999999,user:{id:'owner'}};
const reply=(data,status=200)=>({status,ok:status<400,json:async()=>status<400?{success:true,data}:{success:false,error:{message:'expired'}}});
test('web OAuth uses team endpoints and credential cookies',async()=>{
 const calls=[];const client=auth(async(url,options)=>{calls.push({url,...options});return reply(url.endsWith('/oauth/kakao')?{url:'https://provider.example.test'}:session)});
 await client.signIn('kakao');assert.equal(client.redirects[0],'https://provider.example.test');
 await client.completeSignIn('code');assert.equal(calls[1].url,'https://api.example.test/auth/web/session');assert.equal(calls[1].credentials,'include');assert.deepEqual(JSON.parse(calls[1].body),{code:'code'});
 await client.apiRequest('/posts/42');assert.equal(calls[2].headers.Authorization,'Bearer access');
 await client.signOut();assert.equal(calls[3].url,'https://api.example.test/auth/web/logout');assert.equal(client.useSession(),null);
});
test('expired refresh stops the post request rather than sending an empty token',async()=>{
 const paths=[];const client=auth(async(url)=>{paths.push(url);return url.endsWith('/session')?reply({...session,expiresAt:1}):reply(null,401)});
 await client.completeSignIn('code');await assert.rejects(client.apiRequest('/posts/42'),/로그인/);
 assert.equal(paths.length,2);assert.ok(paths[1].endsWith('/session/refresh'));
});
test('401 retries once with the renewed token',async()=>{
 const tokens=[];const client=auth(async(url,options)=>{
  if(url.endsWith('/session'))return reply(session);
  if(url.endsWith('/refresh'))return reply({...session,accessToken:'renewed'});
  tokens.push(options.headers.Authorization);return tokens.length===1?reply(null,401):reply({id:42});
 });
 await client.completeSignIn('code');assert.equal((await client.apiRequest('/posts/42')).id,42);assert.deepEqual(tokens,['Bearer access','Bearer renewed']);
});
test('concurrent refreshes share one request',async()=>{
 let count=0;const client=auth(async()=>{count++;return reply(session)});
 await Promise.all([client.restoreSession(),client.restoreSession()]);assert.equal(count,1);
});
test('native login never calls the missing mobile endpoints',async()=>{
 const client=auth(async()=>{throw Error('must not fetch')},'ios');
 await assert.rejects(client.signIn('google'),/웹/);assert.equal(await client.restoreSession(),null);
});
