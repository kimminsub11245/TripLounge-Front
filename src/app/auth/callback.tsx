import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { completeSignIn } from '@/features/auth/session';
import { Button, Page, S } from '@/features/lounge/ui';
export default function Callback() {
  const { code, error_description } = useLocalSearchParams<{
    code?: string;
    error_description?: string;
  }>();
  const [message, setMessage] = useState('로그인 확인 중…');
  useEffect(() => {
    if (error_description) return;
    completeSignIn(code || '').then(
      () => router.replace('/home'),
      (e) => setMessage(e.message),
    );
  }, [code, error_description]);
  return (
    <Page title="로그인">
      <Text style={S.sub}>{error_description || message}</Text>
      <Button
        label="로그인 화면으로"
        onPress={() => router.replace('/login')}
      />
    </Page>
  );
}
