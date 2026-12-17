import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { F } from '../theme/fonts';
import { BRANDS, BrandId, useAppTheme } from '../theme/ThemeContext';

/** Choose the app's brand colour: Oasis, Ocean or Royal. */
export function BrandPicker({ onDark }: { onDark?: boolean }) {
  const { brand, setBrand, isDark, c } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {BRANDS.map((b) => {
        const sel = b.id === brand;
        const p = isDark ? b.dark.primary : b.light.primary;
        const a = isDark ? b.dark.accent : b.light.accent;
        return (
          <Pressable
            key={b.id}
            onPress={() => setBrand(b.id as BrandId)}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${b.name} colour theme`}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 6,
              paddingVertical: 10,
              borderRadius: 14,
              borderWidth: 2,
              borderColor: sel ? (onDark ? '#fff' : c.primary) : onDark ? 'rgba(255,255,255,0.2)' : c.border,
              backgroundColor: onDark ? 'rgba(255,255,255,0.1)' : c.surface,
            }}
          >
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: p }} />
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: a, marginLeft: -7, borderWidth: 2, borderColor: onDark ? 'transparent' : c.surface }} />
            </View>
            <Text style={{ fontFamily: F.w700, fontSize: 12, color: onDark ? '#fff' : c.text }}>{b.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
