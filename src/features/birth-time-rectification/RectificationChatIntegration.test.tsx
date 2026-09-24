import { StrictMode, useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  birthTimeRectificationService,
  type PendingRectificationChatRequest,
  type RectificationWorkspace,
} from '../../services/birthTimeRectificationService';
import { RectificationConversationPanel } from './RectificationConversationPanel';
import { useRectificationChat } from './useRectificationChat';

vi.mock('../../services/birthTimeRectificationService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../services/birthTimeRectificationService')>();
  return {
    ...actual,
    birthTimeRectificationService: {
      ...actual.birthTimeRectificationService,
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

const pending: PendingRectificationChatRequest = {
  id: 'request-1',
  text: QUESTION,
  rectificationRunId: 'run-1',
};

function Harness({ request = pending }: { request?: PendingRectificationChatRequest }) {
  const [mode, setMode] = useState<'wizard' | 'advanced'>('wizard');
  const chatController = useRectificationChat({ chatId: workspace.chat_id });
  return (
    <>
      <button type="button" onClick={() => setMode((value) => (value === 'wizard' ? 'advanced' : 'wizard'))}>
        Сменить режим
      </button>
      <div key={mode}>
        <RectificationConversationPanel
          workspace={workspace}
          boardReadOnly={false}
          onWorkspace={vi.fn()}
          onError={vi.fn()}
          pendingChatRequest={request}
          onPendingChatRequestConsumed={vi.fn()}
          onChatStreamingChange={vi.fn()}
          chatController={chatController}
        />
      </div>
    </>
  );
}

describe('hoisted rectification chat controller', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    localStorage.setItem('auth_token', 'token');
    vi.mocked(birthTimeRectificationService.listChatMessages).mockClear();
  });

  it('keeps one in-flight request across StrictMode and a physical panel remount', async () => {
    let closeStream!: () => void;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          new ReadableStream({
            start(controller) {
              closeStream = () => controller.close();
            },
          }),
          { status: 200 },
        ),
      ),
    );
    render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Сменить режим' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(fetch).toHaveBeenCalledTimes(1);

    act(() => closeStream());
  });

  it('retries the exact failed chart-impact request from the error action', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response('', { status: 500 }))
        .mockResolvedValueOnce(
          new Response('data: {"content":"Готово","is_finished":true}\n\n', {
            status: 200,
          }),
        ),
    );
    render(<Harness request={{ ...pending, id: 'retry-request' }} />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Не удалось сравнить варианты. Попробуйте ещё раз.',
    );
    const retry = await screen.findByRole('button', { name: 'Повторить' });
    await user.click(retry);

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    const retryBody = JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string);
    expect(retryBody).toMatchObject({
      message: QUESTION,
      rectification_run_id: 'run-1',
    });
  });
});
