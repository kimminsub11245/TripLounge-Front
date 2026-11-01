import type { Ref } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import type {
  Edge,
  EdgeRecord,
  NativeSafeAreaViewProps,
} from 'react-native-safe-area-context';

type SafeAreaProps = Omit<NativeSafeAreaViewProps, 'ref'> & {
  ref?: Ref<ViewInstance>;
};

export function SafeAreaView({
  edges,
  mode = 'padding',
  style,
  ...props
}: SafeAreaProps) {
  const spacing = StyleSheet.flatten(style) || {};
  const safeSpacing: Record<string, string> = {};
  for (const edge of ['top', 'right', 'bottom', 'left'] as const) {
    const behavior =
      edges == null
        ? 'additive'
        : Array.isArray(edges)
          ? (edges as readonly Edge[]).includes(edge)
            ? 'additive'
            : 'off'
          : (edges as EdgeRecord)[edge];
    if (!behavior || behavior === 'off') continue;
    const side =
      `${mode}${edge[0].toUpperCase()}${edge.slice(1)}` as keyof typeof spacing;
    const axis =
      `${mode}${edge === 'top' || edge === 'bottom' ? 'Vertical' : 'Horizontal'}` as keyof typeof spacing;
    const amount = spacing[side] ?? spacing[axis] ?? spacing[mode] ?? 0;
    const base = typeof amount === 'number' ? `${amount}px` : String(amount);
    const inset = `env(safe-area-inset-${edge}, 0px)`;
    safeSpacing[side] =
      behavior === 'maximum'
        ? `max(${base}, ${inset})`
        : `calc(${base} + ${inset})`;
  }
  return <View {...props} style={[style, safeSpacing]} />;
}
