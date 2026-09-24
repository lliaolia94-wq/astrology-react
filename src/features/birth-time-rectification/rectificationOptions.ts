import type { RectificationJudgeOption } from '../../services/birthTimeRectificationService';

export const LEGACY_OPTION_PACK_MINUTES = 5;
const MINUTES_PER_DAY = 24 * 60;

function labelMinutes(label: string): number {
  const [hours, minutes] = label.split(':').map(Number);
  return hours * 60 + minutes;
}

function circularDistanceMinutes(left: string, right: string): number {
  const delta = Math.abs(labelMinutes(left) - labelMinutes(right));
  return Math.min(delta, MINUTES_PER_DAY - delta);
}

/**
 * Keep first-in-order representatives of legacy adjacent-minute result rows.
 * Modern runs already expose one representative per packed peak.
 */
export function packRectificationOptions(
  options: readonly RectificationJudgeOption[],
): RectificationJudgeOption[] {
  const packed: RectificationJudgeOption[] = [];
  for (const option of options) {
    if (
      packed.some(
        (existing) =>
          circularDistanceMinutes(option.label, existing.label) <= LEGACY_OPTION_PACK_MINUTES,
      )
    ) {
      continue;
    }
    packed.push(option);
  }
  return packed;
}
