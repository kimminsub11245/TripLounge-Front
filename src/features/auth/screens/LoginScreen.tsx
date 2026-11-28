import { TripTheme } from '@/constants/triplounge';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Image } from 'expo-image';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area';
import { useLounge } from '@/features/lounge/store';
import { getAuthConfig, resetSignIn, signIn, useSession } from '../session';

// Temporary scenic images. Replace these sources when the final welcome artwork arrives.
const scenery = {
  town: require('@/assets/images/home/busan-2.png'),
  bridge: require('@/assets/images/home/busan-3.png'),
};
const providers = [
  { id: 'apple', label: 'Apple로 계속하기', icon: 'apple', color: '#111' },
  {
    id: 'google',
    label: 'Google로 계속하기',
    icon: 'google',
    color: '#4285F4',
  },
  {
    id: 'kakao',
    label: '카카오로 시작하기',
    icon: 'comment',
    color: '#17130B',
  },
] as const;

export default function LoginScreen() {
  const session = useSession();
  const { sessionRestore, retrySessionRestore } = useLounge();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [appleEnabled, setAppleEnabled] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let active = true;
    getAuthConfig().then(
      (config) => {
        if (active) setAppleEnabled(config.appleEnabled);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, []);
  const login = async (provider: 'google' | 'apple' | 'kakao') => {
    if (busy) return;
    setBusy(true);
    setError('');
    resetSignIn();
    try {
      await signIn(provider);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : '로그인 서버에 연결하지 못했어요.',
      );
    } finally {
      setBusy(false);
    }
  };
  const restoring = Platform.OS !== 'web' && sessionRestore === 'loading';
  const restoreFailed = Platform.OS !== 'web' && sessionRestore === 'failed';
  if (Platform.OS !== 'web' && session) return <Redirect href="/home" />;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.intro}>
            <Image
              source={require('@/assets/images/brand/logo-home side.png')}
              contentFit="contain"
              style={styles.logo}
              accessibilityLabel="Trip Lounge"
            />
            <Text style={styles.title}>
              {'함께 떠난 순간을\n우리의 이야기로'}
            </Text>
            <Text style={styles.subtitle}>여행을 기록하고 메이트와 나눠요</Text>
          </View>
          <View
            style={styles.hero}
            accessibilityLabel="부산의 마을과 바다 여행 풍경"
            accessible
          >
            <Image
              source={scenery.town}
              contentFit="cover"
              style={styles.town}
              accessible={false}
            />
            <Image
              source={scenery.bridge}
              contentFit="cover"
              style={styles.bridge}
              accessible={false}
            />
            <View style={styles.curve} />
          </View>
          <View style={styles.actions}>
            {restoreFailed ? (
              <Pressable
                accessibilityRole="button"
                style={styles.social}
                onPress={retrySessionRestore}
              >
                <Text style={styles.buttonText}>다시 연결하기</Text>
              </Pressable>
            ) : null}
            {!restoring && !restoreFailed && providers
              .filter((provider) => provider.id !== 'apple' || appleEnabled)
              .map((provider) => (
                <Pressable
                  key={provider.id}
                  accessibilityRole="button"
                  accessibilityLabel={provider.label}
                  disabled={busy}
                  onPress={() => void login(provider.id)}
                  style={({ pressed }) => [
                    styles.social,
                    provider.id === 'kakao' && styles.kakao,
                    pressed && styles.pressed,
                  ]}
                >
                  <FontAwesome
                    name={provider.icon}
                    color={provider.color}
                    size={26}
                    accessible={false}
                  />
                  <Text style={styles.buttonText}>{provider.label}</Text>
                </Pressable>
              ))}
            {error ? (
              <Text
                accessibilityRole="alert"
                style={[styles.terms, { color: '#B33838' }]}
              >
                {error}
              </Text>
            ) : null}
            <Text style={styles.terms}>
              {restoring
                ? '저장된 로그인 확인 중…'
                : restoreFailed
                  ? '서버에 연결하지 못했어요.'
                  : busy
                    ? '로그인 진행 중…'
                    : '소셜 계정으로 로그인해 여행을 기록해 보세요.'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TripTheme.background },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    paddingTop: 26,
    paddingBottom: 12,
  },
  intro: { alignItems: 'center', paddingHorizontal: 20 },
  logo: { width: '76%', maxWidth: 280, height: 95, marginBottom: 18 },
  title: {
    color: '#092C41',
    fontSize: 27,
    lineHeight: 37,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#63838E',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
    textAlign: 'center',
  },
  hero: {
    height: 200,
    marginTop: 12,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: '#BBE4E8',
  },
  town: { width: '55%', height: '100%' },
  bridge: { width: '45%', height: '100%' },
  curve: {
    position: 'absolute',
    left: '-10%',
    bottom: -25,
    width: '120%',
    height: 40,
    backgroundColor: TripTheme.background,
    borderTopLeftRadius: 150,
    borderTopRightRadius: 150,
    transform: [{ rotate: '-4deg' }],
  },
  actions: { paddingHorizontal: 24, gap: 10, paddingTop: 12 },
  social: {
    minHeight: 52,
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    boxShadow: '0px 4px 8px rgba(35, 91, 96, 0.12)',
  },
  kakao: { backgroundColor: '#FEE500' },
  buttonText: {
    color: '#101820',
    fontSize: 17,
    fontWeight: '500',
    flexShrink: 1,
  },
  terms: {
    color: '#6B919D',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
  },
  pressed: { opacity: 0.7 },
});
