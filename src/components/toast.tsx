import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();
  const showToast = useCallback((message: string) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return;
    opacity.setValue(0);
    const useNativeDriver = Platform.OS !== 'web';
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver }),
      Animated.delay(1600),
      Animated.timing(opacity, { toValue: 0, duration: 650, useNativeDriver }),
    ]);
    animation.start(({ finished }) => {
      if (finished) setToast(null);
    });
    return () => animation.stop();
  }, [toast, opacity]);

  return (
    <ToastContext.Provider value={showToast}>
      <View style={styles.root}>
        {children}
        {toast && (
          <Animated.View
            pointerEvents="none"
            style={[styles.overlay, { bottom: insets.bottom + 24, opacity }]}
          >
            <View style={styles.bubble}>
              <Text accessibilityLiveRegion="polite" style={styles.message}>
                {toast.message}
              </Text>
            </View>
          </Animated.View>
        )}
      </View>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { position: 'absolute', left: 24, right: 24, alignItems: 'center', zIndex: 1000 },
  bubble: { maxWidth: 420, backgroundColor: 'rgba(34, 53, 70, 0.94)', borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12 },
  message: { color: 'white', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
