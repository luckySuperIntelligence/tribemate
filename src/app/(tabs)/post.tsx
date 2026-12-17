import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Card, Row, Screen, Txt } from '../../components/ui';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';

type Opt = { title: string; body: string; icon: React.ComponentProps<typeof Ionicons>['name']; go?: () => void };

export default function Post() {
  const { c } = useAppTheme();
  const { profile } = useStore();
  const isBiz = profile?.accountType === 'business';

  const ready: Opt[] = [
    { title: 'Community request', body: 'Ask locals for something you can’t find.', icon: 'megaphone-outline', go: () => router.push('/ask') },
    { title: isBiz ? 'Restaurant or food business' : 'Food listing', body: 'Restaurant, home cook, grocery, bakery or cafe.', icon: 'restaurant-outline', go: () => router.push('/create/food') },
    { title: 'Accommodation', body: 'Room, bed space, apartment, short stay or roommate.', icon: 'bed-outline', go: () => router.push('/create/stay') },
    { title: 'Shop or mall', body: 'Clothing, electronics, supermarkets and malls.', icon: 'bag-handle-outline', go: () => router.push('/create/shopping') },
    { title: 'Health & fitness', body: 'Gym, yoga, clinic, pharmacy, physio.', icon: 'fitness-outline', go: () => router.push('/create/health') },
    { title: 'Local service', body: 'Electrician, cleaning, tutoring, moving and more.', icon: 'construct-outline', go: () => router.push('/create/service') },
    { title: 'Ride between cities', body: 'Offer seats or ask for a ride; share fuel costs.', icon: 'car-sport-outline', go: () => router.push('/rides') },
    { title: 'Marketplace item', body: 'Sell or give away furniture, electronics and more.', icon: 'pricetags-outline', go: () => router.push('/create/market') },
  ];
  const later: Opt[] = [
    { title: 'Community post', body: 'Post inside a group you’ve joined (open the group).', icon: 'chatbox-outline' },
    { title: 'Event', body: 'Festivals, sports games, tournaments with waiting lists.', icon: 'calendar-outline' },
    { title: 'Sharing or hosting offer', body: 'Meals, temporary hosting and skill sharing.', icon: 'hand-left-outline' },
  ];

  return (
    <Screen>
      <Txt v="title">What would you like to post?</Txt>
      {ready.map((o) => (
        <Card key={o.title} onPress={o.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={o.icon} size={22} color={c.link} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="h2">{o.title}</Txt>
            <Txt v="muted">{o.body}</Txt>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
        </Card>
      ))}
      <Txt v="h2" style={{ marginTop: 8 }}>Coming in Phase 2</Txt>
      {later.map((o) => (
        <Row key={o.title} gap={14} style={{ opacity: 0.6, paddingHorizontal: 4 }}>
          <Ionicons name={o.icon} size={22} color={c.textMuted} />
          <View style={{ flex: 1 }}>
            <Txt v="label">{o.title}</Txt>
            <Txt v="small">{o.body}</Txt>
          </View>
        </Row>
      ))}
    </Screen>
  );
}
