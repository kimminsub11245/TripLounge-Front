import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { DiaryCard } from './DiaryCard';
import type { DiarySummary } from '../types';
import { TripTheme } from '@/constants/triplounge';

interface Props {
  items: DiarySummary[];
  header?: ReactElement;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onRetry?: () => void;
}

export function DiaryList({ items, header, loading, refreshing = false, error, onRefresh, onRetry }: Props) {
  return <FlatList
    style={styles.list} contentContainerStyle={styles.content}
    data={error || loading ? [] : items} keyExtractor={(item) => item.id}
    renderItem={({ item }) => <DiaryCard diary={item} />}
    ListHeaderComponent={header} ItemSeparatorComponent={Separator}
    ListEmptyComponent={<View style={styles.empty}>
      {loading ? <ActivityIndicator color={TripTheme.primary} accessibilityLabel="여행일기 불러오는 중" />
        : <><Text style={styles.message}>{error ?? '찾는 여행일기가 없어요.'}</Text>
          {error && onRetry && <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retry}>
            <Text style={styles.retryText}>다시 시도</Text></Pressable>}</>}
    </View>}
    refreshing={refreshing} onRefresh={onRefresh}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
    showsVerticalScrollIndicator={false} initialNumToRender={5} windowSize={7}
  />;
}
function Separator() { return <View style={styles.separator} />; }
const styles = StyleSheet.create({
  list: { flex: 1 }, content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 24 },
  separator: { height: 20 }, empty: { paddingVertical: 48, alignItems: 'center', gap: 16 },
  message: { color: TripTheme.muted, textAlign: 'center', lineHeight: 24 },
  retry: { padding: 14, borderRadius: 10, backgroundColor: TripTheme.primary },
  retryText: { color: 'white' },
});
