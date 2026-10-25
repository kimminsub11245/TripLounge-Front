const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function mapModule(){
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/features/maps/naver-map.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(code,{module,exports:module.exports,process:{env:{EXPO_PUBLIC_NAVER_MAP_KEY_ID:'public-id'}}});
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
