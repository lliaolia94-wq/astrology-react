import type { RectificationRunStatus } from '../../services/birthTimeRectificationService';

export type RectificationGateAstroStatus = {
  profileComplete: boolean;
  inputsHash?: string | null;
  rectificationAvailable: boolean;
};

export type RectificationGate =
  | { allowed: true }
  | { allowed: false; reason: 'feature_disabled' | 'profile_incomplete' | 'unavailable' };

export type RectificationState =
  | 'event_selection'
  | 'validating_events'
  | 'creating_run'
  | 'queued'
  | 'running'
  | 'completed'
  | 'cancel_requested'
  | 'cancelled'
  | 'failed'
  | 'stale';

export function getRectificationGate(
  featureEnabled: boolean,
  astroStatus: RectificationGateAstroStatus | undefined,
): RectificationGate {
  if (!featureEnabled) {
    return { allowed: false, reason: 'feature_disabled' };
  }

  if (!astroStatus?.profileComplete || !astroStatus.inputsHash) {
    return { allowed: false, reason: 'profile_incomplete' };
  }

  if (!astroStatus.rectificationAvailable) {
    return { allowed: false, reason: 'unavailable' };
  }

  return { allowed: true };
}

export function getRectificationState(
  status: RectificationRunStatus | undefined,
  transient: 'validating_events' | 'creating_run' | undefined = undefined,
): RectificationState {
  if (transient) return transient;

  switch (status) {
    case 'queued':
      return 'queued';
    case 'running':
      return 'running';
    case 'completed':
      return 'completed';
    case 'cancel_requested':
      return 'cancel_requested';
    case 'cancelled':
      return 'cancelled';
    case 'failed':
      return 'failed';
    case 'stale':
      return 'stale';
    default:
      return 'event_selection';
  }
}

export function shouldPollRectificationRun(status: RectificationRunStatus | undefined): boolean {
  return status === 'queued' || status === 'running' || status === 'cancel_requested';
}

export function canCancelRectificationRun(status: RectificationRunStatus): boolean {
  return status === 'queued' || status === 'running' || status === 'cancel_requested';
}

export function hasInsufficientRectificationEvents(
  status: RectificationRunStatus,
  errorCode: string | null,
  candidateCount: number,
): boolean {
  return status === 'completed' && (errorCode === 'insufficient_events' || candidateCount === 0);
}

export function canConfirmRectificationRun(
  status: RectificationRunStatus,
  inputsHash: string | null | undefined,
  options: { errorCode?: string | null; candidateCount?: number } = {},
): boolean {
  if (status !== 'completed' || !inputsHash) {
    return false;
  }
  return !hasInsufficientRectificationEvents(
    status,
    options.errorCode ?? null,
    options.candidateCount ?? 1,
  );
}

export function isGenericRectificationRunFailure(
  status: RectificationRunStatus | undefined,
  errorCode: string | null | undefined,
): boolean {
  if (!errorCode) return false;
  if (status === 'completed' && errorCode === 'insufficient_events') return false;
  return true;
}
