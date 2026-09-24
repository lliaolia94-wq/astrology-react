/**
 * Consumer UI feature flags for the test stand.
 */

const TRUTHY = new Set(['1', 'true', 'yes', 'on']);

function envBool(key: string, defaultValue = false): boolean {
  const raw = import.meta.env[key];
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return defaultValue;
  }
  return TRUTHY.has(String(raw).trim().toLowerCase());
}

/** Default on for the test stand; still gated by backend rectification.enabled / astro-status. */
export const featureFlags = {
  birthTimeRectification: envBool('VITE_ENABLE_BIRTH_TIME_RECTIFICATION', true),
} as const;
