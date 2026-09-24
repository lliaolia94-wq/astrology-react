import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../../utils/apiBaseUrl';
import {
  birthTimeRectificationService,
  type PendingRectificationChatRequest,
  type RectificationWorkspace,
} from '../../services/birthTimeRectificationService';

export type RectChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

function samePersistedTurn(left: RectChatMessage, right: RectChatMessage): boolean {
  return left.id === right.id || (left.role === right.role && left.content === right.content);
}

function findOrderedHistoryMatches(
  history: RectChatMessage[],
  optimistic: RectChatMessage[],
): Array<{ historyIndex: number; optimisticIndex: number }> {
  const lengths = Array.from({ length: history.length + 1 }, () =>
    Array<number>(optimistic.length + 1).fill(0),
  );
  for (let historyIndex = history.length - 1; historyIndex >= 0; historyIndex -= 1) {
    for (
      let optimisticIndex = optimistic.length - 1;
      optimisticIndex >= 0;
      optimisticIndex -= 1
    ) {
      lengths[historyIndex][optimisticIndex] = samePersistedTurn(
        history[historyIndex],
        optimistic[optimisticIndex],
      )
        ? 1 + lengths[historyIndex + 1][optimisticIndex + 1]
        : Math.max(
            lengths[historyIndex + 1][optimisticIndex],
            lengths[historyIndex][optimisticIndex + 1],
          );
    }
  }

  const matches: Array<{ historyIndex: number; optimisticIndex: number }> = [];
  let historyIndex = 0;
  let optimisticIndex = 0;
  while (historyIndex < history.length && optimisticIndex < optimistic.length) {
    if (
      lengths[historyIndex][optimisticIndex + 1] ===
      lengths[historyIndex][optimisticIndex]
    ) {
      optimisticIndex += 1;
    } else if (
      samePersistedTurn(history[historyIndex], optimistic[optimisticIndex]) &&
      lengths[historyIndex][optimisticIndex] ===
        1 + lengths[historyIndex + 1][optimisticIndex + 1]
    ) {
      matches.push({ historyIndex, optimisticIndex });
      historyIndex += 1;
      optimisticIndex += 1;
    } else {
      historyIndex += 1;
    }
  }
  return matches;
}

function mergePersistedHistory(
  history: RectChatMessage[],
  optimistic: RectChatMessage[],
  matches: Array<{ historyIndex: number; optimisticIndex: number }>,
): RectChatMessage[] {
  if (matches.length === 0) return [...history, ...optimistic];
  const merged: RectChatMessage[] = [];
  let historyCursor = 0;
  let optimisticCursor = 0;
  for (const match of matches) {
    merged.push(
      ...history.slice(historyCursor, match.historyIndex),
      ...optimistic.slice(optimisticCursor, match.optimisticIndex),
      history[match.historyIndex],
    );
    historyCursor = match.historyIndex + 1;
    optimisticCursor = match.optimisticIndex + 1;
  }
  merged.push(
    ...history.slice(historyCursor),
    ...optimistic.slice(optimisticCursor),
  );
  return merged;
}

type Options = {
  chatId: string | null | undefined;
  onWorkspacePatch?: (ws: RectificationWorkspace) => void;
};

type RectificationChatMetadata = {
  rectificationRunId?: string;
};

type FailedRectificationChatRequest = {
  text: string;
  metadata?: RectificationChatMetadata;
};

function mapStreamError(err: unknown): string {
  if (!(err instanceof Error)) return 'Сервис временно недоступен. Попробуйте ещё раз.';
  if (err.name === 'AbortError') return '';
  const msg = err.message || '';
  if (
    msg.includes('HTTP 401') ||
    msg.includes('HTTP 403') ||
    msg.toLowerCase().includes('unauthorized') ||
    msg.includes('Нужна авторизация') ||
    msg.includes('Not authenticated')
  ) {
    return 'Сессия истекла — войдите снова';
  }
  if (msg.startsWith('HTTP 5') || msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return 'Сервис временно недоступен. Попробуйте ещё раз.';
  }
  if (msg.startsWith('HTTP ')) {
    return 'Не удалось получить ответ. Попробуйте ещё раз.';
  }
  return msg || 'Не удалось получить ответ. Попробуйте ещё раз.';
}

export function useRectificationChat({ chatId, onWorkspacePatch }: Options) {
  const [messages, setMessages] = useState<RectChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [localQuery, setLocalQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const accumulatedRef = useRef('');
  const streamingRef = useRef(false);
  const failedRequestRef = useRef<FailedRectificationChatRequest | null>(null);
  const handledRequestIdsRef = useRef(new Set<string>());
  const optimisticMessageIdsRef = useRef(new Set<string>());

  const loadHistory = useCallback(async () => {
    if (!chatId) {
      setMessages([]);
      return;
    }
    try {
      const rows = await birthTimeRectificationService.listChatMessages(chatId, 200);
      const history = rows
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: m.content || '',
        }));
      setMessages((current) => {
        const optimistic = current.filter(
          (message) =>
            optimisticMessageIdsRef.current.has(message.id) ||
            message.id.startsWith('local-user-') ||
            message.id.startsWith('local-ai-'),
        );
        const matches = findOrderedHistoryMatches(history, optimistic);
        matches.forEach(({ optimisticIndex }) => {
          const message = optimistic[optimisticIndex];
          optimisticMessageIdsRef.current.delete(message.id);
        });
        return mergePersistedHistory(history, optimistic, matches);
      });
    } catch (err) {
      setError(mapStreamError(err) || 'Не удалось загрузить историю');
    }
  }, [chatId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const sendText = useCallback(async (
    rawText: string,
    metadata?: RectificationChatMetadata,
  ): Promise<boolean> => {
    const text = rawText.trim();
    if (!text || !chatId || streamingRef.current) return false;
    streamingRef.current = true;
    setError(null);
    const userMsg: RectChatMessage = {
      id: `local-user-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const tempAiId = `local-ai-${Date.now()}`;
    optimisticMessageIdsRef.current.add(userMsg.id);
    optimisticMessageIdsRef.current.add(tempAiId);
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: tempAiId, role: 'assistant', content: '…' },
    ]);
    setStreaming(true);
    accumulatedRef.current = '';
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;

    void (async () => {
      try {
        const token = localStorage.getItem('auth_token');
        if (!token) {
          throw new Error('Нужна авторизация');
        }

        const response = await fetch(`${API_BASE_URL}/ai/chat/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: text,
            chat_id: chatId,
            stream: true,
            ...(metadata?.rectificationRunId
              ? { rectification_run_id: metadata.rectificationRunId }
              : {}),
          }),
          signal: abort.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const reader = response.body?.getReader();
        if (!reader) throw new Error('Stream unavailable');
        const decoder = new TextDecoder();
        let buffer = '';

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const dataStr = line.slice(6).trim();
            if (!dataStr || dataStr === '[DONE]') continue;
            let data: {
              content?: string;
              error?: unknown;
              is_finished?: boolean;
              message_id?: string;
              rectification_state?: unknown;
            };
            try {
              data = JSON.parse(dataStr);
            } catch {
              // ignore malformed chunk
              continue;
            }
            if (data.error) throw new Error(String(data.error));
            if (data.content) {
              accumulatedRef.current += data.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAiId ? { ...m, content: accumulatedRef.current || '…' } : m,
                ),
              );
            }
            if (data.is_finished) {
              const persistedAssistantId = data.message_id || tempAiId;
              if (persistedAssistantId !== tempAiId) {
                optimisticMessageIdsRef.current.delete(tempAiId);
                optimisticMessageIdsRef.current.add(persistedAssistantId);
              }
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === tempAiId
                      ? {
                          ...m,
                        id: persistedAssistantId,
                          content: accumulatedRef.current || m.content,
                        }
                      : m,
                  ),
                );
                if (data.rectification_state && onWorkspacePatch) {
                  const ws = await birthTimeRectificationService.getWorkspace();
                  onWorkspacePatch(ws);
                }
            }
          }
        }
        if (!accumulatedRef.current.trim()) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? { ...m, content: 'Ответ пустой. Напишите ещё раз или переформулируйте.' }
                : m,
            ),
          );
        }
        failedRequestRef.current = null;
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          failedRequestRef.current = { text, metadata };
          const mappedError = mapStreamError(err);
          const friendly =
            metadata?.rectificationRunId && mappedError !== 'Сессия истекла — войдите снова'
              ? 'Не удалось сравнить варианты. Попробуйте ещё раз.'
              : mappedError;
          setError(friendly);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? {
                    ...m,
                    content:
                      friendly === 'Сессия истекла — войдите снова'
                        ? 'Сессия истекла — войдите снова, затем отправьте сообщение ещё раз.'
                        : friendly,
                  }
                : m,
            ),
          );
          if (friendly === 'Сессия истекла — войдите снова') {
            try {
              window.dispatchEvent(
                new CustomEvent('astro:auth_required', {
                  detail: { endpoint: '/ai/chat/stream' },
                }),
              );
            } catch {
              // no-op
            }
          }
        }
      } finally {
        streamingRef.current = false;
        setStreaming(false);
      }
    })();
    return true;
  }, [chatId, onWorkspacePatch]);

  const send = useCallback(
    async () => {
      const accepted = await sendText(input, undefined);
      if (accepted) setInput('');
      return accepted;
    },
    [input, sendText],
  );

  const retryFailed = useCallback(async (): Promise<boolean> => {
    const failed = failedRequestRef.current;
    if (!failed) return false;
    return sendText(failed.text, failed.metadata);
  }, [sendText]);

  const sendPendingRequest = useCallback(
    async (request: PendingRectificationChatRequest): Promise<boolean> => {
      if (handledRequestIdsRef.current.has(request.id)) return false;
      handledRequestIdsRef.current.add(request.id);
      const accepted = await sendText(request.text, {
        rectificationRunId: request.rectificationRunId,
      });
      if (!accepted) handledRequestIdsRef.current.delete(request.id);
      return accepted;
    },
    [sendText],
  );

  const filtered = localQuery.trim()
    ? messages.filter((m) =>
        m.content.toLowerCase().includes(localQuery.trim().toLowerCase()),
      )
    : messages;

  return {
    messages: filtered,
    allMessages: messages,
    input,
    setInput,
    send,
    sendText,
    sendPendingRequest,
    retryFailed,
    streaming,
    localQuery,
    setLocalQuery,
    error,
    reload: loadHistory,
  };
}

export type RectificationChatController = ReturnType<typeof useRectificationChat>;
