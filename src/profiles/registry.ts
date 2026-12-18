import { genericProfile } from '@/profiles/generic';
import { googleKeepProfile } from '@/profiles/sites/google-keep';
import type { SiteProfile } from '@/profiles/types';

export const BUILT_IN_PROFILES: readonly SiteProfile[] = [googleKeepProfile];

export function getBuiltInProfiles(): readonly SiteProfile[] {
  return BUILT_IN_PROFILES;
}

export function getProfileById(id: string | undefined): SiteProfile | undefined {
  if (!id) return undefined;
  return BUILT_IN_PROFILES.find((profile) => profile.id === id);
}

export function resolveSiteProfile(hostname: string): SiteProfile {
  const normalized = hostname.trim().toLowerCase().replace(/^www\./, '');
  for (const profile of BUILT_IN_PROFILES) {
    if (
      profile.hosts.some((host) => {
        const cleanHost = host.toLowerCase();
        return normalized === cleanHost || normalized.endsWith(`.${cleanHost}`);
      })
    ) {
      return profile;
    }
  }
  return genericProfile;
}

export function isSpecializedProfile(profile: SiteProfile): boolean {
  return profile.id !== genericProfile.id;
}
