import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import {
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area';
import { useLounge } from './store';
export const C = {
  mint: '#DDF2F1',
  sky: '#7BC6D7',
  navy: '#365C8C',
  ink: '#223546',
  muted: '#74858B',
  line: '#E9EFF0',
  white: '#FFFFFF',
  red: '#B75560',
};
export function Icon({
  name,
  size = 22,
  color = C.navy,
}: {
  name: ComponentProps<typeof Ionicons>['name'];
  size?: number;
  color?: string;
}) {
  return <Ionicons name={name} size={size} color={color} />;
}
export function Button({
  label,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        S.button,
        {
          backgroundColor: secondary ? '#EDF5F7' : danger ? C.red : C.navy,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: secondary ? C.navy : 'white',
          fontWeight: '600',
          fontSize: 14,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Tap({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={S.tap}
    >
      {children}
    </Pressable>
  );
}
export function Header({
  title,
  right,
  back = true,
}: {
  title?: string;
  right?: ReactNode;
  back?: boolean;
}) {
  const { state, loadNotices } = useLounge();
  useFocusEffect(
    useCallback(() => {
      if (!title) void loadNotices().catch(() => {});
    }, [loadNotices, title]),
  );
  return (
    <View style={S.header}>
      {title ? (
        <>
          {back ? (
            <Tap
              label="뒤로"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/home')
              }
            >
              <Icon name="chevron-back" />
            </Tap>
          ) : null}
          <Text style={[S.section, { flex: 1, textAlign: 'center' }]}>
            {title}
          </Text>
          {right || <View style={{ width: 44 }} />}
        </>
      ) : (
        <>
          <Image
            source={require('@/assets/images/brand/logo-home side.png')}
            contentFit="contain"
            style={{ width: 154, height: 54 }}
            accessibilityLabel="Trip Lounge"
          />
          <View style={S.row}>
            <Tap label="내 프로필" onPress={() => router.push('/profile')}>
              <Avatar name={state.name} uri={state.avatarUrl} />
            </Tap>
            <Tap label="알림" onPress={() => router.push('/notifications')}>
              <Icon name="notifications-outline" />
              {state.notices.some((n) => !n.read) && <View style={S.dot} />}
            </Tap>
          </View>
        </>
      )}
    </View>
  );
}
export function Avatar({ name, uri }: { name: string; uri?: string | null }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View style={S.avatar} accessibilityLabel={`${name} 프로필 사진`}>
      {uri && uri !== failedUri ? (
        <Image
          key={uri}
          source={{ uri }}
          contentFit="cover"
          style={{ width: '100%', height: '100%', borderRadius: 17 }}
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <Icon name="person" size={19} />
      )}
    </View>
  );
}
export function Page({
  children,
  title,
  bottom,
  header,
  white = false,
}: {
  children: ReactNode;
  title?: string;
  bottom?: ReactNode;
  header?: ReactNode;
  white?: boolean;
}) {
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[S.screen, white && { backgroundColor: 'white' }]}
    >
      {header || <Header title={title} />}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.content}
      >
        {children}
      </ScrollView>
      {bottom && (
        <SafeAreaView edges={['bottom']} style={S.footer}>
          {bottom}
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
}
export function Sheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const { height } = useWindowDimensions();
  useEffect(() => () => progress.stopAnimation(), [progress]);
  return (
    <Modal
      transparent
      animationType="none"
      onRequestClose={onClose}
      onShow={() => {
        progress.setValue(0);
        Animated.timing(progress, {
          toValue: 1,
          duration: 280,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      }}
    >
      <View style={S.shade}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#22354666', opacity: progress }]}>
          <Pressable
            accessibilityLabel="닫기"
            accessibilityRole="button"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }}>
        <SafeAreaView edges={['bottom']} style={S.sheet}>
          <View style={S.handle} />
          <View
            style={[
              S.row,
              { justifyContent: 'space-between', marginBottom: 14 },
            ]}
          >
            <Text style={S.section}>{title}</Text>
            <Tap label="닫기" onPress={onClose}>
              <Icon name="close" />
            </Tap>
          </View>
          {children}
        </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}
export function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginVertical: 14 }}>
      <Text style={S.title}>{title}</Text>
      {sub && <Text style={S.sub}>{sub}</Text>}
    </View>
  );
}
export function Row({
  title,
  sub,
  onPress,
  children,
}: {
  title: string;
  sub?: string;
  onPress?: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={S.listRow}
    >
      <View style={{ flex: 1 }}>
        <Text style={S.body}>{title}</Text>
        {sub && <Text style={S.small}>{sub}</Text>}
      </View>
      {children ||
        (onPress && <Icon name="chevron-forward" size={16} color={C.muted} />)}
    </Pressable>
  );
}
export const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.mint },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    minHeight: 68,
    gap: 8,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: {
    fontSize: 25,
    lineHeight: 36,
    letterSpacing: -0.8,
    fontWeight: '700',
    color: C.ink,
  },
  section: { fontSize: 18, fontWeight: '600', color: C.ink },
  body: { fontSize: 14, lineHeight: 23, color: C.ink },
  sub: {
    fontSize: 13,
    lineHeight: 22,
    color: C.muted,
    marginTop: 8,
    marginBottom: 12,
  },
  small: { fontSize: 11, lineHeight: 19, color: C.muted },
  card: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },
  group: {
    backgroundColor: 'white',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 20,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 66,
    padding: 16,
    borderBottomColor: C.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  button: {
    borderRadius: 13,
    minHeight: 50,
    justifyContent: 'center',
    padding: 13,
  },
  tap: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    height: 34,
    width: 34,
    borderRadius: 17,
    backgroundColor: '#EDF6F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.sky,
    right: 8,
    top: 7,
  },
  input: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 13,
    color: C.ink,
    borderWidth: 1,
    borderColor: C.line,
    fontSize: 14,
    minHeight: 50,
  },
  footer: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: C.line,
    gap: 10,
  },
  shade: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    backgroundColor: 'white',
    gap: 10,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D7E1E4',
    alignSelf: 'center',
  },
  pill: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
  },
  tag: {
    fontSize: 11,
    color: C.navy,
    backgroundColor: '#EDF5F7',
    padding: 7,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  photo: { width: '100%', aspectRatio: 1.45, borderRadius: 12 },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 24 },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    backgroundColor: '#CCE5E6',
  },
  paper: { padding: 24, backgroundColor: 'white', flexGrow: 1 },
  noteTitle: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 32,
    color: C.ink,
    marginVertical: 16,
  },
  noteBody: {
    fontSize: 15,
    lineHeight: 29,
    color: '#425563',
    marginBottom: 22,
    textAlignVertical: 'top',
  },
  empty: {
    paddingVertical: 36,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 23,
    color: C.muted,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: C.navy,
    marginTop: 18,
    marginBottom: 10,
  },
});
