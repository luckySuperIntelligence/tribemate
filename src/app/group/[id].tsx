import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, EmptyState, Field, Notice, Row, SampleTag, Screen, Txt, useToast } from '../../components/ui';
import { placeLabel } from '../../data/locations';
import { timeAgo } from '../../lib/search';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useAppTheme();
  const toast = useToast();
  const { groups, joinedGroups, toggleGroup, posts, addPost } = useStore();
  const g = groups.find((x) => x.id === id);
  const [text, setText] = useState('');
  if (!g)
    return (
      <Screen edges={[]}>
        <EmptyState icon="alert-circle-outline" title="Group not found" action="Back" onAction={() => router.back()} />
      </Screen>
    );
  const joined = joinedGroups.includes(g.id);
  const gp = posts.filter((p) => p.groupId === g.id);
  const canRead = g.privacy === 'public' || joined;

  return (
    <>
      <Stack.Screen options={{ title: g.name }} />
      <Screen edges={[]}>
        <Card style={{ gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={g.privacy === 'private' ? 'lock-closed' : 'people'} size={26} color={c.link} />
            </View>
            {g.isSample ? <SampleTag /> : null}
          </Row>
          <Txt v="title">{g.name}</Txt>
          <Txt v="small">{g.privacy === 'private' ? 'Private' : 'Public'} group · {g.members.toLocaleString()} members · {placeLabel(g.countryId, g.cityId)}</Txt>
          <Txt>{g.description}</Txt>
          <Button
            title={joined ? 'Leave group' : g.privacy === 'private' ? 'Request to join' : 'Join group'}
            variant={joined ? 'secondary' : 'primary'}
            icon={joined ? 'exit-outline' : 'person-add-outline'}
            onPress={() => {
              if (g.privacy === 'private' && !joined) return toast('Join requests for private groups need the backend — coming soon.');
              toggleGroup(g.id);
              toast(joined ? 'You left the group' : 'Welcome to the group!');
            }}
          />
        </Card>

        {joined ? (
          <Card style={{ gap: 10 }}>
            <Field label="Share with the group" value={text} onChangeText={setText} multiline placeholder="Ask a question or share something useful…" />
            <Button
              title="Post"
              icon="send"
              disabled={text.trim().length < 3}
              onPress={() => {
                addPost(g.id, text.trim());
                setText('');
                toast('Posted to the group');
              }}
            />
          </Card>
        ) : null}

        <Txt v="h2">Discussion</Txt>
        {!canRead ? (
          <Notice icon="lock-closed-outline">Posts in private groups are visible to members only.</Notice>
        ) : gp.length ? (
          gp.map((p) => (
            <Card key={p.id} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt v="label">{p.mine ? `${p.author} (you)` : p.author}</Txt>
                <Txt v="small">{timeAgo(p.date)}</Txt>
              </Row>
              <Txt>{p.text}</Txt>
            </Card>
          ))
        ) : (
          <Txt v="muted">No posts yet.{joined ? ' Start the conversation!' : ' Join to start the conversation.'}</Txt>
        )}
        <Txt v="small">Comments, reactions, polls and moderation tools arrive in Phase 2.</Txt>
      </Screen>
    </>
  );
}
