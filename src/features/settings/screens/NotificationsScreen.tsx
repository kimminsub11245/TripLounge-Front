import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLounge, type Notice } from '@/features/lounge/store';

const notificationMessage: Record<Notice['type'], (name: string) => string> = {
  comment: (name) => `${name}님이 내 여행일기에 댓글을 남겼어요.`,
  request: (name) => `${name}님이 메이트 요청을 보냈어요.`,
  accepted: (name) => `${name}님이 메이트 요청을 수락했어요.`,
};

export default function NotificationsScreen() {
  const { state, dispatch } = useLounge();
  const unreadCount = state.notices.filter((notice) => !notice.read).length;

  const openNotice = (notice: Notice) => {
    dispatch({ type: 'read', id: notice.id });
    router.push(notice.type === 'comment' ? '/diaries' : '/mates');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          onPress={() => router.canGoBack() ? router.back() : router.replace('/settings')}
          hitSlop={10}>
          <Ionicons name="arrow-back" size={23} color="#223546" />
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>알림</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="모두 읽음"
          disabled={!unreadCount}
          onPress={() => dispatch({ type: 'read' })}>
          <Text style={[styles.readAll, !unreadCount && styles.disabled]}>모두 읽음</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sectionHeading}>
          <Text style={styles.title}>새로운 소식</Text>
          <Text style={styles.count}>{unreadCount}</Text>
        </View>
        {state.notices.length ? (
          <View style={styles.list}>
            {state.notices.map((notice, index) => (
              <Pressable
                key={notice.id}
                accessibilityRole="button"
                onPress={() => openNotice(notice)}
                style={({ pressed }) => [styles.noticeRow, pressed && styles.pressed]}>
                <View style={[styles.avatar, notice.type === 'request' && styles.requestAvatar]}>
                  <Text style={styles.avatarText}>{notice.name.slice(0, 1)}</Text>
                </View>
                <View style={[styles.noticeCopy, index < state.notices.length - 1 && styles.divider]}>
                  <Text style={styles.message}>
                    <Text style={styles.name}>{notice.name}</Text>{notificationMessage[notice.type](notice.name).slice(notice.name.length)}
                  </Text>
                  <Text style={styles.detail} numberOfLines={2}>{notice.text}</Text>
                  {notice.postId ? (
                    <Text style={styles.postTitle} numberOfLines={1}>
                      {state.posts.find((post) => post.id === notice.postId)?.title ?? '여행일기'} · 방금 전
                    </Text>
                  ) : <Text style={styles.postTitle}>방금 전 · 메이트 요청</Text>}
                </View>
                {!notice.read ? <View style={styles.unreadDot} /> : null}
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <Ionicons name="notifications-outline" size={32} color="#91A0A5" />
            <Text style={styles.emptyText}>아직 새로운 소식이 없어요.</Text>
          </View>
        )}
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
  readAll: { color: '#365C8C', fontSize: 12, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', gap: 8, marginBottom: 13 },
  title: { color: '#223546', fontSize: 19, fontWeight: '700' },
  count: { color: '#365C8C', fontSize: 12, fontWeight: '600' },
  list: { backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden' },
  noticeRow: { alignItems: 'center', flexDirection: 'row', gap: 11, minHeight: 90, paddingHorizontal: 14 },
  avatar: { alignItems: 'center', backgroundColor: '#D6ECEB', borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  requestAvatar: { backgroundColor: '#F5E6DE' },
  avatarText: { color: '#365C8C', fontSize: 15, fontWeight: '700' },
  noticeCopy: { alignSelf: 'stretch', flex: 1, justifyContent: 'center', gap: 4, paddingVertical: 12 },
  divider: { borderBottomColor: '#E9EFF0', borderBottomWidth: StyleSheet.hairlineWidth },
  message: { color: '#526578', fontSize: 12, lineHeight: 18 },
  name: { color: '#223546', fontWeight: '700' },
  detail: { color: '#74858B', fontSize: 12, lineHeight: 17 },
  postTitle: { color: '#91A0A5', fontSize: 10 },
  unreadDot: { backgroundColor: '#7BC6D7', borderRadius: 4, height: 7, width: 7 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 64 },
  emptyText: { color: '#74858B', fontSize: 13 },
  pressed: { opacity: 0.72 },
});