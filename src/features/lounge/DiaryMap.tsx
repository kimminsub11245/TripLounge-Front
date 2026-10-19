import { useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Button, S } from './ui';
export default function DiaryMap({uri}:{uri:string}) {
 const [failed,setFailed]=useState(false);const [attempt,setAttempt]=useState(0);
 if(failed)return <View style={S.content}><Text style={S.sub}>지도 서버에 연결할 수 없어요.</Text><Button label="다시 시도" onPress={()=>{setFailed(false);setAttempt(attempt+1)}}/></View>;
 return <WebView key={attempt} source={{uri}} style={{flex:1}} onError={()=>setFailed(true)} onHttpError={()=>setFailed(true)} startInLoadingState onShouldStartLoadWithRequest={r=>r.url.startsWith(uri.split('/map?')[0]+'/map?')||r.url==='about:blank'} />;
}
