import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  RectificationRun,
  RectificationWorkspace,
} from '../../services/birthTimeRectificationService';
import { RectificationConversationPanel } from './RectificationConversationPanel';
import { RectificationWizard } from './RectificationWizard';

const sendPendingRequest = vi.fn().mockResolvedValue(true);
const chatController = {
  messages: [],
  allMessages: [],
  input: '',
  setInput: vi.fn(),
  send: vi.fn(),
  sendText: vi.fn(),
  sendPendingRequest,
  retryFailed: vi.fn(),
  streaming: false,
  localQuery: '',
  setLocalQuery: vi.fn(),
  error: null,
  reload: vi.fn(),
};

const workspace: RectificationWorkspace = {
  id: 'workspace-1',
  chat_id: 'chat-1',
  search_mode: 'unknown_pm',
  reference_local_time: null,
  appearance_text: null,
  assistant_message: null,
  sufficient: true,
  missing_hints: [],
  anchors: [],
  updated_at: '2026-07-31T00:00:00Z',
  locked_after_confirm: false,
  full_runs_today: 1,
  daily_run_limit: 3,
};

const run: RectificationRun = {
  id: 'run-1',
  status: 'completed',
  schools: ['western'],
  reference_local_time: null,
  window_minutes: 720,
  step_minutes: 5,
  events: [],
  request_id: null,
  error_code: null,
  created_at: '2026-07-31T00:00:00Z',
  updated_at: '2026-07-31T00:00:00Z',
  cancel_requested_at: null,
  confirmed_candidate_id: null,
  confirmed_at: null,
  pipeline_version: 2,
  phase: 'completed',
  search_mode: 'unknown_pm',
  workspace_id: workspace.id,
  judge_result: {
    recommended_label: '10:15',
    assistant_message: null,
    source: 'judge',
    options: [
      {
        rank: 1,
        label: '10:15',
        candidate_id: 1,
        why: 'Первая гипотеза',
        explains_best: [],
      },
      {
        rank: 2,
        label: '14:40',
        candidate_id: 2,
        why: 'Вторая гипотеза',
        explains_best: [],
      },
    ],
  },
};

const baseWizardProps = {
  workspace,
  run,
  busy: false,
  boardReadOnly: false,
  draftDate: '',
  draftTitle: '',
  draftExperience: '',
  draftSlack: 1 as const,
  editingAnchorId: null,
  setDraftDate: vi.fn(),
  setDraftTitle: vi.fn(),
  setDraftExperience: vi.fn(),
  setDraftSlack: vi.fn(),
  onAddAnchor: vi.fn(),
  onEditAnchor: vi.fn(),
  onCancelAnchorEdit: vi.fn(),
  onEnrich: vi.fn(),
  onStartRun: vi.fn(),
  onConfirm: vi.fn(),
  onOpenDiary: vi.fn(),
  onUpdateSearchMode: vi.fn(),
  onSaveReference: vi.fn(),
  onSetTimeTrust: vi.fn(),
  onWorkspace: vi.fn(),
  onError: vi.fn(),
  confirmId: null,
  onSwitchAdvanced: vi.fn(),
  onExplainChartImpact: vi.fn(),
  pendingChatRequest: null,
  chartImpactStreaming: false,
  onPendingChatRequestConsumed: vi.fn(),
  onChatStreamingChange: vi.fn(),
  chatController,
};

describe('RectificationWizard chart impact action', () => {
  afterEach(cleanup);

  it('offers one global action for all displayed hypotheses', async () => {
    const user = userEvent.setup();
    const onExplainChartImpact = vi.fn();
    render(
      <RectificationWizard
        scene="choose"
        workspace={workspace}
        run={run}
        busy={false}
        boardReadOnly={false}
        draftDate=""
        draftTitle=""
        draftExperience=""
        draftSlack={1}
        editingAnchorId={null}
        setDraftDate={vi.fn()}
        setDraftTitle={vi.fn()}
        setDraftExperience={vi.fn()}
        setDraftSlack={vi.fn()}
        onAddAnchor={vi.fn()}
        onEditAnchor={vi.fn()}
        onCancelAnchorEdit={vi.fn()}
        onEnrich={vi.fn()}
        onStartRun={vi.fn()}
        onConfirm={vi.fn()}
        onOpenDiary={vi.fn()}
        onUpdateSearchMode={vi.fn()}
        onSaveReference={vi.fn()}
        onSetTimeTrust={vi.fn()}
        onWorkspace={vi.fn()}
        onError={vi.fn()}
        confirmId={null}
        onSwitchAdvanced={vi.fn()}
        onExplainChartImpact={onExplainChartImpact}
        pendingChatRequest={null}
        chartImpactStreaming={false}
        onPendingChatRequestConsumed={vi.fn()}
        onChatStreamingChange={vi.fn()}
        chatController={chatController}
      />,
    );

    const actions = screen.getAllByRole('button', {
      name: 'Что изменится при выборе времени?',
    });
    expect(actions).toHaveLength(1);
    await user.click(actions[0]);
    expect(onExplainChartImpact).toHaveBeenCalledWith(run.id);
  });

  it('consumes a pending request only once across rerenders', async () => {
    sendPendingRequest.mockClear();
    const onConsumed = vi.fn();
    const pending = {
      id: 'request-1',
      text:
        'Сравни предложенные варианты времени и объясни, что конкретно изменится в моей натальной карте при выборе каждого из них.',
      rectificationRunId: run.id,
    };
    const { rerender } = render(
      <RectificationConversationPanel
        workspace={workspace}
        boardReadOnly={false}
        onWorkspace={vi.fn()}
        onError={vi.fn()}
        pendingChatRequest={pending}
        onPendingChatRequestConsumed={onConsumed}
        onChatStreamingChange={vi.fn()}
        chatController={chatController}
      />,
    );

    await waitFor(() => expect(sendPendingRequest).toHaveBeenCalledTimes(1));
    expect(sendPendingRequest).toHaveBeenCalledWith(pending);
    await waitFor(() => expect(onConsumed).toHaveBeenCalledWith(pending.id));

    rerender(
      <RectificationConversationPanel
        workspace={workspace}
        boardReadOnly={false}
        onWorkspace={vi.fn()}
        onError={vi.fn()}
        pendingChatRequest={pending}
        onPendingChatRequestConsumed={onConsumed}
        onChatStreamingChange={vi.fn()}
        chatController={chatController}
      />,
    );
    expect(sendPendingRequest).toHaveBeenCalledTimes(1);
  });

  it('keeps completed result cards and chart-impact action visible after confirmation', () => {
    render(<RectificationWizard {...baseWizardProps} scene="confirmed" boardReadOnly />);

    expect(screen.getByRole('heading', { name: '10:15' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Что изменится при выборе времени?' }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Закрепить рекомендуемый вариант' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Выбрать этот вариант' })).toBeNull();
  });

  it('keeps locked_after_confirm results and action visible read-only', () => {
    render(
      <RectificationWizard
        {...baseWizardProps}
        scene="locked"
        workspace={{ ...workspace, locked_after_confirm: true }}
        boardReadOnly
      />,
    );

    expect(screen.getByRole('heading', { name: '10:15' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Что изменится при выборе времени?' }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Закрепить рекомендуемый вариант' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Выбрать этот вариант' })).toBeNull();
  });

  it('uses ordered five-minute packing for legacy adjacent options', () => {
    const legacyRun: RectificationRun = {
      ...run,
      judge_result: {
        ...run.judge_result!,
        options: [
          { ...run.judge_result!.options[0], rank: 1, label: '10:15', candidate_id: 1 },
          { ...run.judge_result!.options[0], rank: 2, label: '10:20', candidate_id: 2 },
          { ...run.judge_result!.options[0], rank: 3, label: '10:22', candidate_id: 3 },
        ],
      },
    };

    render(<RectificationWizard {...baseWizardProps} scene="choose" run={legacyRun} />);

    expect(screen.getByRole('heading', { name: '10:15' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '10:20' })).toBeNull();
    expect(screen.getByRole('heading', { name: '10:22' })).toBeTruthy();
  });

  it('disables chart impact for a stale restored run', () => {
    render(
      <RectificationWizard
        {...baseWizardProps}
        scene="choose"
        run={{ ...run, status: 'stale' }}
      />,
    );

    expect(
      (
        screen.getByRole('button', {
          name: 'Что изменится при выборе времени?',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('opens, scrolls, focuses, and auto-sends in the existing wizard dialog', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    sendPendingRequest.mockClear();
    const request = {
      id: 'focus-request',
      text:
        'Сравни предложенные варианты времени и объясни, что конкретно изменится в моей натальной карте при выборе каждого из них.',
      rectificationRunId: run.id,
    };

    render(
      <RectificationWizard
        {...baseWizardProps}
        scene="choose"
        pendingChatRequest={request}
      />,
    );

    const summary = screen.getByText('Дополнительно: диалог с ассистентом');
    await waitFor(() => expect(summary.closest('details')?.open).toBe(true));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(document.activeElement).toBe(summary);
    expect(sendPendingRequest).toHaveBeenCalledWith(request);
  });
});
