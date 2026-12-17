import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { Blob, Button, Card, Chip, ChipRow, Field, Notice, Row, Screen, Txt, useToast, webNoOutline } from '../components/ui';
import { COUNTRIES, country, countryAt } from '../data/locations';
import { residentStatus } from '../lib/trust';
import { OTP_TEST_MODE, TEST_CODE, confirmCode, sendCode } from '../services/auth';
import { getCurrentCoords } from '../services/location';
import { useStore } from '../state/AppStore';
import { useAppTheme } from '../theme/ThemeContext';
import { F } from '../theme/fonts';

export default function Verify() {
  const params = useLocalSearchParams<{ first?: string }>();
  const { c } = useAppTheme();
  const toast = useToast();
  const { profile, setChecks } = useStore();
  const residence = profile?.currentCountryId ?? profile?.homeCountryId ?? 'SA';
  const [dial, setDial] = useState(country(residence)?.dial ?? '+966');
  const [num, setNum] = useState('');
  const [stage, setStage] = useState<'phone' | 'code' | 'done'>(profile?.checks?.phone ? 'done' : 'phone');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [locMsg, setLocMsg] = useState('');
  if (!profile) return null;
  const status = residentStatus(profile);
  const needsLocation = profile.accountType !== 'non-resident';
  const full = `${dial}${num.replace(/\D/g, '').replace(/^0+/, '')}`;
  const finish = () => router.replace('/');

  const send = async () => {
    setBusy(true);
    setErr('');
    const r = await sendCode(full);
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? 'Could not send the code.');
    setStage('code');
  };
  const confirm = async () => {
    setBusy(true);
    const r = await confirmCode(code.trim());
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? 'Wrong code.');
    setErr('');
    setChecks({ phone: { number: full, dial, verifiedAt: new Date().toISOString().slice(0, 10), testMode: OTP_TEST_MODE, local: dial === country(residence)?.dial } });
    setStage('done');
    toast('Phone verified');
  };
  const checkLocation = async () => {
    setBusy(true);
    setLocMsg('');
    const r = await getCurrentCoords();
    setBusy(false);
    if ('error' in r) {
      setLocMsg(r.error === 'denied' ? 'Permission not given. You can try again any time from Profile.' : Platform.OS === 'web' ? 'Location isn’t available in this browser preview — it works in the phone app.' : 'Couldn’t read your location. Try again outdoors or later.');
      return;
    }
    const found = countryAt(r);
    // Only the result is saved — never the coordinates.
    setChecks({ location: { countryId: found?.id ?? 'unknown', at: new Date().toISOString().slice(0, 10), inCountry: found?.id === residence } });
    setLocMsg(found?.id === residence ? `Confirmed: you’re in ${country(residence)?.name}.` : `Your phone appears to be ${found ? `in ${found.name}` : 'outside our supported countries'}, not ${country(residence)?.name}.`);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Verify your account', headerBackVisible: !params.first }} />
      <Screen edges={[]}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Blob icon={status.icon} color={status.level === 2 ? c.verified : status.level === 1 ? c.accent : c.textMuted} size={46} />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontSize: 15 }}>{status.label}</Txt>
            <Txt v="small">{status.detail}</Txt>
          </View>
        </Card>

        <Txt v="title">1 · Mobile number</Txt>
        {OTP_TEST_MODE ? (
          <Notice tone="warn" icon="construct-outline">
            Test mode: no SMS is sent. Use code {TEST_CODE}. Real SMS codes start when Firebase is connected (first 10 SMS a day are free; then billed per SMS).
          </Notice>
        ) : null}
        {stage === 'phone' ? (
          <>
            <Txt v="label">Country code</Txt>
            <ChipRow>
              {COUNTRIES.map((x) => (
                <Chip key={x.id} label={`${x.flag} ${x.dial}`} selected={dial === x.dial && (x.dial !== '+1' || x.id === residence || x.id === 'US')} onPress={() => setDial(x.dial)} />
              ))}
            </ChipRow>
            <Field label="Mobile number" value={num} onChangeText={setNum} keyboardType="phone-pad" placeholder="5X XXX XXXX" hint={`We’ll text a 6-digit code to ${dial} ${num || '…'}`} error={err} />
            <Button title="Send code" icon="chatbubble-ellipses" loading={busy} disabled={num.replace(/\D/g, '').length < 6} onPress={send} />
          </>
        ) : stage === 'code' ? (
          <>
            <Txt v="muted">Enter the 6-digit code sent to {full}.</Txt>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              placeholder="••••••"
              placeholderTextColor={c.textMuted}
              autoFocus
              style={[{ backgroundColor: c.surface, color: c.text, borderWidth: 1, borderColor: err ? c.danger : c.border, borderRadius: 14, padding: 14, fontSize: 26, letterSpacing: 10, textAlign: 'center', fontFamily: F.w800 }, webNoOutline]}
            />
            {err ? <Txt v="small" style={{ color: c.danger }}>{err}</Txt> : null}
            <Button title="Verify" icon="checkmark-circle" loading={busy} disabled={code.length !== 6} onPress={confirm} />
            <Button title="Change number" variant="ghost" onPress={() => setStage('phone')} />
          </>
        ) : (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="checkmark-circle" size={22} color={c.verified} />
            <Txt style={{ flex: 1 }}>
              {profile.checks?.phone?.number} verified{profile.checks?.phone?.testMode ? ' (test mode)' : ''}
              {profile.checks?.phone && !profile.checks.phone.local && needsLocation ? ` — not a ${country(residence)?.name} number` : ''}
            </Txt>
            <Button small variant="ghost" title="Change" onPress={() => setStage('phone')} />
          </Card>
        )}

        {needsLocation ? (
          <>
            <Txt v="title">2 · One-time location check</Txt>
            <Txt v="muted">
              Confirms your phone is in {country(residence)?.name} right now. Only the answer (yes/no and the date) is saved — never your coordinates.
            </Txt>
            <Button title="Check my location" icon="navigate" variant="secondary" loading={busy && stage === 'done'} onPress={checkLocation} />
            {locMsg ? (
              <Row gap={8}>
                <Ionicons name={profile.checks?.location?.inCountry ? 'checkmark-circle' : 'information-circle'} size={18} color={profile.checks?.location?.inCountry ? c.verified : c.warning} />
                <Txt style={{ flex: 1 }}>{locMsg}</Txt>
              </Row>
            ) : null}
          </>
        ) : null}

        <Notice icon="information-circle-outline">
          These checks make fake accounts much harder, but no app can be certain from a phone alone. Profiles say exactly what was checked.
        </Notice>
        <Button title={params.first ? (stage === 'done' ? 'Start exploring' : 'Skip for now') : 'Done'} variant={stage === 'done' ? 'primary' : 'secondary'} onPress={finish} />
      </Screen>
    </>
  );
}
