import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { birthTimeRectificationService } from '../../services/birthTimeRectificationService';
import { useRectificationChat } from './useRectificationChat';

vi.mock('../../services/birthTimeRectificationService', () => ({
  birthTimeRectificationService: {
    listChatMessages: vi.fn().mockResolvedValue([]),
  },
}));

const EXPECTED_QUESTION =
  'Сравни предложенные варианты времени и объясни, что конкретно изменится в моей натальной карте при выборе каждого из них.';

describe('useRectificationChat', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.mocked(birthTimeRectificationService.listChatMessages).mockReset();
    vi.mocked(birthTimeRectificationService.listChatMessages).mockResolvedValue([]);
    localStorage.setItem('auth_token', 'token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('data: {"content":"Ответ","is_finished":true}\n\n', {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      ),
    );
  });

  it('sends chart-impact metadata without exposing it in the optimistic bubble', async () => {
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalledWith('chat-1', 200),
    );
    await act(async () => {
      await Promise.resolve();
    });

    let accepted = false;
    await act(async () => {
      accepted = await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });

    expect(accepted).toBe(true);
    expect(fetch).toHaveBeenCalledOnce();
    const fetchInit = vi.mocked(fetch).mock.calls[0][1]!;
    expect(JSON.parse(fetchInit.body as string)).toEqual({
      message: EXPECTED_QUESTION,
      chat_id: 'chat-1',
      stream: true,
      rectification_run_id: 'run-1',
    });
    await waitFor(() => expect(result.current.messages[0]?.content).toBe(EXPECTED_QUESTION));
    expect(result.current.messages[0].content).not.toContain('rectification_run_id');
  });

  it('keeps an existing composer draft during a programmatic send', async () => {
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    act(() => result.current.setInput('Мой незаконченный вопрос'));
    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });

    expect(result.current.input).toBe('Мой незаконченный вопрос');
  });

  it('clears the composer only for an ordinary composer send', async () => {
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    act(() => result.current.setInput('Обычный вопрос'));
    await act(async () => {
      await result.current.send();
    });

    expect(result.current.input).toBe('');
  });

  it('preserves an optimistic message when history resolves after auto-send', async () => {
    let resolveHistory!: (
      messages: Array<{ id: string; role: string; content: string }>,
    ) => void;
    vi.mocked(birthTimeRectificationService.listChatMessages).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveHistory = resolve;
      }),
    );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    expect(result.current.allMessages.some((message) => message.content === EXPECTED_QUESTION)).toBe(
      true,
    );

    await act(async () => {
      resolveHistory([{ id: 'history-1', role: 'assistant', content: 'История' }]);
      await Promise.resolve();
    });

    expect(result.current.allMessages.map((message) => message.content)).toContain(
      EXPECTED_QUESTION,
    );
    expect(result.current.allMessages.map((message) => message.content)).toContain('История');
  });

  it('replaces optimistic turns when late history contains the same ordered content', async () => {
    let resolveHistory!: (
      messages: Array<{ id: string; role: string; content: string }>,
    ) => void;
    vi.mocked(birthTimeRectificationService.listChatMessages).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveHistory = resolve;
      }),
    );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    await waitFor(() =>
      expect(result.current.allMessages.map((message) => message.content)).toContain('Ответ'),
    );

    await act(async () => {
      resolveHistory([
        { id: 'persisted-user', role: 'user', content: EXPECTED_QUESTION },
        { id: 'persisted-ai', role: 'assistant', content: 'Ответ' },
      ]);
      await Promise.resolve();
    });

    expect(result.current.allMessages).toEqual([
      { id: 'persisted-user', role: 'user', content: EXPECTED_QUESTION },
      { id: 'persisted-ai', role: 'assistant', content: 'Ответ' },
    ]);
  });

  it('does not duplicate persisted turns when history is reloaded after streaming', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        'data: {"content":"Ответ","is_finished":true,"message_id":"persisted-ai"}\n\n',
        { status: 200 },
      ),
    );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    await waitFor(() =>
      expect(result.current.allMessages.map((message) => message.content)).toContain('Ответ'),
    );
    vi.mocked(birthTimeRectificationService.listChatMessages).mockResolvedValueOnce([
      { id: 'persisted-user', role: 'user', content: EXPECTED_QUESTION },
      { id: 'persisted-ai', role: 'assistant', content: 'Ответ сервера' },
    ]);

    await act(async () => {
      await result.current.reload();
    });

    expect(result.current.allMessages).toEqual([
      { id: 'persisted-user', role: 'user', content: EXPECTED_QUESTION },
      { id: 'persisted-ai', role: 'assistant', content: 'Ответ сервера' },
    ]);
  });

  it('retries the failed request with its original metadata', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(
        new Response('data: {"content":"Ответ","is_finished":true}\n\n', {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    await waitFor(() => expect(result.current.error).not.toBeNull());

    await act(async () => {
      await result.current.retryFailed();
    });

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string)).toMatchObject({
      message: EXPECTED_QUESTION,
      rectification_run_id: 'run-1',
    });
  });

  it('turns a successful HTTP terminal chart-impact error into a retryable failure', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          'data: {"content":"","is_finished":true,"error":"rectification_chart_impact_unavailable"}\n\n',
          {
            status: 200,
            headers: { 'Content-Type': 'text/event-stream' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response('data: {"content":"Ответ","is_finished":true}\n\n', {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    await waitFor(() =>
      expect(result.current.error).toBe('Не удалось сравнить варианты. Попробуйте ещё раз.'),
    );
    expect(result.current.allMessages.at(-1)?.content).toBe(
      'Не удалось сравнить варианты. Попробуйте ещё раз.',
    );
    expect(result.current.allMessages.map((message) => message.content)).not.toContain(
      'Ответ пустой. Напишите ещё раз или переформулируйте.',
    );

    await act(async () => {
      await result.current.retryFailed();
    });

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string)).toMatchObject({
      message: EXPECTED_QUESTION,
      rectification_run_id: 'run-1',
    });
  });

  it('reconciles the later retry turn without duplicating it after reload', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(
        new Response(
          'data: {"content":"Ответ","is_finished":true,"message_id":"persisted-retry-ai"}\n\n',
          { status: 200 },
        ),
      );
    const { result } = renderHook(() => useRectificationChat({ chatId: 'chat-1' }));
    await waitFor(() =>
      expect(birthTimeRectificationService.listChatMessages).toHaveBeenCalled(),
    );

    await act(async () => {
      await result.current.sendText(EXPECTED_QUESTION, {
        rectificationRunId: 'run-1',
      });
    });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    await act(async () => {
      await result.current.retryFailed();
    });
    await waitFor(() =>
      expect(result.current.allMessages.map((message) => message.content)).toContain('Ответ'),
    );
    vi.mocked(birthTimeRectificationService.listChatMessages).mockResolvedValueOnce([
      { id: 'persisted-failed-user', role: 'user', content: EXPECTED_QUESTION },
      { id: 'persisted-retry-user', role: 'user', content: EXPECTED_QUESTION },
      { id: 'persisted-retry-ai', role: 'assistant', content: 'Ответ сервера' },
    ]);

    await act(async () => {
      await result.current.reload();
    });

    expect(
      result.current.allMessages.filter(
        (message) => message.role === 'user' && message.content === EXPECTED_QUESTION,
      ),
    ).toHaveLength(2);
    expect(
      result.current.allMessages.filter((message) => message.id === 'persisted-failed-user'),
    ).toHaveLength(1);
    expect(
      result.current.allMessages.filter((message) => message.id === 'persisted-retry-user'),
    ).toHaveLength(1);
    expect(
      result.current.allMessages.filter((message) => message.id === 'persisted-retry-ai'),
    ).toHaveLength(1);
    expect(result.current.allMessages.map((message) => message.content)).toEqual([
      EXPECTED_QUESTION,
      'Не удалось сравнить варианты. Попробуйте ещё раз.',
      EXPECTED_QUESTION,
      'Ответ сервера',
    ]);
  });
});
