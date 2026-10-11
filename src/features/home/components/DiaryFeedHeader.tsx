import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { TripTheme } from '@/constants/triplounge';
import type { DiaryFeedQuery } from '@/features/diary/types';

export function DiaryFeedHeader({ title, search, onSearch, sort, onSort, onBrowse }: {
  title?: string; search: string; onSearch: (value: string) => void;
  onBrowse?: () => void;
  sort: DiaryFeedQuery['sort']; onSort: () => void;
}) {
  return <View>
    <View style={styles.search}>
      <Ionicons name="search-outline" size={24} color={TripTheme.primary} />
      <TextInput value={search} onChangeText={onSearch} placeholder="어디로 떠나고 싶나요?"
        placeholderTextColor="#9F9898" accessibilityLabel="여행일기 검색" returnKeyType="search"
        autoCorrect={false} style={styles.input} />
    </View>
    <Pressable onPress={onBrowse ?? onSort} accessibilityRole="button" accessibilityLabel={onBrowse ? '여행일기 목록 보기' : `${sort === 'popular' ? '인기순' : '최신순'}, 누르면 정렬 변경`}
      style={styles.heading}>
      <Text style={styles.title}>{title ?? (sort === 'popular' ? '인기 여행일기' : '최신 여행일기')}</Text>
      <Ionicons name={onBrowse ? "chevron-forward" : "chevron-down"} size={22} color={TripTheme.primary} />
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 18, minHeight: 52, paddingHorizontal: 15, gap: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: TripTheme.text, paddingVertical: 10 },
  searchIcon: { width: 33, height: 33 },
  heading: { minHeight: 44, flexDirection: 'row', alignItems: 'center', marginTop: 17, marginBottom: 14, alignSelf: 'flex-start', gap: 3 },
  title: { color: TripTheme.primary, fontSize: 20, lineHeight: 28, fontWeight: '600' },
  arrow: { color: TripTheme.primary, fontSize: 22 },
});
