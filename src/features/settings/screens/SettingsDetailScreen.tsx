import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLounge } from '@/features/lounge/store';

export type SettingsDestination = 'notification-settings' | 'account' | 'notice' | 'info' | 'guide';

const titles: Record<SettingsDestination, string> = {
  'notification-settings': '알림 설정',
  account: '계정 관리',
  notice: '공지사항',
  info: '서비스 정보',
  guide: '디자인 시스템',
};

const notificationLabels = [
  '좋아요와 댓글',
  '메이트의 새 여행일기',
  '메이트 추가 소식',
  '이벤트 및 혜택',
];

const colorTokens = [
  { name: 'Mint', label: '앱 배경', color: '#DDF2F1' },
  { name: 'Sky', label: '기록과 포인트', color: '#7BC6D7' },
  { name: 'Navy', label: '주요 행동', color: '#365C8C' },
  { name: 'Ink', label: '본문', color: '#223546' },
];

export function SettingsDetailScreen({
  page,
  onBack,
}: {
  page: SettingsDestination;
  onBack: () => void;
}) {
  const { state, dispatch } = useLounge();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onBack} hitSlop={10}>
          <Ionicons name="arrow-back" size={23} color="#223546" />
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>{titles[page]}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {page === 'notification-settings' ? (
          <>
            <Text style={styles.title}>필요한 소식만 받아요</Text>
            <Text style={styles.description}>여행 소식을 내 취향에 맞게 설정해요.</Text>
            <View style={styles.list}>
              {notificationLabels.map((label, index) => (
                <View key={label} style={[styles.toggleRow, index < notificationLabels.length - 1 && styles.divider]}>
                  <Text style={styles.rowLabel}>{label}</Text>
                  <Switch
                    accessibilityLabel={label}
                    value={state.notificationSettings[index]}
                    onValueChange={() => dispatch({ type: 'toggle-notification', index })}
                    trackColor={{ false: '#D6E0E1', true: '#7BC6D7' }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              ))}
            </View>
          </>
        ) : null}

        {page === 'account' ? (
          <>
            <View style={styles.accountProfile}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{state.name.slice(0, 1)}</Text></View>
              <View>
                <Text style={styles.accountName}>{state.name}</Text>
                <Text style={styles.description}>디자인 미리보기 계정</Text>
              </View>
            </View>
            <View style={styles.list}>
              <Pressable onPress={() => router.replace('/login')} style={styles.actionRow}>
                <Text style={styles.rowLabel}>로그인 화면 보기</Text>
                <Text style={styles.rowHint}>Apple · Google · 카카오</Text>
                <Ionicons name="chevron-forward" size={19} color="#9AA9AD" />
              </Pressable>
              <Pressable onPress={() => router.replace('/login')} style={styles.actionRow}>
                <Text style={styles.danger}>로그아웃</Text>
                <Ionicons name="chevron-forward" size={19} color="#9AA9AD" />
              </Pressable>
            </View>
            <Text style={styles.description}>이 프로토타입은 실제 계정과 연결되지 않아요.</Text>
          </>
        ) : null}

        {page === 'notice' ? (
          <>
            <Text style={styles.eyebrow}>업데이트</Text>
            <Text style={styles.title}>새로워진 라운지에{ '\n' }오신 것을 환영해요.</Text>
            <Text style={styles.article}>
              여행의 사진이 더 잘 보이도록 화면을 정돈했어요.{ '\n\n' }
              일기 목록에서 카드형과 단축형을 바꾸고, 메이트와 함께한 순간을 기록해 보세요.
            </Text>
          </>
        ) : null}

        {page === 'info' ? (
          <>
            <Text style={styles.title}>Trip Lounge</Text>
            <Text style={styles.article}>
              여행의 순간을 기록하고 메이트와 나누는 공간입니다.{ '\n\n' }
              이 앱은 화면 구성과 이동 과정을 살펴보기 위한 디자인 프로토타입입니다. 로그인과 알림 발송은 예시 동작이며, 입력 내용은 현재 앱 실행 중에만 유지됩니다.
            </Text>
          </>
        ) : null}

        {page === 'guide' ? (
          <>
            <Text style={styles.eyebrow}>TRIP LOUNGE / DESIGN SYSTEM</Text>
            <Text style={styles.title}>여행이 주인공인 화면</Text>
            <Text style={styles.description}>기록과 여행 이야기에 집중할 수 있도록 구성했습니다.</Text>
            <Text style={styles.sectionTitle}>컬러</Text>
            <View style={styles.list}>
              {colorTokens.map((token, index) => (
                <View key={token.name} style={[styles.tokenRow, index < colorTokens.length - 1 && styles.divider]}>
                  <View style={[styles.swatch, { backgroundColor: token.color }]} />
                  <View style={styles.tokenCopy}>
                    <Text style={styles.rowLabel}>{token.name} · {token.label}</Text>
                    <Text style={styles.description}>{token.color}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={styles.sectionTitle}>타이포와 형태</Text>
            <Text style={styles.article}>Noto Sans KR · 간격 8, 12, 16, 24 · 카드 모서리 18</Text>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#DDF2F1', flex: 1 },
  header: {
    alignItems: 'center', flexDirection: 'row', height: 56, justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerTitle: { color: '#223546', fontSize: 16, fontWeight: '700' },
  headerSpacer: { width: 23 },
  content: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 34 },
  title: { color: '#223546', fontSize: 23, fontWeight: '700', lineHeight: 34, marginTop: 12 },
  description: { color: '#74858B', fontSize: 13, lineHeight: 20, marginTop: 6 },
  list: { backgroundColor: '#FFFFFF', borderRadius: 15, marginTop: 22, overflow: 'hidden' },
  toggleRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 62, paddingHorizontal: 16 },
  rowLabel: { color: '#223546', fontSize: 14, fontWeight: '500' },
  divider: { borderBottomColor: '#E9EFF0', borderBottomWidth: StyleSheet.hairlineWidth },
  accountProfile: { alignItems: 'center', flexDirection: 'row', gap: 14, marginBottom: 22 },
  avatar: { alignItems: 'center', backgroundColor: '#EAF4F4', borderRadius: 28, height: 56, justifyContent: 'center', width: 56 },
  avatarText: { color: '#365C8C', fontSize: 21, fontWeight: '700' },
  accountName: { color: '#223546', fontSize: 17, fontWeight: '700' },
  actionRow: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 58, paddingHorizontal: 16 },
  rowHint: { color: '#91A0A5', flex: 1, fontSize: 11 },
  danger: { color: '#B74A4A', flex: 1, fontSize: 14 },
  eyebrow: { color: '#365C8C', fontSize: 11, fontWeight: '700' },
  article: { color: '#526578', fontSize: 14, lineHeight: 27, marginTop: 20 },
  sectionTitle: { color: '#223546', fontSize: 15, fontWeight: '700', marginTop: 26, marginBottom: 10 },
  tokenRow: { alignItems: 'center', flexDirection: 'row', gap: 13, minHeight: 64, paddingHorizontal: 16 },
  swatch: { borderColor: '#DDE6E7', borderRadius: 7, borderWidth: StyleSheet.hairlineWidth, height: 34, width: 34 },
  tokenCopy: { gap: 3 },
});