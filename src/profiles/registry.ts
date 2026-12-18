import { genericProfile } from '@/profiles/generic';
import { chatgptProfile } from '@/profiles/sites/chatgpt';
import { claudeProfile } from '@/profiles/sites/claude';
import { geminiProfile } from '@/profiles/sites/gemini';
import { githubProfile } from '@/profiles/sites/github';
import { gmailProfile } from '@/profiles/sites/gmail';
import { googleKeepProfile } from '@/profiles/sites/google-keep';
import { notionProfile } from '@/profiles/sites/notion';
import { xProfile } from '@/profiles/sites/x';
import type { SiteProfile } from '@/profiles/types';

export const BUILT_IN_PROFILES: readonly SiteProfile[] = [
  geminiProfile,
  chatgptProfile,
  claudeProfile,
  googleKeepProfile,
  notionProfile,
  gmailProfile,
  xProfile,
  githubProfile,
];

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
