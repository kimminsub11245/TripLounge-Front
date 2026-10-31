import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Platform, Text, View } from 'react-native';
import { Icon, S, Tap } from '../lounge/ui';

export function CopyPostLink({
  id,
  visibility,
}: {
  id: string;
  visibility: string;
}) {
  const [notice, setNotice] = useState('');
  const [manualLink, setManualLink] = useState('');
  async function copy() {
    if (id.startsWith('local-')) {
      setNotice('임시 일기는 서버에 저장되지 않아 공유할 수 없어요.');
      return;
    }
    if (visibility !== '전체공개') {
      setNotice('전체공개 일기만 링크로 공유할 수 있어요.');
      return;
    }
    const base =
      process.env.EXPO_PUBLIC_WEB_URL ||
      (Platform.OS === 'web' ? window.location.origin : '');
    if (!base) {
      setNotice('공유 웹 주소가 아직 준비되지 않았어요.');
      return;
    }
    const link = `${base.replace(/\/$/, '')}/share/${encodeURIComponent(id)}`;
    try {
      const copied = await Clipboard.setStringAsync(link);
      if (!copied) throw new Error('clipboard');
      setManualLink('');
      setNotice('링크를 복사했어요.');
    } catch {
      setManualLink(link);
      setNotice('아래 링크를 길게 눌러 복사해 주세요.');
    }
  }
  return (
    <View style={{ alignItems: 'center', maxWidth: 240 }}>
      <Tap label="게시글 링크 복사" onPress={copy}>
        <Icon name="share-outline" size={20} />
      </Tap>
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={S.small}>
          {notice}
        </Text>
      )}
      {!!manualLink && (
        <Text selectable style={S.small}>
          {manualLink}
        </Text>
      )}
    </View>
  );
}
