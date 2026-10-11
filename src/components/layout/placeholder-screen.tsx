import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TripTheme } from '@/constants/triplounge';

export function PlaceholderScreen({ title, description, children }: {
  title: string; description: string; children?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}><Text style={styles.brand}>Trip Lounge</Text></View>
      <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        {children}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TripTheme.background },
  header: { paddingHorizontal: 22, paddingVertical: 24 },
  brand: { fontSize: 24, fontWeight: '700', color: TripTheme.primary },
  body: { flex: 1, padding: 22, gap: 14 },
  title: { fontSize: 24, fontWeight: '600', color: TripTheme.primary },
  description: { fontSize: 16, lineHeight: 25, color: TripTheme.muted },
});
