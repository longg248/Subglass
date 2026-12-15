import type { ServicePreset } from '../types/subscription';

export type BrandKey =
  | 'netflix'
  | 'spotify'
  | 'youtube'
  | 'icloud'
  | 'chatgpt'
  | 'vieon'
  | 'gym'
  | 'apple_music'
  | 'apple_tv'
  | 'apple_fitness'
  | 'google_one'
  | 'onedrive'
  | 'dropbox'
  | 'mega'
  | 'proton'
  | 'pcloud'
  | 'backblaze'
  | 'terabox'
  | 'nordvpn'
  | 'notion'
  | 'claude'
  | 'cursor'
  | 'github_copilot'
  | 'perplexity'
  | 'midjourney'
  | 'canva'
  | 'capcut'
  | 'adobe'
  | 'figma'
  | 'zoom'
  | 'linkedin'
  | 'duolingo'
  | 'elsa'
  | 'grammarly'
  | 'discord'
  | 'fpt_play'
  | 'galaxy_play'
  | 'tv360'
  | 'k_plus'
  | 'disney_plus'
  | 'playstation'
  | 'xbox_game_pass'
  | 'grab_unlimited'
  | 'strava'
  | 'calm';

const KNOWN_BRAND_SET = new Set<BrandKey>([
  'netflix',
  'spotify',
  'youtube',
  'icloud',
  'chatgpt',
  'vieon',
  'gym',
  'apple_music',
  'apple_tv',
  'apple_fitness',
  'google_one',
  'onedrive',
  'dropbox',
  'mega',
  'proton',
  'pcloud',
  'backblaze',
  'terabox',
  'nordvpn',
  'notion',
  'claude',
  'cursor',
  'github_copilot',
  'perplexity',
  'midjourney',
  'canva',
  'capcut',
  'adobe',
  'figma',
  'zoom',
  'linkedin',
  'duolingo',
  'elsa',
  'grammarly',
  'discord',
  'fpt_play',
  'galaxy_play',
  'tv360',
  'k_plus',
  'disney_plus',
  'playstation',
  'xbox_game_pass',
  'grab_unlimited',
  'strava',
  'calm',
]);

const BRAND_ALIAS_RULES: ReadonlyArray<readonly [BrandKey, readonly string[]]> = [
  ['netflix', ['netflix']],
  ['spotify', ['spotify']],
  ['youtube', ['youtube', 'yt premium', 'yt music']],
  ['icloud', ['icloud']],
  ['apple_music', ['apple music']],
  ['apple_tv', ['apple tv', 'appletv']],
  ['apple_fitness', ['apple fitness', 'fitness+']],
  ['google_one', ['google one', 'google ai', 'gemini advanced', 'gemini pro', 'google drive']],
  ['chatgpt', ['chatgpt', 'openai', 'gpt plus', 'gpt pro']],
  ['claude', ['claude', 'anthropic']],
  ['cursor', ['cursor']],
  ['github_copilot', ['github copilot', 'copilot pro', 'github pro']],
  ['perplexity', ['perplexity']],
  ['midjourney', ['midjourney']],
  ['canva', ['canva']],
  ['capcut', ['capcut']],
  ['adobe', ['adobe', 'creative cloud', 'photoshop', 'lightroom', 'premiere']],
  ['figma', ['figma']],
  ['notion', ['notion']],
  ['zoom', ['zoom pro', 'zoom one', 'zoom workplace', 'zoom']],
  ['linkedin', ['linkedin']],
  ['duolingo', ['duolingo']],
  ['elsa', ['elsa speak', 'elsa pro', 'elsa']],
  ['grammarly', ['grammarly']],
  ['vieon', ['vieon']],
  ['fpt_play', ['fpt play', 'fptplay']],
  ['galaxy_play', ['galaxy play', 'galaxyplay']],
  ['tv360', ['tv360', 'tv 360']],
  ['k_plus', ['k+', 'kplus', 'truyền hình k+']],
  ['disney_plus', ['disney+', 'disney plus', 'disneyplus']],
  ['playstation', ['playstation', 'ps plus', 'ps+']],
  ['xbox_game_pass', ['xbox', 'game pass', 'gamepass']],
  ['discord', ['discord']],
  ['onedrive', ['onedrive', 'microsoft 365', 'office 365']],
  ['dropbox', ['dropbox']],
  ['mega', ['mega.nz', 'mega cloud', 'mega pro', 'mega']],
  ['proton', ['proton']],
  ['pcloud', ['pcloud']],
  ['backblaze', ['backblaze']],
  ['terabox', ['terabox']],
  ['nordvpn', ['nordvpn', 'nord vpn']],
  ['grab_unlimited', ['grabunlimited', 'grab unlimited']],
  ['strava', ['strava']],
  ['calm', ['calm']],
  ['gym', ['gym', 'fitness', 'california', 'citigym', 'elite fitness']],
];

/**
 * Strip Vietnamese diacritics and normalize spaces for fast client-side search.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Resolve a known brand key from an explicit presetKey or by matching the service name.
 */
export function resolveBrandKey(name: string, presetKey?: string): BrandKey | null {
  if (presetKey && KNOWN_BRAND_SET.has(presetKey as BrandKey)) {
    return presetKey as BrandKey;
  }

  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;

  for (const [brandKey, aliases] of BRAND_ALIAS_RULES) {
    for (const alias of aliases) {
      if (normalized.includes(alias)) {
        return brandKey;
      }
    }
  }

  return null;
}

/**
 * Instant diacritic-insensitive search across service presets by name, key, or short label.
 */
export function filterServicePresets(presets: ServicePreset[], query: string): ServicePreset[] {
  const q = normalizeSearchText(query);
  if (!q) return presets;
  return presets.filter((preset) => {
    const haystack = normalizeSearchText(`${preset.name} ${preset.key.replace(/_/g, ' ')} ${preset.shortLabel}`);
    return haystack.includes(q);
  });
}
