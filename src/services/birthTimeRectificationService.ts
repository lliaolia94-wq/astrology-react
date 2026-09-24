/**
 * Consumer API for birth-time rectification v2 (guided atelier + conversation).
 */
import { api } from '../utils/api';
import { API_BASE_URL } from '../utils/apiBaseUrl';

export type RectificationSchool = 'western';

export type RectificationRunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancel_requested'
  | 'cancelled'
  | 'stale';

export type SearchMode = 'approximate' | 'unknown_am' | 'unknown_pm';
export type TimeTrustLevel = 'unknown' | 'approximate' | 'certificate';
export type SlackDays = 1 | 3 | 5;
export type DraftPrecision = 'unknown' | 'year' | 'month' | 'range' | 'day';
export type DraftState = 'needs_clarify' | 'ready_for_proposal' | 'promoted' | 'dismissed';
export type ProposalKind =
  | 'anchor_add'
  | 'anchor_edit'
  | 'anchor_exclude'
  | 'anchor_delete'
  | 'anchor_merge'
  | 'anchor_import'
  | 'summary_correction'
  | 'enrich'
  | 'full_run';
export type ProposalStatus = 'pending' | 'applied' | 'rejected' | 'superseded';
export type RagSyncStatus = 'never' | 'synced' | 'stale' | 'error';
export type RagToggleMode = 'enable' | 'disable_keep_existing' | 'disable_delete_existing';

export interface RectificationEventProjection {
  event_ref: string;
  event_date: string;
  category: string;
  importance: number;
  date_slack_days?: number | null;
  strength?: string | null;
  theme_label?: string | null;
  subtype?: string | null;
}

export interface RectificationAnchor {
  id: string;
  event_date: string;
  date_slack_days: SlackDays;
  title: string;
  experience_text?: string | null;
  source_event_ref?: string | null;
  excluded: boolean;
  category?: string | null;
  subtype?: string | null;
  strength?: string | null;
  theme_label?: string | null;
  review_summary?: string | null;
  houses_hint?: number[];
}

export interface RectificationDraft {
  id: string;
  source_message_id?: string | null;
  raw_date_phrase?: string | null;
  title: string;
  experience_text?: string | null;
  normalized_date?: string | null;
  date_range_start?: string | null;
  date_range_end?: string | null;
  precision: DraftPrecision;
  date_slack_days?: SlackDays | null;
  suitability?: string | null;
  assistant_note?: string | null;
  state: DraftState;
  created_at: string;
  updated_at: string;
}

export interface RectificationProposal {
  id: string;
  kind: ProposalKind;
  status: ProposalStatus;
  payload: Record<string, unknown>;
  source_message_id?: string | null;
  base_revision: number;
  decision_note?: string | null;
  decided_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RectificationWorkspace {
  id: string;
  chat_id?: string | null;
  revision?: number;
  visible_summary?: string | null;
  rag_enabled?: boolean;
  rag_sync_status?: RagSyncStatus;
  rag_synced_at?: string | null;
  search_mode: SearchMode;
  time_trust_level?: TimeTrustLevel;
  reference_local_time: string | null;
  appearance_text: string | null;
  assistant_message: string | null;
  sufficient: boolean;
  missing_hints: string[];
  anchors: RectificationAnchor[];
  drafts?: RectificationDraft[];
  proposals?: RectificationProposal[];
  updated_at: string;
  locked_after_confirm: boolean;
  full_runs_today: number;
  daily_run_limit: number;
  profile_birth_time_hint?: string | null;
  profile_birth_time_trusted?: boolean;
}

export interface RectificationJudgeOption {
  rank: number;
  label: string;
  candidate_id: number | null;
  why: string;
  explains_best: unknown[];
  evidence_score?: number;
  peak_kind?: 'global' | 'near_prior' | 'secondary' | null;
  display_range?: { from: string; to: string } | null;
  is_primary_recommendation?: boolean;
  distance_from_prior_minutes?: number | null;
  requires_far_peak_ack?: boolean;
}

export interface RectificationEvidenceCoverage {
  category_counts: Record<string, number>;
  represented_categories: string[];
  independent_category_count: number;
  needs_diversity_warning: boolean;
  suggested_categories: string[];
  message: string;
}

export interface RectificationJudgeResult {
  recommended_label: string | null;
  options: RectificationJudgeOption[];
  assistant_message: string | null;
  source: string | null;
  prior_guard_applied?: boolean;
  far_peak_warning?: string | null;
  evidence_coverage?: RectificationEvidenceCoverage | null;
}

export interface RectificationRun {
  id: string;
  status: RectificationRunStatus;
  schools: RectificationSchool[];
  reference_local_time: string | null;
  window_minutes: number;
  step_minutes: number;
  events: RectificationEventProjection[];
  request_id: string | null;
  error_code: string | null;
  created_at: string;
  updated_at: string;
  cancel_requested_at: string | null;
  confirmed_candidate_id: number | null;
  confirmed_at: string | null;
  pipeline_version: number;
  phase: string | null;
  search_mode: string | null;
  judge_result: RectificationJudgeResult | null;
  workspace_id: string | null;
}

export interface RectificationCandidate {
  id: number;
  school: RectificationSchool;
  rank: number;
  candidate_local_time: string;
  total_score: number;
  summary: Record<string, unknown> | null;
}

export interface RectificationExplanation {
  run: RectificationRun;
  candidates: RectificationCandidate[];
  score_cells: unknown[];
}

export interface RectificationConfirmResponse {
  run: RectificationRun;
  confirmed_candidate_id: number;
  birth_time: string;
  birth_time_confidence: 'rectified';
  birth_time_source: 'rectified';
  pipeline: {
    status: string;
    run_id: string | null;
    task_id: string | null;
    message: string | null;
  };
}

export interface DiaryEventRow {
  event_id: number;
  event_date: string;
  title: string;
}

export interface AnchorUpsertBody {
  id?: string;
  event_date: string;
  date_slack_days: SlackDays;
  title: string;
  experience_text?: string | null;
  excluded?: boolean;
}

export interface ProposalDecisionResponse {
  proposal: RectificationProposal;
  revision: number;
  workspace: RectificationWorkspace;
  run_id?: string | null;
}

export interface ChatHistoryMessage {
  id: string;
  role: string;
  content: string;
  created_at?: string;
}

export type PendingRectificationChatRequest = {
  id: string;
  text: string;
  rectificationRunId: string;
};

export const birthTimeRectificationService = {
  async getWorkspace(): Promise<RectificationWorkspace> {
    return api.get<RectificationWorkspace>('/birth-time-rectification/workspace');
  },

  async updateWorkspace(body: {
    search_mode?: SearchMode;
    time_trust_level?: TimeTrustLevel;
    reference_local_time?: string | null;
    appearance_text?: string | null;
    adopt_profile_birth_time?: boolean;
  }): Promise<RectificationWorkspace> {
    return api.patch<RectificationWorkspace>('/birth-time-rectification/workspace', body);
  },

  async upsertAnchor(body: AnchorUpsertBody): Promise<RectificationWorkspace> {
    return api.post<RectificationWorkspace>('/birth-time-rectification/workspace/anchors', body);
  },

  async deleteAnchor(anchorId: string): Promise<RectificationWorkspace> {
    return api.delete<RectificationWorkspace>(
      `/birth-time-rectification/workspace/anchors/${encodeURIComponent(anchorId)}`,
    );
  },

  async importDiary(eventIds: number[]): Promise<RectificationWorkspace> {
    return api.post<RectificationWorkspace>('/birth-time-rectification/workspace/import-diary', {
      event_ids: eventIds,
    });
  },

  async enrich(): Promise<RectificationWorkspace> {
    return api.post<RectificationWorkspace>('/birth-time-rectification/workspace/enrich');
  },

  async listDiaryEvents(options: { limit?: number; offset?: number } = {}): Promise<{
    events: DiaryEventRow[];
    total: number;
    limit: number;
    offset: number;
  }> {
    const payload = await api.get<{
      events: DiaryEventRow[];
      total: number;
      limit: number;
      offset: number;
    }>('/birth-time-rectification/diary-events', {
      params: { limit: options.limit ?? 100, offset: options.offset ?? 0 },
    });
    return {
      events: Array.isArray(payload?.events) ? payload.events : [],
      total: Number(payload?.total ?? 0),
      limit: Number(payload?.limit ?? options.limit ?? 100),
      offset: Number(payload?.offset ?? options.offset ?? 0),
    };
  },

  /** Load every diary page for the import picker. */
  async listAllDiaryEvents(pageSize = 100): Promise<{ events: DiaryEventRow[]; total: number }> {
    const size = Math.min(Math.max(pageSize, 1), 200);
    const first = await this.listDiaryEvents({ limit: size, offset: 0 });
    const events = [...first.events];
    let offset = events.length;
    while (offset < first.total) {
      const page = await this.listDiaryEvents({ limit: size, offset });
      if (!page.events.length) break;
      events.push(...page.events);
      offset += page.events.length;
    }
    return { events, total: first.total };
  },

  async createRun(idempotencyKey: string): Promise<RectificationRun> {
    return api.post<RectificationRun>(
      '/birth-time-rectification/runs',
      { schools: ['western'] },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
  },

  async getRun(runId: string): Promise<RectificationRun> {
    return api.get(`/birth-time-rectification/runs/${encodeURIComponent(runId)}`);
  },

  async getLatestRun(): Promise<RectificationRun | null> {
    try {
      return await api.get<RectificationRun>('/birth-time-rectification/runs/latest');
    } catch (error) {
      if (error instanceof Error && error.message.includes('Run not found')) return null;
      throw error;
    }
  },

  async cancelRun(runId: string): Promise<RectificationRun> {
    return api.post(`/birth-time-rectification/runs/${encodeURIComponent(runId)}/cancel`);
  },

  async getExplanation(runId: string): Promise<RectificationExplanation> {
    return api.get(`/birth-time-rectification/runs/${encodeURIComponent(runId)}/explanation`);
  },

  async confirmCandidate(
    runId: string,
    candidateId: number,
    expectedInputsHash: string,
    options?: { acknowledgeFarFromPrior?: boolean },
  ): Promise<RectificationConfirmResponse> {
    return api.post(`/birth-time-rectification/runs/${encodeURIComponent(runId)}/confirm`, {
      candidate_id: candidateId,
      expected_inputs_hash: expectedInputsHash,
      acknowledge_far_from_prior: Boolean(options?.acknowledgeFarFromPrior),
    });
  },

  async updateDraft(
    draftId: string,
    body: Partial<RectificationDraft> & { user_confirmed_assessment?: boolean },
  ): Promise<RectificationDraft> {
    return api.patch(
      `/birth-time-rectification/workspace/drafts/${encodeURIComponent(draftId)}`,
      body,
    );
  },

  async dismissDraft(draftId: string): Promise<RectificationDraft> {
    return api.post(
      `/birth-time-rectification/workspace/drafts/${encodeURIComponent(draftId)}/dismiss`,
    );
  },

  async applyProposal(
    proposalId: string,
    payload?: Record<string, unknown> | null,
    idempotencyKey?: string,
  ): Promise<ProposalDecisionResponse> {
    return api.post(
      `/birth-time-rectification/workspace/proposals/${encodeURIComponent(proposalId)}/apply`,
      payload ? { payload } : {},
      idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined,
    );
  },

  async rejectProposal(proposalId: string, decisionNote?: string): Promise<ProposalDecisionResponse> {
    return api.post(
      `/birth-time-rectification/workspace/proposals/${encodeURIComponent(proposalId)}/reject`,
      decisionNote ? { decision_note: decisionNote } : {},
    );
  },

  async clearConversation(): Promise<{
    deleted_messages: number;
    chat_id: string | null;
    revision: number;
    workspace: RectificationWorkspace;
  }> {
    return api.post('/birth-time-rectification/workspace/conversation/clear');
  },

  async exportConversation(): Promise<Blob> {
    const token = localStorage.getItem('auth_token');
    const response = await fetch(
      `${API_BASE_URL}/birth-time-rectification/workspace/conversation/export`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );
    if (!response.ok) {
      throw new Error(`Export failed: ${response.status}`);
    }
    return response.blob();
  },

  async toggleRag(mode: RagToggleMode): Promise<RectificationWorkspace> {
    return api.post('/birth-time-rectification/workspace/rag', { mode });
  },

  async listChatMessages(chatId: string, limit = 100): Promise<ChatHistoryMessage[]> {
    const payload = await api.get<{
      messages?: ChatHistoryMessage[];
      items?: ChatHistoryMessage[];
    }>(`/ai/chats/${encodeURIComponent(chatId)}/messages`, {
      params: { limit },
    });
    if (Array.isArray(payload?.messages)) return payload.messages;
    if (Array.isArray(payload?.items)) return payload.items;
    return Array.isArray(payload) ? (payload as ChatHistoryMessage[]) : [];
  },
};
