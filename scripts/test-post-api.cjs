const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function adapter(request){
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/features/lounge/post-api.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module,exports:module.exports,require:name=>name==='react-native'?{Platform:{OS:'web'}}:{apiRequest:request},FormData,Blob,Date,fetch});
 return module.exports;
}
const row={id:42,user_id:'owner',start_date:'2026-10-19',end_date:'2026-10-19',visibility:'PRIVATE',post_members:[],post_days:[{id:1,day_number:1,date:'2026-10-19',title:'제주',content:'일반 텍스트',post_photos:[{image_url:'https://example.com/photo.jpg',latitude:33.5,longitude:126.5,address:'제주시',order_index:0}]}]};
test('GET maps persisted dates, visibility and photo coordinates',async()=>{
 const api=adapter(async(path)=>{assert.equal(path,'/posts/42');return row});
 const post=await api.getPost('42','owner');assert.equal(post.owner,'me');assert.equal(post.visibility,'비공개');assert.equal(post.startDate,'2026-10-19');assert.equal(post.days[0].body,'일반 텍스트');assert.equal(post.days[0].photoDetails['https://example.com/photo.jpg'].latitude,33.5);
});
test('create uploads multipart before POST; editing uses PATCH; deletion uses DELETE',async()=>{
 const calls=[];const api=adapter(async(path,method,body)=>{calls.push({path,method,body});return path==='/posts/images'?{imageUrl:'https://example.com/upload.jpg'}:{id:42}});
 api.rememberUpload({uri:'blob:photo',file:new Blob(['photo'],{type:'image/jpeg'}),fileName:'photo.jpg'});
 const draft={id:'',city:'제주',startDate:'2026-10-19',endDate:'2026-10-19',visibility:'비공개',days:[{title:'제주',body:'바다',date:'2026-10-19',photos:['blob:photo'],photoDetails:{'blob:photo':{place:'제주',latitude:33.5,longitude:126.5,locationSource:'manual',time:''}},bold:false,color:false,highlight:false,size:15}]};
 const saved=await api.savePost(draft,'owner');assert.equal(calls[0].path,'/posts/images');assert.ok(calls[0].body instanceof FormData);assert.equal(calls[1].method,'POST');assert.equal(calls[1].body.days[0].photos[0].latitude,33.5);assert.equal(saved.id,'42');assert.equal(calls.length,2);
 await api.savePost(saved,'owner');assert.equal(calls[2].path,'/posts/42');assert.equal(calls[2].method,'PATCH');
 await api.deletePost('42');assert.equal(calls[3].method,'DELETE');
});
test('failed POST retry reuses uploaded image',async()=>{
 let uploads=0,writes=0;const api=adapter(async(path)=>{if(path==='/posts/images'){uploads++;return {imageUrl:'https://example.com/upload.jpg'}}if(++writes===1)throw Error('temporary');return {id:1}});
 api.rememberUpload({uri:'blob:retry',file:new Blob(['photo']),fileName:'photo.jpg'});
 const draft={id:'',city:'제주',startDate:'2026-10-19',endDate:'2026-10-19',visibility:'전체공개',days:[{title:'제주',body:'바다',photos:['blob:retry']}]};
 await assert.rejects(api.savePost(draft,'owner'));await api.savePost(draft,'owner');assert.equal(uploads,1);
});
