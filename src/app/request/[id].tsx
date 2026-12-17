import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ReportSheet, StatusPill } from '../../components/listing';
import { Button, Card, Divider, EmptyState, Field, Notice, Row, SampleTag, Screen, Txt, useToast } from '../../components/ui';
import { placeLabel } from '../../data/locations';
import { fmtDate, timeAgo } from '../../lib/search';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useAppTheme();
  const toast = useToast();
  const { requests, respond, markHelpful, setRequestStatus, effectiveStatus } = useStore();
  const q = requests.find((r) => r.id === id);
  const [reply, setReply] = useState('');
  const [err, setErr] = useState<string>();
  const [reportOpen, setReportOpen] = useState(false);

  if (!q)
    return (
      <Screen edges={[]}>
        <EmptyState icon="alert-circle-outline" title="Request not found" action="Back to community" onAction={() => router.replace('/community')} />
      </Screen>
    );

  const status = effectiveStatus(q);
  const closed = status === 'closed' || status === 'fulfilled';

  return (
    <Screen edges={[]}>
      <Card style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <StatusPill status={status} />
          {q.isSample ? <SampleTag /> : null}
        </Row>
        <Txt v="title">{q.title}</Txt>
        <Txt v="small">{q.category} · by {q.mine ? 'you' : q.author} · {timeAgo(q.createdAt)}</Txt>
        <Txt>{q.description}</Txt>
        <Divider />
        <Row gap={6}><Ionicons name="location-outline" size={15} color={c.textMuted} /><Txt v="muted">{placeLabel(q.countryId, q.cityId, q.area)}</Txt></Row>
        {q.dateNeeded ? <Row gap={6}><Ionicons name="calendar-outline" size={15} color={c.textMuted} /><Txt v="muted">Needed by {fmtDate(q.dateNeeded)}</Txt></Row> : null}
        {q.budget ? <Row gap={6}><Ionicons name="wallet-outline" size={15} color={c.textMuted} /><Txt v="muted">Budget: {q.budget}</Txt></Row> : null}
        <Row gap={6}><Ionicons name="language-outline" size={15} color={c.textMuted} /><Txt v="muted">{q.language}</Txt></Row>
        <Row gap={6}><Ionicons name={q.visibility === 'public' ? 'globe-outline' : 'people-outline'} size={15} color={c.textMuted} /><Txt v="muted">{q.visibility === 'public' ? 'Visible to everyone' : 'Visible to matched groups'}</Txt></Row>
      </Card>

      {q.mine && !closed ? (
        <Card style={{ gap: 10 }}>
          <Txt v="h2">Manage your request</Txt>
          <Row style={{ flexWrap: 'wrap' }}>
            {status !== 'in_progress' ? <Button small variant="secondary" icon="hourglass-outline" title="Mark in progress" onPress={() => setRequestStatus(q.id, 'in_progress')} /> : null}
            <Button small icon="checkmark-circle-outline" title="Mark fulfilled" onPress={() => { setRequestStatus(q.id, 'fulfilled'); toast('Marked as fulfilled — glad it worked out!'); }} />
            <Button small variant="danger" icon="close-circle-outline" title="Close" onPress={() => setRequestStatus(q.id, 'closed')} />
          </Row>
        </Card>
      ) : null}
      {q.mine && closed ? <Button variant="secondary" icon="refresh" title="Reopen request" onPress={() => setRequestStatus(q.id, q.responses.length ? 'responses' : 'open')} /> : null}

      <Txt v="h2">Responses ({q.responses.length})</Txt>
      {q.responses.length === 0 ? <Txt v="muted">No responses yet. Matched community members will see it here.</Txt> : null}
      {q.responses.map((r) => (
        <Card key={r.id} style={{ gap: 6, borderColor: r.helpful ? c.verified : c.border, borderWidth: r.helpful ? 1.5 : undefined }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="label">{r.mine ? `${r.author} (you)` : r.author}</Txt>
            <Txt v="small">{timeAgo(r.date)}</Txt>
          </Row>
          <Txt>{r.text}</Txt>
          <Row style={{ justifyContent: 'space-between' }}>
            {r.helpful ? <Txt v="small" style={{ color: c.verified, fontFamily: F.w700 }}>✓ Marked helpful</Txt> : <View />}
            {q.mine && !r.mine ? (
              <Pressable onPress={() => markHelpful(q.id, r.id)}>
                <Txt v="small" style={{ color: c.link, fontFamily: F.w700 }}>{r.helpful ? 'Unmark helpful' : 'Mark helpful'}</Txt>
              </Pressable>
            ) : null}
          </Row>
        </Card>
      ))}

      {!q.mine && !closed ? (
        <Card style={{ gap: 10 }}>
          <Field label="Respond" value={reply} onChangeText={setReply} multiline placeholder="Share an offer or a helpful tip. Don’t post private contact details publicly." error={err} />
          <Button
            title="Send response"
            icon="send"
            onPress={() => {
              if (reply.trim().length < 10) return setErr('Please write at least 10 characters.');
              respond(q.id, reply.trim());
              setReply('');
              setErr(undefined);
              toast('Response posted');
            }}
          />
          <Txt v="small">Private messaging with the requester arrives with the backend.</Txt>
        </Card>
      ) : null}
      {closed && !q.mine ? <Notice>This request is {status}. New responses are turned off.</Notice> : null}
      {!q.mine ? <Button variant="ghost" icon="flag-outline" title="Report request" onPress={() => setReportOpen(true)} /> : null}
      <ReportSheet visible={reportOpen} onClose={() => setReportOpen(false)} targetId={q.id} targetType="request" />
    </Screen>
  );
}
