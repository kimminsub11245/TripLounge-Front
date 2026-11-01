import Ionicons from '@expo/vector-icons/Ionicons';
import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { type ComponentProps, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewInstance,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area';
import { TripTheme } from '@/constants/triplounge';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & {
  ref?: Ref<ViewInstance>;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  create?: boolean;
};
function TabButton({
  label,
  icon,
  isFocused,
  create = false,
  ...props
}: TabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
    >
      <View style={create ? styles.create : styles.icon}>
        <Ionicons
          name={icon}
          size={create ? 27 : 24}
          color={create ? 'white' : isFocused ? TripTheme.primary : '#96A3A7'}
        />
      </View>
      <Text
        style={[
          styles.label,
          {
            color: isFocused ? TripTheme.primary : '#96A3A7',
            fontWeight: isFocused ? '600' : '400',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export default function TripTabs() {
  return (
    <Tabs style={styles.container}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <SafeAreaView
          edges={{
            top: 'off',
            bottom: 'maximum',
            left: 'additive',
            right: 'additive',
          }}
          style={styles.bar}
        >
          <TabTrigger name="home" href="/home" asChild>
            <TabButton label="홈" icon="home-outline" />
          </TabTrigger>
          <TabTrigger name="diaries" href="/diaries" asChild>
            <TabButton label="일기 목록" icon="book-outline" />
          </TabTrigger>
          <TabTrigger name="record" href="/record" asChild>
            <TabButton label="기록" icon="add" create />
          </TabTrigger>
          <TabTrigger name="mates" href="/mates" asChild>
            <TabButton label="메이트" icon="people-outline" />
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton label="설정" icon="settings-outline" />
          </TabTrigger>
        </SafeAreaView>
      </TabList>
    </Tabs>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TripTheme.background },
  bar: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: TripTheme.border,
    paddingTop: 7,
    paddingBottom: 10,
  },
  button: {
    flex: 1,
    minWidth: 44,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  icon: { height: 33, alignItems: 'center', justifyContent: 'center' },
  create: {
    height: 33,
    width: 39,
    borderRadius: 12,
    backgroundColor: '#7BC6D7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 10, lineHeight: 16 },
});
