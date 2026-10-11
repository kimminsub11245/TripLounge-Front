import { useLounge } from '@/features/lounge/store';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const { state, dispatch } = useLounge();
  const [nickname, setNickname] = useState(state.name);
  const [bio, setBio] = useState(state.bio);

  const saveProfile = () => {
    const nextNickname = nickname.trim();
    if (!nextNickname) return;
    dispatch({ type: 'profile', name: nextNickname, bio: bio.trim() });
    router.back();
    Alert.alert('저장 완료', '프로필을 업데이트했어요.');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={23} color="#223546" />
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>프로필 편집</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{nickname.trim().slice(0, 1) || state.name.slice(0, 1)}</Text>
        </View>
        <Text style={styles.caption}>나를 소개하는 정보를 입력해 주세요.</Text>

        <View style={styles.form}>
          <Text style={styles.label}>닉네임</Text>
          <TextInput
            accessibilityLabel="닉네임"
            autoCapitalize="none"
            maxLength={12}
            onChangeText={setNickname}
            placeholder="닉네임을 입력해 주세요"
            placeholderTextColor="#91A0A5"
            returnKeyType="next"
            style={styles.input}
            value={nickname}
          />
          <Text style={styles.counter}>{nickname.length}/12</Text>

          <Text style={[styles.label, styles.bioLabel]}>한 줄 소개</Text>
          <TextInput
            accessibilityLabel="한 줄 소개"
            maxLength={40}
            onChangeText={setBio}
            placeholder="여행을 좋아하는 나를 소개해 주세요"
            placeholderTextColor="#91A0A5"
            returnKeyType="done"
            style={styles.input}
            value={bio}
          />
          <Text style={styles.counter}>{bio.length}/40</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={!nickname.trim()}
          onPress={saveProfile}
          style={({ pressed }) => [styles.saveButton, !nickname.trim() && styles.disabled, pressed && styles.pressed]}>
          <Text style={styles.saveText}>변경사항 저장</Text>
        </Pressable>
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
  content: { paddingHorizontal: 22, paddingBottom: 36 },
  avatar: {
    alignSelf: 'center', alignItems: 'center', backgroundColor: '#D6ECEB', borderRadius: 46,
    height: 92, justifyContent: 'center', marginTop: 26, width: 92,
  },
  avatarText: { color: '#365C8C', fontSize: 32, fontWeight: '700' },
  caption: { color: '#74858B', fontSize: 13, marginTop: 15, marginBottom: 35, textAlign: 'center' },
  form: { gap: 9 },
  label: { color: '#223546', fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: '#FFFFFF', borderColor: '#E9EFF0', borderRadius: 12, borderWidth: 1,
    color: '#223546', fontSize: 14, height: 52, paddingHorizontal: 15,
  },
  counter: { alignSelf: 'flex-end', color: '#91A0A5', fontSize: 11 },
  bioLabel: { marginTop: 17 },
  saveButton: {
    alignItems: 'center', backgroundColor: '#365C8C', borderRadius: 13,
    height: 52, justifyContent: 'center', marginTop: 27,
  },
  saveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.76 },
});