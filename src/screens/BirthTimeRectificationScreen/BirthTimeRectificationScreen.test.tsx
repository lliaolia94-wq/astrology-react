import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAstroStatus } from '../../services/astroStatusService';
import {
  birthTimeRectificationService,
  type RectificationRun,
  type RectificationWorkspace,
} from '../../services/birthTimeRectificationService';
import { BirthTimeRectificationScreen } from './BirthTimeRectificationScreen';

vi.mock('../../services/astroStatusService', () => ({
  getAstroStatus: vi.fn(),
}));

vi.mock('../../services/birthTimeRectificationService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../services/birthTimeRectificationService')>();
  return {
    ...actual,
    birthTimeRectificationService: {
      ...actual.birthTimeRectificationService,
      getWorkspace: vi.fn(),
      getLatestRun: vi.fn(),
      createRun: vi.fn(),
      listChatMessages: vi.fn().mockResolvedValue([]),
    },
  };
});

const QUESTION =
  'Сравни предложенные варианты времени и объясни, что конкретно изменится в моей натальной карте при выборе каждого из них.';

const workspace: RectificationWorkspace = {
  id: 'workspace-1',
  chat_id: 'chat-1',
  search_mode: 'unknown_pm',
  time_trust_level: 'unknown',
  reference_local_time: null,
  appearance_text: null,
  assistant_message: null,
  sufficient: true,
  missing_hints: [],
  anchors: [{ id: 'anchor-1', event_date: '2010-06-12', date_slack_days: 1, title: 'Событие', excluded: false }],
  updated_at: '2026-07-31T00:00:00Z',
  locked_after_confirm: false,
  full_runs_today: 1,
  daily_run_limit: 3,
};

const completedRun: RectificationRun = {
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
    assistant_message: 'Сравнение',
    source: 'judge',
    options: [
      {
        rank: 1,
        label: '10:15',
        candidate_id: 1,
        why: 'Первая гипотеза',
        explains_best: [],
      },
    ],
  },
};

describe('BirthTimeRectificationScreen advanced chart impact', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('rectification_view_mode', 'advanced');
    localStorage.setItem('auth_token', 'token');
    vi.mocked(getAstroStatus).mockResolvedValue({
      profile_complete: true,
      profile_complete_plus: true,
      pipeline_enabled: true,
      inputs_hash: 'inputs-1',
      input_readiness: {
        birth_place_resolved: true,
        birth_time_resolved: true,
        current_location_resolved: true,
        readiness_schema_version: 1,
      },
      pipeline_version: 2,
      partial_data_available: {
        natal: true,
        transits: true,
        daily_forecast: true,
        solar_returns: true,
      },
      capabilities: {},
      missing_features: [],
      rectification_available: true,
    });
    vi.mocked(birthTimeRectificationService.getWorkspace).mockResolvedValue(workspace);
    vi.mocked(birthTimeRectificationService.getLatestRun).mockResolvedValue(null);
    vi.mocked(birthTimeRectificationService.createRun).mockResolvedValue(completedRun);
    vi.mocked(birthTimeRectificationService.listChatMessages).mockResolvedValue([]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('data: {"content":"Ответ","is_finished":true}\n\n', { status: 200 }),
      ),
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not hide desktop panes with mobile-only tab semantics', async () => {
    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await screen.findByRole('tablist', { name: 'Разделы ректификации' });
    for (const label of ['Диалог', 'Доска', 'Результат']) {
      const pane = screen.getByRole('region', { name: label });
      expect(pane.getAttribute('aria-hidden')).toBeNull();
      expect(pane.getAttribute('aria-labelledby')).toBeNull();
    }
    expect(screen.queryAllByRole('tabpanel', { hidden: true })).toHaveLength(0);
  });

  it('hides only inactive mobile tabpanels and keeps the active one accessible', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        media: '(max-width: 900px)',
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    );
    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await screen.findByRole('tablist', { name: 'Разделы ректификации' });
    const dialog = screen.getByRole('tabpanel', { name: 'Диалог' });
    expect(dialog.getAttribute('aria-hidden')).toBe('false');
    for (const [id, label] of [
      ['board', 'Доска'],
      ['result', 'Результат'],
    ]) {
      const pane = document.getElementById(`rectification-tabpanel-${id}`);
      expect(pane?.getAttribute('role')).toBe('tabpanel');
      expect(pane?.getAttribute('aria-labelledby')).toBe(`rectification-tab-${id}`);
      expect(pane?.getAttribute('aria-hidden')).toBe('true');
      expect(screen.queryByRole('tabpanel', { name: label })).toBeNull();
    }
  });

  it('selects the accessible Dialog tab and auto-sends the long question', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('tab', { name: 'Доска' }));
    await user.click(screen.getByRole('button', { name: 'Якорей достаточно — искать время' }));
    const resultTab = screen.getByRole('tab', { name: 'Результат' });
    await user.click(resultTab);
    expect(resultTab.getAttribute('aria-controls')).toBe('rectification-tabpanel-result');

    await user.click(
      await screen.findByRole('button', { name: 'Что изменится при выборе времени?' }),
    );

    const dialogTab = screen.getByRole('tab', { name: 'Диалог' });
    expect(dialogTab.getAttribute('aria-selected')).toBe('true');
    expect(dialogTab.getAttribute('aria-controls')).toBe('rectification-tabpanel-dialog');
    expect(screen.getByRole('region', { name: 'Диалог' })).toBeTruthy();
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string).message).toBe(QUESTION);
  });

  it('keeps confirmed advanced results readable without confirmation controls', async () => {
    const user = userEvent.setup();
    vi.mocked(birthTimeRectificationService.createRun).mockResolvedValue({
      ...completedRun,
      confirmed_at: '2026-07-31T01:00:00Z',
      confirmed_candidate_id: 1,
    });
    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('tab', { name: 'Доска' }));
    await user.click(screen.getByRole('button', { name: 'Якорей достаточно — искать время' }));
    await user.click(screen.getByRole('tab', { name: 'Результат' }));

    expect(
      await screen.findByRole('button', { name: 'Что изменится при выборе времени?' }),
    ).toBeTruthy();
    expect(screen.getByText('10:15')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Закрепить в профиле' })).toBeNull();
  });

  it('restores a confirmed locked result on a fresh mount', async () => {
    vi.mocked(birthTimeRectificationService.getWorkspace).mockResolvedValue({
      ...workspace,
      locked_after_confirm: true,
    });
    vi.mocked(birthTimeRectificationService.getLatestRun).mockResolvedValue({
      ...completedRun,
      confirmed_at: '2026-07-31T01:00:00Z',
      confirmed_candidate_id: 1,
    });

    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Время уже закреплено')).toBeTruthy();
    expect(screen.getByText('10:15')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Что изменится при выборе времени?' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Закрепить в профиле' })).toBeNull();
    expect(birthTimeRectificationService.createRun).not.toHaveBeenCalled();
  });

  it('packs legacy adjacent options in the advanced result view', async () => {
    vi.mocked(birthTimeRectificationService.getLatestRun).mockResolvedValue({
      ...completedRun,
      judge_result: {
        ...completedRun.judge_result!,
        options: [
          { ...completedRun.judge_result!.options[0], rank: 1, label: '10:15', candidate_id: 1 },
          { ...completedRun.judge_result!.options[0], rank: 2, label: '10:20', candidate_id: 2 },
          { ...completedRun.judge_result!.options[0], rank: 3, label: '10:22', candidate_id: 3 },
        ],
      },
    });

    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await screen.findByText('10:15');
    expect(screen.queryByText('10:20')).toBeNull();
    expect(screen.getByText('10:22')).toBeTruthy();
  });

  it('opens and focuses the wizard dialog from a real screen-owned click exactly once', async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    localStorage.setItem('rectification_view_mode', 'wizard');
    render(
      <MemoryRouter>
        <BirthTimeRectificationScreen />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: 'Пересчитать время' }));
    await user.click(
      await screen.findByRole('button', { name: 'Что изменится при выборе времени?' }),
    );

    const summary = screen.getByText('Дополнительно: диалог с ассистентом');
    await waitFor(() => expect(summary.closest('details')?.open).toBe(true));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(document.activeElement).toBe(summary);
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string).message).toBe(QUESTION);
  });
});
