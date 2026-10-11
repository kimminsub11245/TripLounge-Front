import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

export function HomeHeader() {
  return <View style={styles.header}>
    <Image source={require('@/assets/images/brand/logo-home side.png')} contentFit="contain" style={styles.logo} accessibilityLabel="Trip Lounge" />
    <View style={styles.actions}>
      <Pressable onPress={() => router.navigate('/settings')} accessibilityRole="button" accessibilityLabel="프로필 및 설정 열기" style={styles.button}>
        <Image source={require('@/assets/images/home/avatar.png')} contentFit="contain" style={styles.avatar} accessible={false} />
      </Pressable>
      <Pressable onPress={() => Alert.alert('알림', '알림 화면은 준비 중이에요.')} accessibilityRole="button" accessibilityLabel="알림 열기" style={styles.button}>
        <Image source={require('@/assets/images/home/bell.png')} contentFit="contain" style={styles.bell} accessible={false} />
      </Pressable>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, paddingBottom: 24, gap: 12 },
  logo: { width: 148, height: 52 }, actions: { flexDirection: 'row', alignItems: 'center' },
  button: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 35, height: 35, borderRadius: 18 }, bell: { width: 49, height: 49 },
});
