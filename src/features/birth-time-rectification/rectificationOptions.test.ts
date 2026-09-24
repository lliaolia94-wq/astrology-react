import { describe, expect, it } from 'vitest';
import type { RectificationJudgeOption } from '../../services/birthTimeRectificationService';
import {
  LEGACY_OPTION_PACK_MINUTES,
  packRectificationOptions,
} from './rectificationOptions';

const option = (rank: number, label: string): RectificationJudgeOption => ({
  rank,
  label,
  candidate_id: rank,
  why: label,
  explains_best: [],
});

describe('packRectificationOptions', () => {
  it('keeps first ordered representatives and removes legacy five-minute neighbours', () => {
    const packed = packRectificationOptions([
      option(1, '23:33'),
      option(2, '23:38'),
      option(3, '23:40'),
      option(4, '23:40'),
    ]);

    expect(LEGACY_OPTION_PACK_MINUTES).toBe(5);
    expect(packed.map((item) => item.label)).toEqual(['23:33', '23:40']);
  });

  it('packs neighbours across midnight without reordering', () => {
    const packed = packRectificationOptions([
      option(1, '23:58'),
      option(2, '00:02'),
      option(3, '00:05'),
    ]);

    expect(packed.map((item) => item.label)).toEqual(['23:58', '00:05']);
  });
});
