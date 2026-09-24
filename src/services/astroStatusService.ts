/**
 * Astro orchestration status API (GET /users/me/astro-status)
 */
import { api } from '../utils/api';

export type CapabilityState = 'ready' | 'calculating' | 'blocked' | 'needs_location';

export interface AstroStatusResponse {
  profile_complete: boolean;
  profile_complete_plus: boolean;
  pipeline_enabled: boolean;
  inputs_hash?: string | null;
  input_readiness: {
    birth_place_resolved: boolean;
    birth_time_resolved: boolean;
    current_location_resolved: boolean;
    time_resolution_source?: string | null;
    readiness_schema_version: number;
  };
  pipeline_version: number;
  pipeline?: {
    run_id?: string;
    status?: string;
    current_step?: string;
    progress?: number;
    steps?: Array<{ name: string; status: string; error?: string; reason?: string }>;
  } | null;
  partial_data_available: {
    natal: boolean;
    transits: boolean;
    daily_forecast: boolean;
    solar_returns: boolean;
  };
  capabilities: Record<string, CapabilityState>;
  missing_features: Array<{ feature: string; reason: string }>;
  dry_run_steps?: Array<Record<string, unknown>>;
  blocking_reason?: string | null;
  /** Soft-mode rectification (PR4): unknown|approximate|exact|rectified */
  birth_time_confidence?: string | null;
  birth_time_source?: string | null;
  /** Soft CTA: true only when backend flag on + input-quality gate + confidence not exact/rectified */
  rectification_available?: boolean;
}

export type AdminAstroOverallStatus =
  | 'ready'
  | 'calculating'
  | 'incomplete'
  | 'failed'
  | 'stale'
  | 'partial';

export interface AdminAstroSummary {
  overall: AdminAstroOverallStatus;
  profile_complete: boolean;
  pipeline_status?: string | null;
  current_step?: string | null;
  natal_stale: boolean;
}

export interface AstroCoverageSegment {
  start: string;
  end: string;
}

export interface AstroCoverageResponse {
  user_id: string;
  inputs_hash: string;
  coverage: Record<string, AstroCoverageSegment[]>;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 40;

const CAPABILITY_LABELS: Record<string, string> = {
  natal: 'Натальная карта',
  transits: 'Транзиты',
  daily_forecast: 'Daily forecast',
  energy_wave: 'Energy wave',
  solar_returns: 'Соляр',
};

const OVERALL_BADGE_LABELS: Record<AdminAstroOverallStatus, string> = {
  ready: 'Готов',
  calculating: 'Считается',
  incomplete: 'Профиль',
  failed: 'Ошибка',
  stale: 'Устарело',
  partial: 'Частично',
};

export async function getAstroStatus(): Promise<AstroStatusResponse> {
  return api.get<AstroStatusResponse>('/users/me/astro-status');
}

export async function getAdminAstroStatus(
  userId: string,
  dryRun = false,
): Promise<AstroStatusResponse> {
  const query = dryRun ? '?dry_run=true' : '';
  return api.get<AstroStatusResponse>(`/admin/users/${encodeURIComponent(userId)}/astro-status${query}`);
}

export async function getAdminAstroCoverage(userId: string): Promise<AstroCoverageResponse> {
  return api.get<AstroCoverageResponse>(
    `/admin/users/${encodeURIComponent(userId)}/astro-coverage`,
  );
}

export function formatCapabilityLabel(key: string, state?: CapabilityState): string {
  const label = CAPABILITY_LABELS[key] ?? key;
  if (!state || state === 'ready') return label;
  if (state === 'calculating') return `${label} (считается)`;
  if (state === 'needs_location') return `${label} (нужна локация)`;
  if (state === 'blocked') return `${label} (заблокировано)`;
  return label;
}

export function formatOverallBadge(
  summary: AdminAstroSummary | null | undefined,
): { label: string; className: string } {
  if (!summary) {
    return { label: '—', className: 'admin-astro-badge admin-astro-badge--unknown' };
  }
  return {
    label: OVERALL_BADGE_LABELS[summary.overall] ?? summary.overall,
    className: `admin-astro-badge admin-astro-badge--${summary.overall}`,
  };
}

export function capabilityBadgeClassName(state?: CapabilityState): string {
  const base = 'admin-astro-badge';
  switch (state) {
    case 'ready':
      return `${base} admin-astro-badge--ready`;
    case 'calculating':
      return `${base} admin-astro-badge--calculating`;
    case 'needs_location':
      return `${base} admin-astro-badge--needs-location`;
    case 'blocked':
      return `${base} admin-astro-badge--blocked`;
    default:
      return `${base} admin-astro-badge--blocked`;
  }
}

export function shouldPollAdminAstroStatus(status: AstroStatusResponse): boolean {
  const pipelineStatus = status.pipeline?.status;
  if (pipelineStatus === 'queued' || pipelineStatus === 'running') {
    return true;
  }
  return Object.values(status.capabilities || {}).some((state) => state === 'calculating');
}

export async function pollAdminAstroStatusUntilSettled(
  userId: string,
  onProgress?: (status: AstroStatusResponse) => void,
): Promise<AstroStatusResponse> {
  let last: AstroStatusResponse | null = null;
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i += 1) {
    last = await getAdminAstroStatus(userId);
    onProgress?.(last);
    if (!shouldPollAdminAstroStatus(last)) {
      return last;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  return last!;
}

export function isPipelineEnabledFromSaveResponse(pipeline?: {
  status?: string;
} | null): boolean {
  if (!pipeline) return true;
  return pipeline.status !== 'disabled';
}

export function shouldUseLegacyFallback(status: AstroStatusResponse | null): boolean {
  if (!status) return true;
  return status.pipeline_enabled === false;
}

export async function pollAstroStatusUntilReady(
  onProgress?: (status: AstroStatusResponse) => void
): Promise<AstroStatusResponse> {
  let last: AstroStatusResponse | null = null;
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    last = await getAstroStatus();
    onProgress?.(last);
    const natal = last.capabilities?.natal;
    const pipelineDone =
      !last.pipeline?.status ||
      ['completed', 'failed', 'superseded'].includes(last.pipeline.status);
    if (natal === 'ready' && pipelineDone) {
      return last;
    }
    if (last.pipeline?.status === 'failed') {
      return last;
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
  return last!;
}

export function formatAstroStatusMessage(status: AstroStatusResponse): string {
  const step = status.pipeline?.current_step;
  const natal = status.capabilities?.natal;
  if (natal === 'ready') {
    return 'Карта и прогноз готовы';
  }
  if (step === 'natal_chart' || natal === 'calculating') {
    return 'Готовим натальную карту…';
  }
  if (step === 'warm_up_forecast' || status.capabilities?.daily_forecast === 'calculating') {
    return 'Готовим прогноз…';
  }
  if (step === 'transits_fill') {
    return 'Рассчитываем транзиты…';
  }
  if (step === 'solar_returns') {
    return 'Рассчитываем соляры…';
  }
  if (status.capabilities?.solar_returns === 'needs_location') {
    return 'Укажите текущее местоположение для соляра';
  }
  return 'Готовим астрологический профиль…';
}

export function capabilityIsReady(state?: CapabilityState): boolean {
  return state === 'ready';
}

export function capabilityIsPending(state?: CapabilityState): boolean {
  return state === 'ready' || state === 'calculating';
}
