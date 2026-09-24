import React, { useEffect, useState } from 'react';
import {
  birthTimeRectificationService,
  type PendingRectificationChatRequest,
  type RectificationDraft,
  type RectificationProposal,
  type RectificationWorkspace,
  type RagToggleMode,
  type SlackDays,
} from '../../services/birthTimeRectificationService';
import type { RectificationChatController } from './useRectificationChat';

type Props = {
  workspace: RectificationWorkspace;
  boardReadOnly: boolean;
  onWorkspace: (ws: RectificationWorkspace) => void;
  onError: (message: string) => void;
  pendingChatRequest?: PendingRectificationChatRequest | null;
  onPendingChatRequestConsumed?: (requestId: string) => void;
  onChatStreamingChange?: (streaming: boolean) => void;
  chatController: RectificationChatController;
};

function proposalTitle(kind: string): string {
  switch (kind) {
    case 'anchor_add':
      return 'Добавить событие на доску';
    case 'anchor_edit':
      return 'Изменить событие';
    case 'anchor_exclude':
      return 'Исключить событие из расчёта';
    case 'anchor_delete':
      return 'Удалить событие';
    case 'anchor_merge':
      return 'Объединить события';
    case 'anchor_import':
      return 'Импорт из дневника';
    case 'summary_correction':
      return 'Обновить резюме';
    case 'enrich':
      return 'Разобрать события';
    case 'full_run':
      return 'Пересчитать время';
    default:
      return 'Действие ассистента';
  }
}

function proposalSummary(proposal: RectificationProposal): string {
  const payload = proposal.payload || {};
  switch (proposal.kind) {
    case 'anchor_add':
      return [
        payload.title ? `«${String(payload.title)}»` : 'событие',
        payload.event_date ? `дата ${String(payload.event_date).slice(0, 10)}` : null,
        payload.date_slack_days ? `точность ±${payload.date_slack_days} дн.` : null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'anchor_edit':
      return [
        payload.title ? `«${String(payload.title)}»` : 'событие',
        payload.event_date ? `новая дата ${String(payload.event_date).slice(0, 10)}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'anchor_exclude':
    case 'anchor_delete':
      return payload.anchor_id
        ? 'Изменит уже добавленное событие на доске.'
        : 'Изменит доску событий.';
    case 'enrich':
      return 'Ассистент разметит сильные и слабые события перед расчётом.';
    case 'full_run':
      return 'Запустит новый поиск подходящей минуты по текущей доске.';
    case 'summary_correction':
      return typeof payload.visible_summary === 'string'
        ? payload.visible_summary.slice(0, 180)
        : 'Обновит краткое резюме диалога.';
    default:
      return 'Подтвердите действие, если оно вам подходит, или отклоните.';
  }
}

function draftSlack(draft: RectificationDraft): SlackDays {
  const value = Number(draft.date_slack_days || 1);
  return value === 3 || value === 5 ? value : 1;
}

function draftDateSummary(draft: RectificationDraft): string {
  const normalized = draft.normalized_date ? String(draft.normalized_date).slice(0, 10) : '';
  if (draft.precision === 'day' && normalized) {
    return `Дата: ${normalized} (±${draftSlack(draft)} дн.)`;
  }
  if (draft.precision === 'year') {
    return `Известен только год: ${normalized.slice(0, 4) || draft.raw_date_phrase || 'не указан'}`;
  }
  if (draft.precision === 'month') {
    return `Известен только месяц: ${normalized.slice(0, 7) || draft.raw_date_phrase || 'не указан'}`;
  }
  if (draft.precision === 'range') {
    return `Известен период: ${draft.date_range_start || '—'} — ${draft.date_range_end || '—'}`;
  }
  return draft.raw_date_phrase
    ? `Дата пока неясна: «${draft.raw_date_phrase}»`
    : 'Дата пока неясна';
}

export const RectificationConversationPanel: React.FC<Props> = ({
  workspace,
  boardReadOnly,
  onWorkspace,
  onError,
  pendingChatRequest,
  onPendingChatRequestConsumed,
  onChatStreamingChange,
  chatController: chat,
}) => {
  const sendPendingRequest = chat.sendPendingRequest;
  const chatStreaming = chat.streaming;
  const [busyId, setBusyId] = useState<string | null>(null);
  const drafts = (workspace.drafts || []).filter(
    (d) => d.state === 'needs_clarify' || d.state === 'ready_for_proposal',
  );
  const proposals = (workspace.proposals || []).filter(
    (p) => p.status === 'pending' && p.base_revision === workspace.revision,
  );

  useEffect(() => {
    onChatStreamingChange?.(chatStreaming);
  }, [chatStreaming, onChatStreamingChange]);

  useEffect(() => {
    if (!pendingChatRequest) return;
    void sendPendingRequest(pendingChatRequest)
      .then((accepted) => {
        if (accepted) {
          onPendingChatRequestConsumed?.(pendingChatRequest.id);
        }
      })
      .catch(() => undefined);
  }, [
    chatStreaming,
    onPendingChatRequestConsumed,
    pendingChatRequest,
    sendPendingRequest,
  ]);

  const applyProposal = async (proposal: RectificationProposal) => {
    setBusyId(proposal.id);
    try {
      const result = await birthTimeRectificationService.applyProposal(
        proposal.id,
        null,
        crypto.randomUUID(),
      );
      onWorkspace(result.workspace);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      onError(
        detail.includes('stale_revision')
          ? 'Предложение устарело, потому что доска событий уже изменилась. Ассистент сформирует новое предложение по актуальным данным.'
          : detail.includes('locked after confirm')
            ? 'Время уже закреплено — доску событий больше нельзя менять.'
            : detail || 'Не удалось применить предложение',
      );
      const ws = await birthTimeRectificationService.getWorkspace();
      onWorkspace(ws);
    } finally {
      setBusyId(null);
    }
  };

  const rejectProposal = async (proposal: RectificationProposal) => {
    setBusyId(proposal.id);
    try {
      const result = await birthTimeRectificationService.rejectProposal(proposal.id);
      onWorkspace(result.workspace);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось отклонить');
    } finally {
      setBusyId(null);
    }
  };

  const dismissDraft = async (draft: RectificationDraft) => {
    setBusyId(draft.id);
    try {
      await birthTimeRectificationService.dismissDraft(draft.id);
      onWorkspace(await birthTimeRectificationService.getWorkspace());
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось скрыть черновик');
    } finally {
      setBusyId(null);
    }
  };

  const addDraftToBoard = async (draft: RectificationDraft) => {
    if (draft.precision !== 'day' || !draft.normalized_date) {
      onError(
        'Нельзя добавлять год или месяц как 1 января. Уточните точную дату либо добавьте событие вручную на вкладке «События» с честной точностью.',
      );
      return;
    }
    setBusyId(draft.id);
    try {
      await birthTimeRectificationService.upsertAnchor({
        event_date: String(draft.normalized_date).slice(0, 10),
        date_slack_days: draftSlack(draft),
        title: draft.title,
        experience_text: draft.experience_text || null,
      });
      await birthTimeRectificationService.updateDraft(draft.id, {
        state: 'promoted',
        user_confirmed_assessment: true,
      });
      onWorkspace(await birthTimeRectificationService.getWorkspace());
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось добавить событие на доску');
    } finally {
      setBusyId(null);
    }
  };

  const clearChat = async () => {
    if (!window.confirm('Очистить диалог? Доска событий сохранится.')) return;
    try {
      const result = await birthTimeRectificationService.clearConversation();
      onWorkspace(result.workspace);
      await chat.reload();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось очистить');
    }
  };

  const exportChat = async () => {
    try {
      const blob = await birthTimeRectificationService.exportConversation();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rectification-conversation.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось экспортировать');
    }
  };

  const toggleRag = async () => {
    try {
      let mode: RagToggleMode;
      if (!workspace.rag_enabled) {
        mode = 'enable';
      } else {
        const deleteExisting = window.confirm(
          'Выключить память диалога для ректификации?\nОК — удалить уже сохранённое.\nОтмена — оставить старое, но не обновлять дальше.',
        );
        mode = deleteExisting ? 'disable_delete_existing' : 'disable_keep_existing';
      }
      onWorkspace(await birthTimeRectificationService.toggleRag(mode));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось переключить память');
    }
  };

  return (
    <section className="atelier__conversation" aria-label="Диалог ректификации">
      <div className="atelier__conversation-toolbar">
        <strong>Диалог с ассистентом</strong>
        <div className="atelier__conversation-actions">
          <button type="button" className="atelier__btn atelier__btn--ghost" onClick={exportChat}>
            Экспорт
          </button>
          <button type="button" className="atelier__btn atelier__btn--ghost" onClick={clearChat}>
            Очистить
          </button>
          <button type="button" className="atelier__btn atelier__btn--ghost" onClick={toggleRag}>
            Память: {workspace.rag_enabled ? 'вкл' : 'выкл'}
          </button>
        </div>
      </div>

      {workspace.visible_summary ? (
        <div className="atelier__summary" aria-live="polite">
          <div className="atelier__summary-label">Кратко по диалогу</div>
          <p>{workspace.visible_summary}</p>
        </div>
      ) : null}

      {drafts.length > 0 ? (
        <div className="atelier__inbox" aria-label="Черновики из диалога">
          <div className="atelier__inbox-title">Черновики из диалога ({drafts.length})</div>
          <p className="atelier__muted">
            Ассистент заметил возможные события в переписке. Они ещё не на доске — добавьте нужные
            или скройте лишние.
          </p>
          {drafts.map((draft) => {
            const hasExactDate = draft.precision === 'day' && Boolean(draft.normalized_date);
            return (
              <article key={draft.id} className="atelier__inbox-card">
                <div>
                  <strong>{draft.title}</strong>
                  <div className="atelier__muted">{draftDateSummary(draft)}</div>
                  {draft.assistant_note ? <p>{draft.assistant_note}</p> : null}
                  {!hasExactDate ? (
                    <p className="atelier__muted">
                      Этот черновик нельзя перенести как точный день: система не будет подставлять
                      1 января вместо неизвестной даты. Уточните дату в диалоге.
                    </p>
                  ) : null}
                </div>
                {!boardReadOnly ? (
                  <div className="atelier__card-actions">
                    <button
                      type="button"
                      className="atelier__btn atelier__btn--primary"
                      disabled={busyId === draft.id || !hasExactDate}
                      onClick={() => void addDraftToBoard(draft)}
                    >
                      Добавить на доску
                    </button>
                    <button
                      type="button"
                      className="atelier__btn atelier__btn--ghost"
                      disabled={busyId === draft.id}
                      onClick={() => void dismissDraft(draft)}
                    >
                      Скрыть
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}

      {proposals.length > 0 ? (
        <div className="atelier__proposals" aria-label="Предложения ассистента">
          <div className="atelier__inbox-title">Предложения ассистента ({proposals.length})</div>
          <p className="atelier__muted">
            Это действия, которые ассистент предлагает сделать за вас. Подтвердите — и они
            применятся, или отклоните.
          </p>
          {proposals.map((proposal) => (
            <article key={proposal.id} className="atelier__proposal-card">
              <div>
                <strong>{proposalTitle(proposal.kind)}</strong>
                <p>{proposalSummary(proposal)}</p>
              </div>
              {!boardReadOnly || proposal.kind === 'summary_correction' ? (
                <div className="atelier__card-actions">
                  <button
                    type="button"
                    className="atelier__btn atelier__btn--primary"
                    disabled={busyId === proposal.id || boardReadOnly}
                    onClick={() => void applyProposal(proposal)}
                  >
                    Подтвердить
                  </button>
                  <button
                    type="button"
                    className="atelier__btn atelier__btn--ghost"
                    disabled={busyId === proposal.id}
                    onClick={() => void rejectProposal(proposal)}
                  >
                    Отклонить
                  </button>
                </div>
              ) : (
                <p className="atelier__muted">После закрепления времени доска больше не меняется.</p>
              )}
            </article>
          ))}
        </div>
      ) : null}

      <div className="atelier__chat-log" aria-live="polite">
        {chat.messages.length === 0 ? (
          <p className="atelier__muted">
            Напишите ассистенту о поворотах жизни — он предложит карточки для доски.
          </p>
        ) : (
          chat.messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === 'user' ? 'atelier__bubble atelier__bubble--user' : 'atelier__bubble'
              }
            >
              {m.content}
            </div>
          ))
        )}
      </div>

      {chat.error ? (
        <div className="atelier__error" role="alert">
          <span>{chat.error}</span>
          {chat.error.includes('Сессия истекла') ? (
            <button
              type="button"
              className="atelier__btn atelier__btn--ghost"
              onClick={() => {
                window.location.href = '/login';
              }}
            >
              Войти снова
            </button>
          ) : (
            <button
              type="button"
              className="atelier__btn atelier__btn--ghost"
              onClick={() => {
                void chat.retryFailed().then((retried) => {
                  if (!retried) void chat.reload();
                });
              }}
            >
              Повторить
            </button>
          )}
        </div>
      ) : null}

      <div className="atelier__composer">
        <textarea
          value={chat.input}
          onChange={(e) => chat.setInput(e.target.value)}
          rows={3}
          placeholder={
            boardReadOnly
              ? 'Можно уточнять результаты, но доска уже закреплена…'
              : 'Например: в мае 2015 развелись родители…'
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void chat.send();
            }
          }}
        />
        <button
          type="button"
          className="atelier__btn atelier__btn--primary"
          disabled={chat.streaming || !chat.input.trim() || !workspace.chat_id}
          onClick={() => void chat.send()}
        >
          {chat.streaming ? 'Печатает…' : 'Отправить'}
        </button>
      </div>
    </section>
  );
};
