import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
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
  const [height, setHeight] = useState(0);
  const sync = useCallback(
    () =>
      frame.current?.injectJavaScript(
        `window.resizeDiaryEditor?.(${height});window.syncDiary(${JSON.stringify(editorState(day)).replace(/</g, '\\u003c')});true;`,
      ),
    [day, height],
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
      hideKeyboardAccessoryView
      scrollEnabled={false}
      bounces={false}
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
      onLayout={(event) => setHeight(Math.round(event.nativeEvent.layout.height))}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank'}
      onMessage={(event) => {
        const message = JSON.parse(event.nativeEvent.data);
        if (message.source !== 'diary-editor') return;
        if (message.type === 'ready') sync();
        if (message.type === 'change') onChange(message.blocks, message.visiblePhotos);
        if (message.type === 'add-photo') onAddPhoto();
        if (message.type === 'dismiss-keyboard') Keyboard.dismiss();
        if (message.type === 'photo')
          onPhoto(day.photos.indexOf(message.photo));
      }}
    />
  );
}
