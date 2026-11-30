import { useEffect, useRef, useState } from 'react';
import { editorHtml, editorState } from './editor-html';
import type { DiaryEditorProps } from './diary-document';

export default function DiaryEditor(props: DiaryEditorProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  }, [props]);
  const [html] = useState(() => editorHtml(props.day));
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== window.location.origin ||
        event.data?.source !== 'diary-editor'
      )
        return;
      const message = event.data;
      if (message.type === 'change') latest.current.onChange(message.blocks, message.visiblePhotos);
      if (message.type === 'add-photo') latest.current.onAddPhoto();
      if (message.type === 'photo')
        latest.current.onPhoto(
          latest.current.day.photos.indexOf(message.photo),
        );
      if (message.type === 'ready')
        frame.current?.contentWindow?.postMessage(
          { type: 'sync-diary', state: editorState(latest.current.day) },
          '*',
        );
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'sync-diary', state: editorState(props.day) },
      '*',
    );
  }, [props.day]);
  return (
    <iframe
      ref={frame}
      title="여행일기 본문 편집기"
      srcDoc={html}
      sandbox="allow-scripts allow-same-origin"
      style={{
        width: '100%',
        height: '100%',
        flex: 1,
        minHeight: 0,
        border: 0,
      }}
    />
  );
}
