import { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { editorHtml, editorState } from './editor-html';
import type { DiaryEditorProps } from './diary-document';

export default function DiaryEditor({
  day,
  onChange,
  onAddPhoto,
  onPhoto,
}: DiaryEditorProps) {
  const frame = useRef<WebView<unknown>>(null);
  const [html] = useState(() => editorHtml(day));
  const sync = useCallback(
    () =>
      frame.current?.injectJavaScript(
        `window.syncDiary(${JSON.stringify(editorState(day)).replace(/</g, '\\u003c')});true;`,
      ),
    [day],
  );
  useEffect(() => {
    sync();
  }, [sync]);
  return (
    <WebView<unknown>
      ref={frame}
      source={{ html }}
      originWhitelist={['*']}
      style={{ flex: 1, backgroundColor: 'white' }}
      keyboardDisplayRequiresUserAction={false}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank'}
      onMessage={(event) => {
        const message = JSON.parse(event.nativeEvent.data);
        if (message.source !== 'diary-editor') return;
        if (message.type === 'ready') sync();
        if (message.type === 'change') onChange(message.blocks);
        if (message.type === 'add-photo') onAddPhoto();
        if (message.type === 'photo')
          onPhoto(day.photos.indexOf(message.photo));
      }}
    />
  );
}
