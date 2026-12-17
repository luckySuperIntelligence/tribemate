import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import React from 'react';
import { ColorValue, View } from 'react-native';
import { useStore } from '../../state/AppStore';
import { F } from '../../theme/fonts';
import { tint, useAppTheme } from '../../theme/ThemeContext';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export default function TabsLayout() {
  const { c, isDark } = useAppTheme();
  const { profile } = useStore();
  if (!profile) return <Redirect href="/onboarding" />;

  const icon =
    (on: IconName, off: IconName) =>
    ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <View style={{ alignItems: 'center', justifyContent: 'center', width: 52, height: 30, borderRadius: 15, backgroundColor: focused ? tint(c.primary, isDark ? 0.2 : 0.12) : 'transparent' }}>
        <Ionicons name={focused ? on : off} size={22} color={color as string} />
      </View>
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, height: 70 },
        tabBarItemStyle: { paddingVertical: 7, paddingHorizontal: 0 },
        tabBarLabelStyle: { fontSize: 10.5, fontFamily: F.w700, lineHeight: 14, letterSpacing: -0.2 },
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: icon('compass', 'compass-outline') }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Post',
          tabBarLabel: () => null,
          tabBarIcon: () => (
            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                marginTop: -6,
                backgroundColor: c.accent,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 4,
                borderColor: c.surface,
                shadowColor: c.accent,
                shadowOpacity: 0.35,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
              }}
            >
              <Ionicons name="add" size={28} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="community" options={{ title: 'Community', tabBarIcon: icon('people', 'people-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
