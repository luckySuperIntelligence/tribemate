import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { RideCard } from '../components/listing';
import { Button, Card, Chip, ChipRow, EmptyState, Field, Gradient, Notice, Row, Screen, Segmented, Sheet, Toggle, Txt, useToast } from '../components/ui';
import { LANGUAGES, citiesOf, city, country } from '../data/locations';
import { useStore } from '../state/AppStore';
import { useAppTheme } from '../theme/ThemeContext';

export default function Rides() {
  const { c } = useAppTheme();
  const toast = useToast();
  const { rides, location, addRide, profile } = useStore();
  const countryId = location.countryId;
  const cities = citiesOf(countryId);
  const [kind, setKind] = useState<'offer' | 'request'>('offer');
  const [from, setFrom] = useState<string | null>(location.cityId);
  const [to, setTo] = useState<string | null>(null);
  const [women, setWomen] = useState(false);
  const [luggage, setLuggage] = useState(false);
  const [myLang, setMyLang] = useState(false);
  const [when, setWhen] = useState<'any' | 'week' | 'weekend'>('any');
  const [open, setOpen] = useState(false);

  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const in7 = iso(new Date(today.getTime() + 7 * 86400000));
  const list = useMemo(
    () =>
      rides
        .filter((r) => r.countryId === countryId && r.kind === kind && r.date >= iso(today))
        .filter((r) => (!from || r.fromCityId === from) && (!to || r.toCityId === to))
        .filter((r) => (!women || r.womenOnly) && (!luggage || r.luggage) && (!myLang || (profile && r.languages.includes(profile.language))))
        .filter((r) => (when === 'week' ? r.date <= in7 : when === 'weekend' ? [4, 5, 6].includes(new Date(r.date).getDay()) : true))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [rides, countryId, kind, from, to, women, luggage, myLang, when, profile], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // ---- New ride form
  const [fFrom, setFFrom] = useState<string | null>(location.cityId);
  const [fTo, setFTo] = useState<string | null>(null);
  const [fDate, setFDate] = useState('');
  const [fTime, setFTime] = useState('');
  const [fSeats, setFSeats] = useState('2');
  const [fCost, setFCost] = useState('');
  const [fCar, setFCar] = useState('');
  const [fWomen, setFWomen] = useState(false);
  const [fLug, setFLug] = useState(true);
  const [fNote, setFNote] = useState('');
  const [fKind, setFKind] = useState<'offer' | 'request'>('offer');
  const [err, setErr] = useState('');

  const submit = () => {
    if (!fFrom || !fTo || fFrom === fTo) return setErr('Choose two different cities.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fDate) || fDate < iso(today)) return setErr('Use a future date like 2026-12-24.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(fTime)) return setErr('Use a 24-hour time like 07:30.');
    const seats = Number(fSeats);
    if (!seats || seats < 1 || seats > 8) return setErr('Seats must be 1–8.');
    setErr('');
    addRide({
      kind: fKind,
      countryId,
      fromCityId: fFrom,
      toCityId: fTo,
      date: fDate,
      time: fTime,
      seats,
      costShare: fCost ? Number(fCost) : undefined,
      car: fCar.trim() || undefined,
      womenOnly: fWomen,
      luggage: fLug,
      languages: [profile?.language ?? 'English', ...(profile?.language !== 'English' ? ['English'] : [])],
      note: fNote.trim() || undefined,
    });
    setOpen(false);
    setKind(fKind);
    toast(fKind === 'offer' ? 'Ride offered — people going your way can see it.' : 'Ride request posted.');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Rides & carpool' }} />
      <Screen edges={[]}>
        <Gradient colors={['#7C4DFF', '#2F7BFF']} style={{ borderRadius: 22, padding: 16, gap: 6 }}>
          <Txt v="title" style={{ color: '#fff' }}>Share rides between cities</Txt>
          <Txt style={{ color: 'rgba(255,255,255,0.9)' }}>Split fuel costs with people going your way in {country(countryId)?.name}.</Txt>
          <Button title="Offer or request a ride" icon="add-circle" variant="secondary" onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
        </Gradient>

        <Segmented<'offer' | 'request'>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'offer', label: 'Rides offered', icon: 'car-sport-outline' },
            { value: 'request', label: 'People asking', icon: 'hand-right-outline' },
          ]}
        />
        <Txt v="label">From</Txt>
        <ChipRow>
          <Chip label="Anywhere" selected={!from} onPress={() => setFrom(null)} />
          {cities.map((x) => (
            <Chip key={x.id} label={x.name} selected={from === x.id} onPress={() => setFrom(x.id)} />
          ))}
        </ChipRow>
        <Txt v="label">To</Txt>
        <ChipRow>
          <Chip label="Anywhere" selected={!to} onPress={() => setTo(null)} />
          {cities.map((x) => (
            <Chip key={x.id} label={x.name} selected={to === x.id} onPress={() => setTo(x.id)} />
          ))}
        </ChipRow>
        <ChipRow>
          <Chip label="Any day" selected={when === 'any'} onPress={() => setWhen('any')} />
          <Chip label="Next 7 days" selected={when === 'week'} onPress={() => setWhen('week')} />
          <Chip label="Thu–Sat" selected={when === 'weekend'} onPress={() => setWhen('weekend')} />
          <Chip label="Women only" icon="woman" selected={women} onPress={() => setWomen(!women)} />
          <Chip label="Luggage ok" icon="briefcase" selected={luggage} onPress={() => setLuggage(!luggage)} />
          <Chip label={`Speaks ${profile?.language ?? 'my language'}`} icon="language" selected={myLang} onPress={() => setMyLang(!myLang)} />
        </ChipRow>

        {list.length ? (
          list.map((r) => <RideCard key={r.id} r={r} />)
        ) : (
          <Card>
            <EmptyState icon="car-outline" title="No rides match yet" body="Post your trip — others going the same way will see it." action="Post a ride" onAction={() => setOpen(true)} />
          </Card>
        )}
        <Notice icon="shield-checkmark-outline">
          Ride sharing must follow local transport laws: cost-sharing only, no paid taxi service. Meet in public places and share trip details with someone you trust.
        </Notice>
      </Screen>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Post a ride">
        <Segmented<'offer' | 'request'>
          value={fKind}
          onChange={setFKind}
          options={[
            { value: 'offer', label: 'I’m driving' },
            { value: 'request', label: 'I need a ride' },
          ]}
        />
        <Txt v="label">From</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {cities.map((x) => (
            <Chip key={x.id} label={x.name} selected={fFrom === x.id} onPress={() => setFFrom(x.id)} />
          ))}
        </Row>
        <Txt v="label">To</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {cities.map((x) => (
            <Chip key={x.id} label={x.name} selected={fTo === x.id} onPress={() => setFTo(x.id)} />
          ))}
        </Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Date" value={fDate} onChangeText={setFDate} placeholder="YYYY-MM-DD" /></View>
          <View style={{ flex: 1 }}><Field label="Time" value={fTime} onChangeText={setFTime} placeholder="07:30" /></View>
        </Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Seats" value={fSeats} onChangeText={setFSeats} keyboardType="numeric" /></View>
          <View style={{ flex: 1 }}><Field label={`Cost share (${country(countryId)?.currency})`} value={fCost} onChangeText={setFCost} keyboardType="numeric" placeholder="optional" /></View>
        </Row>
        {fKind === 'offer' ? <Field label="Car" value={fCar} onChangeText={setFCar} placeholder="e.g. Toyota Camry" /> : null}
        <Toggle label="Women only" value={fWomen} onChange={setFWomen} />
        <Toggle label="Room for luggage" value={fLug} onChange={setFLug} />
        <Field label="Note" value={fNote} onChangeText={setFNote} placeholder="Pickup point, stops…" multiline />
        {err ? <Txt v="small" style={{ color: c.danger }}>{err}</Txt> : null}
        <Button title="Post ride" icon="checkmark" onPress={submit} />
        <Txt v="small">Shown to people as you, in {LANGUAGES.includes(profile?.language ?? '') ? profile?.language : 'English'} and English. Phone numbers are never shown publicly.</Txt>
        {fFrom && fTo ? <Txt v="small">{city(fFrom)?.name} → {city(fTo)?.name}</Txt> : null}
      </Sheet>
    </>
  );
}
