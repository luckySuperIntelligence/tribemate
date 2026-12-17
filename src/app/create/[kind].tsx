import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { LocationSheet } from '../../components/listing';
import { Button, Chip, Field, Notice, Row, Screen, Segmented, Toggle, Txt, useToast } from '../../components/ui';
import { country, placeLabel } from '../../data/locations';
import type { Category, Listing, PriceUnit } from '../../data/types';
import { CATEGORIES } from '../../data/categories';
import { CATEGORY_META } from '../../lib/search';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';

const UNITS: Record<Category, PriceUnit[]> = {
  food: ['per person', 'month'],
  stay: ['month', 'night'],
  shopping: ['from'],
  health: ['month', 'per visit'],
  service: ['from', 'per hour'],
  market: ['item'],
  embassy: ['from'],
};
const NOT_TAGS = ['veg', 'halal', 'delivery', 'furnished', 'private', 'free', 'available'];
const FACILITIES = ['Wi-Fi', 'Air conditioning', 'Heating', 'Kitchen', 'Washing machine', 'Parking', 'Pool', 'Gym', 'Security'];

export default function CreateListing() {
  const { kind, id } = useLocalSearchParams<{ kind: Category; id?: string }>();
  const cat: Category = (['food', 'stay', 'shopping', 'health', 'service', 'market'] as Category[]).includes(kind as Category) ? (kind as Category) : 'food';
  const { c } = useAppTheme();
  const toast = useToast();
  const { location, saveListing, myListings } = useStore();
  const existing = id ? myListings.find((m) => m.id === id) : undefined;

  const [sub, setSub] = useState(existing?.subcategory ?? '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [desc, setDesc] = useState(existing?.description ?? '');
  const [where, setWhere] = useState<{ countryId: string; cityId: string | null }>(
    existing ? { countryId: existing.countryId, cityId: existing.cityId } : location,
  );
  const [area, setArea] = useState(existing?.area ?? '');
  const [price, setPrice] = useState(existing?.price ? String(existing.price.amount) : '');
  const [unit, setUnit] = useState<PriceUnit>(existing?.price?.unit ?? UNITS[cat][0]);
  const [open, setOpen] = useState(existing?.hours?.open ?? '');
  const [close, setClose] = useState(existing?.hours?.close ?? '');
  const [cuisine, setCuisine] = useState(existing?.cuisine ?? '');
  const [diet, setDiet] = useState<'veg' | 'non-veg' | 'both'>(existing?.diet ?? 'both');
  const [halal, setHalal] = useState(existing?.halal ?? false);
  const [delivery, setDelivery] = useState(existing?.delivery ?? false);
  const [bedrooms, setBedrooms] = useState(existing?.bedrooms ? String(existing.bedrooms) : '');
  const [bathrooms, setBathrooms] = useState(existing?.bathrooms ? String(existing.bathrooms) : '');
  const [furnished, setFurnished] = useState(existing?.furnished ?? true);
  const [shared, setShared] = useState(existing?.shared ?? false);
  const [term, setTerm] = useState<'short' | 'long' | 'both'>(existing?.term ?? 'long');
  const [availableFrom, setAvailableFrom] = useState(existing?.availableFrom ?? '');
  const [deposit, setDeposit] = useState(existing?.deposit ?? '');
  const [facilities, setFacilities] = useState<string[]>(existing?.facilities ?? []);
  const [languages, setLanguages] = useState(existing?.languages?.join(', ') ?? '');
  const [condition, setCondition] = useState<NonNullable<Listing['condition']>>(existing?.condition ?? 'good');
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const tagOptions = CATEGORIES[cat].filters.filter((f) => f.kind === 'toggle' && !NOT_TAGS.includes(f.key));
  const [locOpen, setLocOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const time = /^([01]\d|2[0-3]):[0-5]\d$/;

  const submit = () => {
    const e: Record<string, string> = {};
    if (!sub) e.sub = 'Choose a type.';
    if (title.trim().length < 4) e.title = 'Add a title (at least 4 characters).';
    if (desc.trim().length < 20) e.desc = 'Add a description (at least 20 characters).';
    if (!where.cityId) e.city = 'Choose a city.';
    if (price && (isNaN(Number(price)) || Number(price) < 0)) e.price = 'Enter a number.';
    if (cat === 'stay' && !price) e.price = 'Rent or nightly price is required for accommodation.';
    if ((open || close) && (!time.test(open) || !time.test(close))) e.hours = 'Use 24-hour times like 09:00 and 22:30.';
    if (availableFrom && !/^\d{4}-\d{2}-\d{2}$/.test(availableFrom)) e.availableFrom = 'Use YYYY-MM-DD.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const base = {
      id: existing?.id,
      category: cat,
      subcategory: sub,
      title: title.trim(),
      description: desc.trim(),
      countryId: where.countryId,
      cityId: where.cityId!,
      area: area.trim() || undefined,
      price: price ? { amount: Number(price), unit } : undefined,
      hours: open && close ? { open, close } : undefined,
      tags,
    };
    const extra =
      cat === 'food'
        ? { cuisine: cuisine.trim() || undefined, diet, halal, delivery }
        : cat === 'stay'
          ? {
              bedrooms: bedrooms ? Number(bedrooms) : undefined,
              bathrooms: bathrooms ? Number(bathrooms) : undefined,
              furnished,
              shared,
              term,
              availableFrom: availableFrom || undefined,
              deposit: deposit.trim() || undefined,
              facilities,
              hours: undefined,
            }
          : cat === 'service' || cat === 'health' || cat === 'shopping'
            ? { languages: languages.split(',').map((s) => s.trim()).filter(Boolean) }
            : { condition, hours: undefined, price: condition === 'free' ? { amount: 0, unit: 'item' as PriceUnit } : base.price };
    const newId = saveListing({ ...base, ...extra });
    toast(existing ? 'Listing updated' : 'Listing published as Unverified');
    router.replace(`/listing/${newId}`);
  };

  const label = CATEGORY_META[cat].label;
  return (
    <>
      <Stack.Screen options={{ title: existing ? `Edit ${label.toLowerCase()} listing` : `New ${label.toLowerCase()} listing` }} />
      <Screen edges={[]}>
        <Txt v="label">Type *</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {CATEGORY_META[cat].subcats.map((s) => (
            <Chip key={s} label={s} selected={sub === s} onPress={() => setSub(s)} />
          ))}
        </Row>
        {errors.sub ? <Txt v="small" style={{ color: c.danger }}>{errors.sub}</Txt> : null}
        <Field label="Title *" value={title} onChangeText={setTitle} placeholder={cat === 'stay' ? 'e.g. Private room near metro' : 'Name of the place or item'} error={errors.title} />
        <Field label="Description *" value={desc} onChangeText={setDesc} multiline placeholder="What should people know?" error={errors.desc} />

        <Txt v="label">Location *</Txt>
        <Chip icon="location-outline" label={where.cityId ? placeLabel(where.countryId, where.cityId) : 'Choose a city'} onPress={() => setLocOpen(true)} />
        {errors.city ? <Txt v="small" style={{ color: c.danger }}>{errors.city}</Txt> : null}
        <Field label="Area / neighbourhood" value={area} onChangeText={setArea} placeholder="e.g. Al Olaya" hint={cat === 'stay' ? 'Only the area is shown publicly — not the exact address.' : undefined} />

        {cat !== 'market' || condition !== 'free' ? (
          <>
            <Field
              label={`Price (${country(where.countryId)?.currency})${cat === 'stay' ? ' *' : ''}`}
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
              placeholder="0"
              error={errors.price}
            />
            {UNITS[cat].length > 1 ? (
              <Segmented<PriceUnit> value={unit} onChange={setUnit} options={UNITS[cat].map((u) => ({ value: u, label: u === 'from' ? 'Starting from' : u }))} />
            ) : null}
          </>
        ) : null}

        {tagOptions.length ? (
          <>
            <Txt v="label">Highlights (help people find you with filters)</Txt>
            <Row style={{ flexWrap: 'wrap' }}>
              {tagOptions.map((t) => (
                <Chip key={t.key} label={t.label} selected={tags.includes(t.key)} onPress={() => setTags(tags.includes(t.key) ? tags.filter((x) => x !== t.key) : [...tags, t.key])} />
              ))}
            </Row>
          </>
        ) : null}

        {cat === 'food' || cat === 'service' || cat === 'shopping' || cat === 'health' ? (
          <>
            <Txt v="label">Opening hours (24h)</Txt>
            <Row>
              <View style={{ flex: 1 }}><Field label="Opens" value={open} onChangeText={setOpen} placeholder="09:00" /></View>
              <View style={{ flex: 1 }}><Field label="Closes" value={close} onChangeText={setClose} placeholder="22:00" /></View>
            </Row>
            {errors.hours ? <Txt v="small" style={{ color: c.danger }}>{errors.hours}</Txt> : null}
          </>
        ) : null}

        {cat === 'food' ? (
          <>
            <Field label="Cuisine" value={cuisine} onChangeText={setCuisine} placeholder="e.g. Indian, Saudi, Filipino" />
            <Segmented<'veg' | 'non-veg' | 'both'>
              value={diet}
              onChange={setDiet}
              options={[
                { value: 'veg', label: 'Veg' },
                { value: 'non-veg', label: 'Non-veg' },
                { value: 'both', label: 'Both' },
              ]}
            />
            <Toggle label="Halal" hint="Stated by you; shown as owner-stated." value={halal} onChange={setHalal} />
            <Toggle label="Delivery available" value={delivery} onChange={setDelivery} />
          </>
        ) : null}

        {cat === 'stay' ? (
          <>
            <Row>
              <View style={{ flex: 1 }}><Field label="Bedrooms" value={bedrooms} onChangeText={setBedrooms} keyboardType="numeric" /></View>
              <View style={{ flex: 1 }}><Field label="Bathrooms" value={bathrooms} onChangeText={setBathrooms} keyboardType="numeric" /></View>
            </Row>
            <Toggle label="Furnished" value={furnished} onChange={setFurnished} />
            <Toggle label="Shared accommodation" value={shared} onChange={setShared} />
            <Segmented<'short' | 'long' | 'both'>
              value={term}
              onChange={setTerm}
              options={[
                { value: 'short', label: 'Short-term' },
                { value: 'long', label: 'Long-term' },
                { value: 'both', label: 'Either' },
              ]}
            />
            <Row>
              <View style={{ flex: 1 }}><Field label="Available from" value={availableFrom} onChangeText={setAvailableFrom} placeholder="YYYY-MM-DD" error={errors.availableFrom} /></View>
              <View style={{ flex: 1 }}><Field label="Deposit" value={deposit} onChangeText={setDeposit} placeholder="e.g. One month" /></View>
            </Row>
            <Txt v="label">Facilities</Txt>
            <Row style={{ flexWrap: 'wrap' }}>
              {FACILITIES.map((x) => (
                <Chip key={x} label={x} selected={facilities.includes(x)} onPress={() => setFacilities(facilities.includes(x) ? facilities.filter((f) => f !== x) : [...facilities, x])} />
              ))}
            </Row>
            <Notice>Housing listings must follow local tenancy laws. Gender or household restrictions are allowed only where lawful.</Notice>
          </>
        ) : null}

        {cat === 'service' || cat === 'health' ? (
          <Field label="Languages spoken" value={languages} onChangeText={setLanguages} placeholder="English, Arabic, Hindi" hint="Separate with commas" />
        ) : null}

        {cat === 'market' ? (
          <>
            <Txt v="label">Condition</Txt>
            <Row style={{ flexWrap: 'wrap' }}>
              {(['new', 'like new', 'good', 'fair', 'free'] as const).map((x) => (
                <Chip key={x} label={x === 'free' ? 'Free giveaway' : x[0].toUpperCase() + x.slice(1)} selected={condition === x} onPress={() => setCondition(x)} />
              ))}
            </Row>
            <Notice tone="warn">No weapons, drugs, alcohol, counterfeit goods, live animals or items banned in your country.</Notice>
          </>
        ) : null}

        <Notice icon="image-outline">Photo upload arrives with the backend (secure image storage).</Notice>
        <Button title={existing ? 'Save changes' : 'Publish listing'} icon="checkmark" onPress={submit} />
        {!existing ? <Txt v="small">New listings show as Unverified until a check is completed.</Txt> : null}
        <LocationSheet visible={locOpen} onClose={() => setLocOpen(false)} allowAnyCity={false} onPick={(co, ci) => setWhere({ countryId: co, cityId: ci })} initialCountry={where.countryId} />
      </Screen>
    </>
  );
}
