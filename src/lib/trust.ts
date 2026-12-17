import { country } from '../data/locations';
import type { Profile } from '../data/types';

export type ResidentLevel = { label: string; detail: string; level: 0 | 1 | 2; icon: 'shield-checkmark' | 'shield-half' | 'shield-outline' };

/** How strongly the account's residency is backed up. Never claims more than was actually checked. */
export function residentStatus(p: Profile | null): ResidentLevel {
  if (!p) return { label: 'Not signed up', detail: '', level: 0, icon: 'shield-outline' };
  const where = country(p.currentCountryId)?.name ?? 'their country';
  const phone = p.checks?.phone;
  const loc = p.checks?.location;
  const test = phone?.testMode ? ' (test mode)' : '';
  if (p.accountType === 'non-resident')
    return phone
      ? { label: 'Non-Resident · phone verified', detail: `Mobile number confirmed by SMS code${test}.`, level: 1, icon: 'shield-half' }
      : { label: 'Non-Resident', detail: 'Phone not verified yet.', level: 0, icon: 'shield-outline' };
  const kind = p.accountType === 'business' ? 'Business' : 'Resident';
  if (phone?.local && loc?.inCountry)
    return { label: `${kind} · local phone & location checked`, detail: `A ${where} mobile number was confirmed by SMS code${test}, and the phone was in ${where} at a one-time location check on ${loc.at}. No documents were checked.`, level: 2, icon: 'shield-checkmark' };
  if (phone?.local)
    return { label: `${kind} · local phone checked`, detail: `A ${where} mobile number was confirmed by SMS code${test}. Location not checked.`, level: 1, icon: 'shield-half' };
  if (phone)
    return { label: `${kind} (self-declared)`, detail: `Phone confirmed${test}, but it is not a ${where} number.`, level: 0, icon: 'shield-outline' };
  return { label: `${kind} (self-declared)`, detail: 'Phone and location not checked yet.', level: 0, icon: 'shield-outline' };
}
