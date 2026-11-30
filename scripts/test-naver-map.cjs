const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function mapModule(){
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/features/maps/naver-map.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(code,{module,exports:module.exports,URL,process:{env:{EXPO_PUBLIC_NAVER_MAP_KEY_ID:'public-id'}}});
 return module.exports;
}
test('map links carry coordinates in fragment and never include secret keys',()=>{
 const {mapUrl}=mapModule();
 const url=new URL(mapUrl('https://trip.example/',[{latitude:35,longitude:128,place:'<script>" & 여행'}],true));
 assert.equal(url.pathname,'/naver-map.html');assert.equal(url.search,'');
 const config=JSON.parse(decodeURIComponent(url.hash.slice(1)));
 assert.equal(config.key,'public-id');assert.equal(config.points[0].place,'<script>" & 여행');assert.equal(config.picker,true);
 assert.equal(mapUrl('',[]),'');
});

test('native map accepts Android origin-only bridge messages and legacy full-page messages',()=>{
 const maps=mapModule();
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/features/lounge/DiaryMap.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(code,{
  module,exports:module.exports,process:{env:{EXPO_PUBLIC_WEB_URL:'https://trip.example'}},
  require:name=>{
   if(name==='react')return {useState:value=>[value,()=>{}]};
   if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props})};
   if(name==='react-native')return {};
   if(name==='react-native-webview')return {WebView:'WebView'};
   if(name==='../maps/naver-map')return maps;
   if(name==='./ui')return {};
   throw Error(name);
  },
 });
 const selected=[],resolved=[];
 const view=module.exports.default({points:[],picker:true,onSelect:point=>selected.push(point),onAddressResolved:point=>resolved.push(point)});
 const location={latitude:35,longitude:128,address:'수동 주소'};
 const send=(url,type='triplounge-location')=>view.props.onMessage({nativeEvent:{url,data:JSON.stringify({type,location})}});
 send('https://trip.example');
 assert.equal(selected.length,1,'Android WEB_MESSAGE_LISTENER reports sourceOrigin, not the document path');
 assert.equal(selected[0].address,'수동 주소');
 send(view.props.source.uri);
 assert.equal(selected.length,2);
 send('https://trip.example','triplounge-resolved-address');
 assert.equal(resolved.length,1);
 for(const url of ['https://evil.example','https://trip.example.evil.test','https://trip.example/other.html',undefined])send(url);
 assert.equal(selected.length,2);
});
test('location bridge rejects unrelated messages and invalid coordinates',()=>{
 const {selectedLocation}=mapModule();
 for(const location of [null,{}, {latitude:91,longitude:128},{latitude:35,longitude:'128'}])assert.equal(selectedLocation({type:'triplounge-location',location}),null);
 assert.equal(selectedLocation({type:'unrelated',location:{latitude:35,longitude:128}}),null);
 const point=selectedLocation({type:'triplounge-location',location:{latitude:35.1899141,longitude:128.0805441,address:'진주성'}});
 assert.equal(point.address,'진주성');assert.equal(point.latitude,35.1899141);
});
test('map HTML has valid JS and uses text nodes for addresses',()=>{
 const html=fs.readFileSync('public/naver-map.html','utf8');
 new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
 assert.ok(!html.includes('innerHTML'));assert.ok(html.includes('ncpKeyId='));
});
