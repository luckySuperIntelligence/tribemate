import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { LocationSheet } from '../components/listing';
import { Button, Chip, Field, Notice, Row, Screen, Segmented, Txt, useToast } from '../components/ui';
import { LANGUAGES, city, country, placeLabel } from '../data/locations';
import { useStore } from '../state/AppStore';
import { useAppTheme } from '../theme/ThemeContext';

const CATS = ['Accommodation', 'Food', 'Shopping', 'Health & fitness', 'Services', 'Rides', 'Sports', 'Events', 'Community', 'Embassy & papers', 'Marketplace', 'Other'];
const FROM_INTENT: Record<string, string> = { 'Clothes shopping': 'Shopping', Electronics: 'Shopping', 'Home & furniture': 'Marketplace', Groceries: 'Food', Food: 'Food', 'Room or stay': 'Accommodation', 'Ride / carpool': 'Rides', 'Health & fitness': 'Health & fitness', 'Local service': 'Services', 'Embassy & papers': 'Embassy & papers', Sports: 'Sports', Events: 'Events', 'People & communities': 'Community' };

export default function Ask() {
  const { addRequest, location, profile, groups } = useStore();
  const toast = useToast();
  const { c } = useAppTheme();
  const params = useLocalSearchParams<{ title?: string; cat?: string }>();
  const [title, setTitle] = useState(params.title ?? '');
  const [cat, setCat] = useState(params.cat ? FROM_INTENT[params.cat] ?? '' : '');
  const [desc, setDesc] = useState('');
  const [where, setWhere] = useState<{ countryId: string; cityId: string | null }>(location);
  const [area, setArea] = useState('');
  const [date, setDate] = useState('');
  const [budget, setBudget] = useState('');
  const [lang, setLang] = useState(profile?.language ?? 'English');
  const [visibility, setVisibility] = useState<'public' | 'groups'>('public');
  const [locOpen, setLocOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const matched = groups.filter((g) => g.countryId === where.countryId && (!g.cityId || g.cityId === where.cityId)).slice(0, 4);

  const submit = () => {
    const e: Record<string, string> = {};
    if (title.trim().length < 8) e.title = 'Give your request a clear title (at least 8 characters).';
    if (!cat) e.cat = 'Choose a category.';
    if (desc.trim().length < 20) e.desc = 'Describe what you need (at least 20 characters).';
    if (!where.cityId) e.city = 'Choose a city so the right people see it.';
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) e.date = 'Use the format YYYY-MM-DD.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = addRequest({
      title: title.trim(),
      category: cat,
      description: desc.trim(),
      countryId: where.countryId,
      cityId: where.cityId!,
      area: area.trim() || undefined,
      dateNeeded: date || undefined,
      budget: budget.trim() || undefined,
      language: lang,
      visibility,
    });
    if (!res.ok) return setErrors({ form: res.error! });
    toast('Request posted');
    router.replace(`/request/${res.id}`);
  };

  return (
    <Screen edges={[]}>
      <Txt v="muted">Tell the community what you need. Local residents and service providers can respond.</Txt>
      <Field label="Request title *" value={title} onChangeText={setTitle} placeholder="e.g. Looking for an affordable room in Riyadh" error={errors.title} />
      <Txt v="label">Category *</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {CATS.map((x) => (
          <Chip key={x} label={x} selected={cat === x} onPress={() => setCat(x)} />
        ))}
      </Row>
      {errors.cat ? <Txt v="small" style={{ color: c.danger }}>{errors.cat}</Txt> : null}
      <Field label="What do you need? *" value={desc} onChangeText={setDesc} multiline placeholder="Details help people respond faster." error={errors.desc} />
      <Txt v="label">Where *</Txt>
      <Chip icon="location-outline" label={where.cityId ? placeLabel(where.countryId, where.cityId) : `${country(where.countryId)?.name} — choose a city`} onPress={() => setLocOpen(true)} />
      {errors.city ? <Txt v="small" style={{ color: c.danger }}>{errors.city}</Txt> : null}
      <Field label="Area (optional)" value={area} onChangeText={setArea} placeholder="Neighbourhood" />
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Field label="Needed by (optional)" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" error={errors.date} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Budget (optional)" value={budget} onChangeText={setBudget} placeholder="e.g. SAR 1,000" />
        </View>
      </Row>
      <Txt v="label">Preferred language</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {LANGUAGES.slice(0, 7).map((l) => (
          <Chip key={l} label={l} selected={lang === l} onPress={() => setLang(l)} />
        ))}
      </Row>
      <Txt v="label">Who can see it</Txt>
      <Segmented<'public' | 'groups'>
        value={visibility}
        onChange={setVisibility}
        options={[
          { value: 'public', label: 'Everyone', icon: 'globe-outline' },
          { value: 'groups', label: 'Matched groups', icon: 'people-outline' },
        ]}
      />
      {matched.length && where.cityId ? (
        <Notice icon="people-outline">
          Matched communities for {city(where.cityId)?.name}: {matched.map((g) => g.name).join(', ')}. Member notifications start once push notifications are connected.
        </Notice>
      ) : null}
      {errors.form ? <Notice tone="warn">{errors.form}</Notice> : null}
      <Txt v="small">Photo attachments arrive with image upload. Up to 3 requests per day to prevent spam.</Txt>
      <Button title="Post request" icon="send" onPress={submit} />
      <LocationSheet visible={locOpen} onClose={() => setLocOpen(false)} allowAnyCity={false} onPick={(co, ci) => setWhere({ countryId: co, cityId: ci })} initialCountry={where.countryId} />
    </Screen>
  );
}
