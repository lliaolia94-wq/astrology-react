import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { featureFlags } from '../../utils/featureFlags';
import { getAstroStatus, type AstroStatusResponse } from '../../services/astroStatusService';
import {
  birthTimeRectificationService,
  type PendingRectificationChatRequest,
  type RectificationAnchor,
  type RectificationJudgeOption,
  type RectificationRun,
  type RectificationWorkspace,
  type SearchMode,
  type SlackDays,
} from '../../services/birthTimeRectificationService';
import {
  canCancelRectificationRun,
  getRectificationGate,
  shouldPollRectificationRun,
} from '../../features/birth-time-rectification/rectificationState';
import { RectificationConversationPanel } from '../../features/birth-time-rectification/RectificationConversationPanel';
import { RectificationWizard } from '../../features/birth-time-rectification/RectificationWizard';
import { packRectificationOptions } from '../../features/birth-time-rectification/rectificationOptions';
import { useRectificationChat } from '../../features/birth-time-rectification/useRectificationChat';
import './BirthTimeRectificationScreen.css';

const RUN_POLL_INTERVAL_MS = 3000;
const SLACK_OPTIONS: SlackDays[] = [1, 3, 5];
const VIEW_MODE_KEY = 'rectification_view_mode';
const MOBILE_TABS_QUERY = '(max-width: 900px)';
const CHART_IMPACT_QUESTION = 'Что изменится при выборе времени?';
const CHART_IMPACT_MESSAGE =
  'Сравни предложенные варианты времени и объясни, что конкретно изменится в моей натальной карте при выборе каждого из них.';
type ViewMode = 'wizard' | 'advanced';

type Scene = 'collect' | 'review' | 'ready' | 'waiting' | 'choose' | 'confirmed' | 'locked';

function toDateInputValue(raw: string | null | undefined): string {
  if (!raw) return '';
  return String(raw).slice(0, 10);
}

function humanizeRunError(error: unknown): string {
  const detail = error instanceof Error ? error.message : '';
  if (detail.includes('Daily full-run limit')) {
    return 'На сегодня исчерпан лимит полных расчётов. Попробуйте позже или обратитесь к администратору.';
  }
  if (detail.includes('An active rectification run already exists')) {
    return 'Расчёт уже выполняется. Дождитесь завершения текущего запуска.';
  }
  if (detail.includes('anchors_not_sufficient') || detail.includes('insufficient_labeled_anchors')) {
    return 'Сначала добавьте и разберите достаточно важных событий.';
  }
  if (detail.includes('reference_local_time required')) {
    return 'Укажите опорное время перед запуском расчёта.';
  }
  return detail || 'Не удалось запустить поиск времени';
}

function sceneFrom(
  workspace: RectificationWorkspace | null,
  run: RectificationRun | null,
): Scene {
  if (workspace?.locked_after_confirm) return 'locked';
  if (run?.confirmed_at) return 'confirmed';
  if (run && shouldPollRectificationRun(run.status)) return 'waiting';
  // After editing the board, leave the "choose" scene so enrich/recalc CTAs return.
  // Previous completed options stay visible separately when still on screen state.
  if (workspace && !workspace.sufficient) {
    if (workspace.anchors?.some((a) => a.review_summary)) return 'review';
    return 'collect';
  }
  if (run?.status === 'completed' && run.judge_result?.options?.length) return 'choose';
  if (workspace?.sufficient) return 'ready';
  if (workspace?.anchors?.some((a) => a.review_summary)) return 'review';
  return 'collect';
}

export const BirthTimeRectificationScreen: React.FC = () => {
  const navigate = useNavigate();
  const [astroStatus, setAstroStatus] = useState<AstroStatusResponse | null>(null);
  const [workspace, setWorkspace] = useState<RectificationWorkspace | null>(null);
  const [run, setRun] = useState<RectificationRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftExperience, setDraftExperience] = useState('');
  const [draftSlack, setDraftSlack] = useState<SlackDays>(1);
  const [assistantDraft, setAssistantDraft] = useState('');
  const [appearance, setAppearance] = useState('');
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [diaryRows, setDiaryRows] = useState<Array<{ event_id: number; event_date: string; title: string }>>([]);
  const [diaryTotal, setDiaryTotal] = useState(0);
  const [selectedDiary, setSelectedDiary] = useState<number[]>([]);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editExperience, setEditExperience] = useState('');
  const [editSlack, setEditSlack] = useState<SlackDays>(1);
  const [mobileTab, setMobileTab] = useState<'dialog' | 'board' | 'result'>('dialog');
  const [pendingChatRequest, setPendingChatRequest] =
    useState<PendingRectificationChatRequest | null>(null);
  const [chartImpactStreaming, setChartImpactStreaming] = useState(false);
  const [useMobileTabSemantics, setUseMobileTabSemantics] = useState(() =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_TABS_QUERY).matches
      : false,
  );
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      return saved === 'advanced' ? 'advanced' : 'wizard';
    } catch {
      return 'wizard';
    }
  });
  const pollRef = useRef<number | null>(null);
  const chartImpactBusyRef = useRef(false);
  const advancedDialogRef = useRef<HTMLDivElement | null>(null);
  const activeRunId = run?.id;
  const activeRunStatus = run?.status;
  const chatController = useRectificationChat({
    chatId: workspace?.chat_id,
    onWorkspacePatch: setWorkspace,
  });

  const setPersistedViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      /* ignore */
    }
  };

  const gate = useMemo(
    () =>
      getRectificationGate(featureFlags.birthTimeRectification, {
        profileComplete: Boolean(astroStatus?.profile_complete),
        inputsHash: astroStatus?.inputs_hash,
        rectificationAvailable: Boolean(astroStatus?.rectification_available),
      }),
    [astroStatus],
  );

  const scene = sceneFrom(workspace, run);
  const boardReadOnly = scene === 'locked' || scene === 'confirmed' || scene === 'waiting';

  const explainChartImpact = (runId: string) => {
    if (chartImpactBusyRef.current || pendingChatRequest || chartImpactStreaming) return;
    chartImpactBusyRef.current = true;
    setMobileTab('dialog');
    setPendingChatRequest({
      id: crypto.randomUUID(),
      text: CHART_IMPACT_MESSAGE,
      rectificationRunId: runId,
    });
  };

  const consumePendingChatRequest = (requestId: string) => {
    setPendingChatRequest((current) => (current?.id === requestId ? null : current));
  };

  const updateChatStreaming = useCallback((streaming: boolean) => {
    setChartImpactStreaming(streaming);
    if (!streaming) chartImpactBusyRef.current = false;
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia(MOBILE_TABS_QUERY);
    const sync = () => setUseMobileTabSemantics(mediaQuery.matches);
    sync();
    mediaQuery.addEventListener('change', sync);
    return () => mediaQuery.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!pendingChatRequest || viewMode !== 'advanced') return;
    window.setTimeout(() => advancedDialogRef.current?.focus(), 0);
  }, [pendingChatRequest, viewMode]);

  const refreshWorkspace = useCallback(async () => {
    const ws = await birthTimeRectificationService.getWorkspace();
    setWorkspace(ws);
    setAppearance(ws.appearance_text || '');
    return ws;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const status = await getAstroStatus();
        if (cancelled) return;
        setAstroStatus(status);
        if (featureFlags.birthTimeRectification) {
          const ws = await birthTimeRectificationService.getWorkspace();
          const latestRun = await birthTimeRectificationService.getLatestRun();
          if (!cancelled) {
            setWorkspace(ws);
            setAppearance(ws.appearance_text || '');
            setRun(latestRun);
          }
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Не удалось загрузить');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeRunId || !activeRunStatus || !shouldPollRectificationRun(activeRunStatus)) {
      if (pollRef.current) window.clearInterval(pollRef.current);
      pollRef.current = null;
      return;
    }
    pollRef.current = window.setInterval(async () => {
      try {
        const next = await birthTimeRectificationService.getRun(activeRunId);
        setRun(next);
      } catch {
        /* keep polling */
      }
    }, RUN_POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [activeRunId, activeRunStatus]);

  const onAddAnchor = async () => {
    if (!draftDate || !draftTitle.trim()) {
      setError('Нужны дата и заголовок');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ws = await birthTimeRectificationService.upsertAnchor({
        id: editingId || undefined,
        event_date: draftDate,
        date_slack_days: draftSlack,
        title: draftTitle.trim(),
        experience_text: draftExperience.trim() || null,
      });
      setWorkspace(ws);
      setEditingId(null);
      setDraftTitle('');
      setDraftExperience('');
      setDraftDate('');
      setDraftSlack(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить якорь');
    } finally {
      setBusy(false);
    }
  };

  const startWizardEditAnchor = (anchor: RectificationAnchor) => {
    if (boardReadOnly) return;
    setEditingId(anchor.id);
    setDraftDate(toDateInputValue(anchor.event_date));
    setDraftTitle(anchor.title);
    setDraftExperience(anchor.experience_text || '');
    setDraftSlack(anchor.date_slack_days);
    setError(null);
  };

  const cancelWizardEditAnchor = () => {
    setEditingId(null);
    setDraftTitle('');
    setDraftExperience('');
    setDraftDate('');
    setDraftSlack(1);
  };

  const onProposeFromAssistant = () => {
    const text = assistantDraft.trim();
    if (!text) return;
    setDraftTitle(text.slice(0, 120));
    setDraftExperience(text.length > 120 ? text : '');
    setAssistantDraft('');
  };

  const onEnrich = async () => {
    setBusy(true);
    setError(null);
    try {
      const ws = await birthTimeRectificationService.enrich();
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Разбор не удался');
    } finally {
      setBusy(false);
    }
  };

  const onStartRun = async () => {
    setBusy(true);
    setError(null);
    try {
      if (appearance !== (workspace?.appearance_text || '')) {
        await birthTimeRectificationService.updateWorkspace({ appearance_text: appearance });
      }
      const created = await birthTimeRectificationService.createRun(
        `atelier-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      );
      setRun(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(humanizeRunError(err));
    } finally {
      setBusy(false);
    }
  };

  const dismissPreviousResult = () => {
    setRun(null);
  };

  const onConfirm = async (option: RectificationJudgeOption) => {
    if (!run || !option.candidate_id || !astroStatus?.inputs_hash) return;
    let acknowledgeFar = false;
    if (option.requires_far_peak_ack) {
      const ok = window.confirm(
        'Этот вариант далеко от вашей опоры времени — это уже другая карта. Закрепить всё равно?',
      );
      if (!ok) return;
      acknowledgeFar = true;
    }
    setBusy(true);
    setError(null);
    setConfirmId(option.candidate_id);
    try {
      const result = await birthTimeRectificationService.confirmCandidate(
        run.id,
        option.candidate_id,
        astroStatus.inputs_hash,
        { acknowledgeFarFromPrior: acknowledgeFar },
      );
      setRun(result.run);
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось подтвердить время');
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
  };

  const onUpdateSearchMode = async (mode: SearchMode) => {
    setBusy(true);
    try {
      const body =
        mode === 'approximate'
          ? {
              time_trust_level: 'approximate' as const,
              search_mode: mode,
              reference_local_time:
                workspace?.reference_local_time ||
                (workspace?.profile_birth_time_trusted
                  ? workspace.profile_birth_time_hint
                  : null),
            }
          : { time_trust_level: 'unknown' as const, search_mode: mode };
      const ws = await birthTimeRectificationService.updateWorkspace(body);
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить режим');
    } finally {
      setBusy(false);
    }
  };

  const onSaveReference = async (value: string) => {
    setBusy(true);
    try {
      const ws = await birthTimeRectificationService.updateWorkspace({
        time_trust_level: workspace?.time_trust_level === 'certificate' ? 'certificate' : 'approximate',
        reference_local_time: value || null,
        search_mode: 'approximate',
      });
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить время');
    } finally {
      setBusy(false);
    }
  };

  const onSetTimeTrust = async (
    trust: 'unknown' | 'approximate' | 'certificate',
    extras?: { search_mode?: SearchMode; reference_local_time?: string | null },
  ) => {
    setBusy(true);
    setError(null);
    try {
      const body: {
        time_trust_level: typeof trust;
        search_mode: SearchMode;
        reference_local_time?: string | null;
      } = {
        time_trust_level: trust,
        search_mode:
          extras?.search_mode ||
          (trust === 'unknown' ? 'unknown_pm' : 'approximate'),
      };
      if (trust === 'unknown') {
        body.reference_local_time = null;
      } else {
        const ref =
          extras?.reference_local_time ||
          workspace?.reference_local_time ||
          (workspace?.profile_birth_time_trusted
            ? workspace.profile_birth_time_hint
            : null);
        // Draft trust is allowed without HH:MM; omit null so we don't clear a saved ref.
        if (ref) body.reference_local_time = ref;
      }
      const ws = await birthTimeRectificationService.updateWorkspace(body);
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить доверие ко времени');
    } finally {
      setBusy(false);
    }
  };

  const openDiary = async () => {
    setBusy(true);
    setError(null);
    try {
      const page = await birthTimeRectificationService.listAllDiaryEvents(100);
      setDiaryRows(page.events);
      setDiaryTotal(page.total);
      setSelectedDiary([]);
      setDiaryOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Дневник недоступен');
    } finally {
      setBusy(false);
    }
  };

  const importSelected = async () => {
    if (!selectedDiary.length) return;
    setBusy(true);
    try {
      const ws = await birthTimeRectificationService.importDiary(selectedDiary);
      setWorkspace(ws);
      setDiaryOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Импорт не удался');
    } finally {
      setBusy(false);
    }
  };

  const toggleExclude = async (anchor: RectificationAnchor) => {
    setBusy(true);
    try {
      const ws = await birthTimeRectificationService.upsertAnchor({
        id: anchor.id,
        event_date: anchor.event_date,
        date_slack_days: anchor.date_slack_days,
        title: anchor.title,
        experience_text: anchor.experience_text,
        excluded: !anchor.excluded,
      });
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить якорь');
    } finally {
      setBusy(false);
    }
  };

  const startEditAnchor = (anchor: RectificationAnchor) => {
    if (boardReadOnly) return;
    setEditingId(anchor.id);
    setEditDate(toDateInputValue(anchor.event_date));
    setEditTitle(anchor.title);
    setEditExperience(anchor.experience_text || '');
    setEditSlack(anchor.date_slack_days);
    setError(null);
  };

  const cancelEditAnchor = () => {
    setEditingId(null);
  };

  const saveEditAnchor = async () => {
    if (!editingId || !editDate || !editTitle.trim()) {
      setError('Нужны дата и заголовок');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ws = await birthTimeRectificationService.upsertAnchor({
        id: editingId,
        event_date: editDate,
        date_slack_days: editSlack,
        title: editTitle.trim(),
        experience_text: editExperience.trim() || null,
      });
      setWorkspace(ws);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить якорь');
    } finally {
      setBusy(false);
    }
  };

  const removeAnchor = async (anchorId: string) => {
    setBusy(true);
    try {
      if (editingId === anchorId) setEditingId(null);
      const ws = await birthTimeRectificationService.deleteAnchor(anchorId);
      setWorkspace(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="rectification-screen">
        <Loader2 className="rectification-screen__spin" size={28} />
      </div>
    );
  }

  if (gate.allowed === false) {
    const reason = gate.reason;
    const msg =
      reason === 'feature_disabled'
        ? 'Уточнение времени рождения сейчас недоступно.'
        : reason === 'profile_incomplete'
          ? 'Заполните данные рождения, прежде чем уточнять время.'
          : 'Уточнение времени рождения недоступно, пока готовится ваша карта.';
    return (
      <div className="rectification-screen">
        <button type="button" className="rectification-screen__back" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
        </button>
        <p className="rectification-screen__notice rectification-screen__notice--warning">{msg}</p>
      </div>
    );
  }

  const options = packRectificationOptions(run?.judge_result?.options ?? []);

  return (
    <div className="rectification-screen atelier">
      <header className="rectification-screen__header">
        <button type="button" className="rectification-screen__back" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <Typography variant="h2">Уточнение времени рождения</Typography>
          <p className="rectification-screen__subtitle">
            {viewMode === 'wizard'
              ? 'Пройдите шаги: события → разбор → расчёт → выбор времени.'
              : 'Доска событий — источник истины. Диалог предлагает изменения карточками.'}
          </p>
          {viewMode === 'advanced' && workspace ? (
            <p className="rectification-screen__subtitle">
              revision {workspace.revision ?? 1}
              {workspace.chat_id ? ` · chat ${workspace.chat_id.slice(0, 8)}…` : ''}
            </p>
          ) : null}
          <div className="rectification-wizard__mode-toggle">
            <button
              type="button"
              className={viewMode === 'wizard' ? 'is-active' : ''}
              onClick={() => setPersistedViewMode('wizard')}
            >
              Простой мастер
            </button>
            <button
              type="button"
              className={viewMode === 'advanced' ? 'is-active' : ''}
              onClick={() => setPersistedViewMode('advanced')}
            >
              Расширенный
            </button>
          </div>
        </div>
      </header>

      {error && <p className="rectification-screen__notice rectification-screen__notice--error">{error}</p>}

      {viewMode === 'wizard' ? (
        <RectificationWizard
          scene={scene}
          workspace={workspace}
          run={run}
          busy={busy}
          boardReadOnly={boardReadOnly}
          draftDate={draftDate}
          draftTitle={draftTitle}
          draftExperience={draftExperience}
          draftSlack={draftSlack}
          editingAnchorId={editingId}
          setDraftDate={setDraftDate}
          setDraftTitle={setDraftTitle}
          setDraftExperience={setDraftExperience}
          setDraftSlack={setDraftSlack}
          onAddAnchor={() => void onAddAnchor()}
          onEditAnchor={startWizardEditAnchor}
          onCancelAnchorEdit={cancelWizardEditAnchor}
          onEnrich={() => void onEnrich()}
          onStartRun={() => void onStartRun()}
          onConfirm={(option) => void onConfirm(option)}
          onOpenDiary={() => void openDiary()}
          onUpdateSearchMode={(mode) => void onUpdateSearchMode(mode)}
          onSaveReference={(value) => void onSaveReference(value)}
          onSetTimeTrust={(trust, extras) => void onSetTimeTrust(trust, extras)}
          onWorkspace={setWorkspace}
          onError={setError}
          confirmId={confirmId}
          onSwitchAdvanced={() => setPersistedViewMode('advanced')}
          onExplainChartImpact={explainChartImpact}
          pendingChatRequest={pendingChatRequest}
          chartImpactStreaming={chartImpactStreaming || Boolean(pendingChatRequest)}
          onPendingChatRequestConsumed={consumePendingChatRequest}
          onChatStreamingChange={updateChatStreaming}
          chatController={chatController}
        />
      ) : null}

      {viewMode === 'advanced' ? (
        <>
      <div className="atelier__mobile-tabs" role="tablist" aria-label="Разделы ректификации">
        {(
          [
            ['dialog', 'Диалог'],
            ['board', 'Доска'],
            ['result', 'Результат'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`rectification-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={mobileTab === id}
            aria-controls={`rectification-tabpanel-${id}`}
            className={
              mobileTab === id
                ? 'atelier__mobile-tab atelier__mobile-tab--active'
                : 'atelier__mobile-tab'
            }
            onClick={() => setMobileTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {(scene === 'locked' || scene === 'confirmed') && (
        <section className="rectification-card">
          <Typography variant="h3">Время уже закреплено</Typography>
          <p>
            После подтверждения новые правки доски и пересчёт закрыты. Диалог остаётся для
            объяснений.
          </p>
        </section>
      )}

      <div className="atelier__split">
        <div
          ref={advancedDialogRef}
          id="rectification-tabpanel-dialog"
          role={useMobileTabSemantics ? 'tabpanel' : 'region'}
          aria-labelledby={useMobileTabSemantics ? 'rectification-tab-dialog' : undefined}
          aria-label={useMobileTabSemantics ? undefined : 'Диалог'}
          aria-hidden={useMobileTabSemantics ? mobileTab !== 'dialog' : undefined}
          aria-live="polite"
          tabIndex={-1}
          className={
            mobileTab === 'dialog'
              ? 'atelier__pane atelier__pane--dialog atelier__pane--active'
              : 'atelier__pane atelier__pane--dialog'
          }
        >
          {workspace ? (
            <RectificationConversationPanel
              workspace={workspace}
              boardReadOnly={boardReadOnly}
              onWorkspace={setWorkspace}
              onError={setError}
              pendingChatRequest={pendingChatRequest}
              onPendingChatRequestConsumed={consumePendingChatRequest}
              onChatStreamingChange={updateChatStreaming}
              chatController={chatController}
            />
          ) : null}
        </div>

        <div
          id="rectification-tabpanel-board"
          role={useMobileTabSemantics ? 'tabpanel' : 'region'}
          aria-labelledby={useMobileTabSemantics ? 'rectification-tab-board' : undefined}
          aria-label={useMobileTabSemantics ? undefined : 'Доска'}
          aria-hidden={useMobileTabSemantics ? mobileTab !== 'board' : undefined}
          className={
            mobileTab === 'board'
              ? 'atelier__pane atelier__pane--board atelier__pane--active'
              : 'atelier__pane atelier__pane--board'
          }
        >
          <section className="rectification-card atelier__voice">
            <Typography variant="h3">Подсказки доски</Typography>
            <p>{workspace?.assistant_message || 'Соберите сильные повороты жизни на доске.'}</p>
            {(workspace?.missing_hints || []).length > 0 && (
              <ul className="atelier__hints">
                {workspace!.missing_hints.map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ul>
            )}
            {!boardReadOnly && (
            <div className="atelier__propose">
              <input
                value={assistantDraft}
                onChange={(e) => setAssistantDraft(e.target.value)}
                placeholder="Быстрый черновик якоря"
              />
              <button type="button" disabled={!assistantDraft.trim() || busy} onClick={onProposeFromAssistant}>
                В черновик
              </button>
            </div>
            )}
          </section>

          <section className="rectification-card">
            <Typography variant="h3">Опора времени</Typography>
            <div className="atelier__modes">
              {(
                [
                  ['approximate', 'Знаю примерно (±30 мин)'],
                  ['unknown_am', 'Неизвестно, до полудня'],
                  ['unknown_pm', 'Неизвестно, после полудня'],
                ] as Array<[SearchMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={workspace?.search_mode === mode ? 'is-active' : ''}
                  disabled={busy || boardReadOnly}
                  onClick={() => onUpdateSearchMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            {workspace?.search_mode === 'approximate' && (
              <label className="atelier__field">
                Опорное время
                <input
                  type="time"
                  defaultValue={workspace.reference_local_time || ''}
                  onBlur={(e) => onSaveReference(e.target.value)}
                  disabled={boardReadOnly}
                />
              </label>
            )}
          </section>

          <section className="rectification-card atelier__board">
            <div className="atelier__board-head">
              <Typography variant="h3">Доска якорей</Typography>
              {!boardReadOnly && (
                <button type="button" disabled={busy} onClick={openDiary}>
                  Из дневника
                </button>
              )}
            </div>

            {!boardReadOnly && (
            <div className="atelier__draft">
              <input type="date" value={draftDate} onChange={(e) => setDraftDate(e.target.value)} />
              <select
                value={draftSlack}
                onChange={(e) => setDraftSlack(Number(e.target.value) as SlackDays)}
              >
                {SLACK_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    ±{d} дн.
                  </option>
                ))}
              </select>
              <input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Заголовок"
              />
              <textarea
                value={draftExperience}
                onChange={(e) => setDraftExperience(e.target.value)}
                placeholder="Как переживалось — эмоции, масштаб, что изменилось"
                rows={2}
              />
              <button type="button" disabled={busy} onClick={onAddAnchor}>
                <Plus size={16} /> Добавить
              </button>
            </div>
            )}

            <p className="rectification-screen__subtitle">
              {boardReadOnly
                ? 'Сейчас доска только для просмотра.'
                : 'Чтобы поправить якорь — нажмите «Изменить». Фон обязателен только у метки «слабый».'}
            </p>

            <ul className="atelier__anchors">
              {(workspace?.anchors || []).map((anchor) => {
                const isEditing = editingId === anchor.id;
                // Only weak anchors need emotional background. Strong facts
                // (wedding, birth, move…) may stay without experience text.
                const needsBackground = !anchor.excluded && anchor.strength === 'weak';
                return (
                  <li
                    key={anchor.id}
                    className={[
                      'atelier__anchor',
                      anchor.excluded ? 'is-excluded' : '',
                      anchor.strength === 'weak' ? 'is-weak' : '',
                      anchor.strength === 'core' ? 'is-core' : '',
                      isEditing ? 'is-editing' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {isEditing ? (
                      <div className="atelier__edit">
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                        <select
                          value={editSlack}
                          onChange={(e) => setEditSlack(Number(e.target.value) as SlackDays)}
                        >
                          {SLACK_OPTIONS.map((d) => (
                            <option key={d} value={d}>
                              ±{d} дн.
                            </option>
                          ))}
                        </select>
                        <input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Заголовок"
                        />
                        <textarea
                          value={editExperience}
                          onChange={(e) => setEditExperience(e.target.value)}
                          placeholder="Как переживалось: что почувствовали, насколько сильно ударило/изменило жизнь"
                          rows={3}
                          autoFocus
                        />
                        <div className="atelier__anchor-actions">
                          <button
                            type="button"
                            className="atelier__primary"
                            disabled={busy}
                            onClick={saveEditAnchor}
                          >
                            Сохранить
                          </button>
                          <button type="button" disabled={busy} onClick={cancelEditAnchor}>
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="atelier__anchor-meta">
                          <strong>
                            {anchor.event_date} · ±{anchor.date_slack_days}
                          </strong>
                          <span>{anchor.title}</span>
                          {anchor.theme_label && <em>{anchor.theme_label}</em>}
                          {anchor.strength === 'weak' && <span className="badge">слабый</span>}
                          {anchor.strength === 'core' && (
                            <span className="badge badge--core">сильный</span>
                          )}
                        </div>
                        {anchor.review_summary && <p>{anchor.review_summary}</p>}
                        {anchor.experience_text ? (
                          <p className="atelier__experience">{anchor.experience_text}</p>
                        ) : (
                          <p className="atelier__experience atelier__experience--empty">
                            Фон не указан
                          </p>
                        )}
                        {needsBackground && (
                          <p className="atelier__need-bg">
                            Нужен фон — опишите, как это переживалось, или исключите якорь.
                          </p>
                        )}
                        {!boardReadOnly && (
                        <div className="atelier__anchor-actions">
                          <button
                            type="button"
                            className={needsBackground ? 'atelier__primary' : ''}
                            disabled={busy}
                            onClick={() => startEditAnchor(anchor)}
                          >
                            <Pencil size={14} /> Изменить
                          </button>
                          <button type="button" disabled={busy} onClick={() => toggleExclude(anchor)}>
                            {anchor.excluded ? 'Вернуть' : 'Исключить'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => removeAnchor(anchor.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {!boardReadOnly &&
            (scene === 'collect' ||
              scene === 'review' ||
              scene === 'ready' ||
              scene === 'choose') && (
            <section className="rectification-card atelier__actions">
              {(scene === 'choose' ||
                (run?.status === 'completed' && !workspace?.sufficient)) && (
                <p className="rectification-screen__notice rectification-screen__notice--info">
                  Доска изменилась или вы хотите новый прогон: сначала «Разобрать якоря», затем
                  «Искать время» ещё раз. Старый результат ниже можно не закреплять.
                </p>
              )}
              <button type="button" disabled={busy || !(workspace?.anchors?.length)} onClick={onEnrich}>
                {busy ? <Loader2 className="rectification-screen__spin" size={16} /> : null}
                Разобрать якоря
              </button>
              <button
                type="button"
                className="atelier__primary"
                disabled={busy || !workspace?.sufficient}
                onClick={onStartRun}
              >
                {run?.status === 'completed'
                  ? 'Пересчитать время по доске'
                  : 'Якорей достаточно — искать время'}
              </button>
              {run?.status === 'completed' && (
                <button type="button" disabled={busy} onClick={dismissPreviousResult}>
                  Скрыть прошлый результат
                </button>
              )}
              <p className="rectification-screen__subtitle">
                Полных расчётов сегодня: {workspace?.full_runs_today ?? 0}/
                {workspace?.daily_run_limit ?? 3}. Разбор не считается.
              </p>
            </section>
          )}

          <section className="rectification-card">
            <Typography variant="h3">Как меня обычно воспринимают</Typography>
            <textarea
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              rows={2}
              placeholder="Необязательно — поможет судье на финале"
              disabled={boardReadOnly}
            />
          </section>
        </div>

        <div
          id="rectification-tabpanel-result"
          role={useMobileTabSemantics ? 'tabpanel' : 'region'}
          aria-labelledby={useMobileTabSemantics ? 'rectification-tab-result' : undefined}
          aria-label={useMobileTabSemantics ? undefined : 'Результат'}
          aria-hidden={useMobileTabSemantics ? mobileTab !== 'result' : undefined}
          className={
            mobileTab === 'result'
              ? 'atelier__pane atelier__pane--result atelier__pane--active'
              : 'atelier__pane atelier__pane--result'
          }
        >
      {scene === 'waiting' && run && (
        <section className="rectification-card">
          <Loader2 className="rectification-screen__spin" size={22} />
          <p>Ищем минуту по вашим якорям… ({run.phase || run.status})</p>
          {canCancelRectificationRun(run.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  setRun(await birthTimeRectificationService.cancelRun(run.id));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Отменить
            </button>
          )}
        </section>
      )}

      {(scene === 'choose' ||
        scene === 'confirmed' ||
        scene === 'locked' ||
        ((run?.status === 'completed' || run?.status === 'stale') &&
          options.length > 0 &&
          (scene === 'collect' || scene === 'review' || scene === 'ready'))) && (
        <section
          className={[
            'rectification-card',
            'atelier__choices',
            scene === 'collect' || scene === 'review' || scene === 'ready'
              ? 'atelier__choices--stale'
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <Typography variant="h3">
            {scene === 'choose'
              ? 'Варианты времени'
              : scene === 'confirmed' || scene === 'locked'
                ? 'Закреплённые варианты времени'
                : 'Прошлый результат (доска уже другая)'}
          </Typography>
          <p>{run?.judge_result?.assistant_message}</p>
          {scene !== 'choose' && scene !== 'confirmed' && scene !== 'locked' && (
            <p className="rectification-screen__notice rectification-screen__notice--warning">
              Эти минуты считались по старой доске. После «Разобрать» и «Пересчитать» появится новый
              список — или скройте прошлый результат выше.
            </p>
          )}
          <ul>
            {options.map((option) => (
              <li key={`${option.rank}-${option.label}`}>
                <strong>{option.label}</strong>
                <p>{option.why}</p>
                {scene === 'choose' ? (
                  <button
                    type="button"
                    className="atelier__primary"
                    disabled={busy || !option.candidate_id}
                    onClick={() => onConfirm(option)}
                  >
                    {confirmId === option.candidate_id ? (
                      <Loader2 className="rectification-screen__spin" size={16} />
                    ) : (
                      'Закрепить в профиле'
                    )}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="atelier__primary atelier__primary--ghost"
            disabled={
              busy ||
              chartImpactStreaming ||
              Boolean(pendingChatRequest) ||
              !run?.id ||
              run.status === 'stale'
            }
            aria-controls="rectification-tabpanel-dialog"
            onClick={() => {
              if (run?.id) explainChartImpact(run.id);
            }}
          >
            {CHART_IMPACT_QUESTION}
          </button>
          {scene === 'choose' && (
            <p className="rectification-screen__notice rectification-screen__notice--warning">
              Подтверждение запишет время в профиль и пересчитает карту.
            </p>
          )}
        </section>
      )}

      {!run && scene !== 'waiting' ? (
        <section className="rectification-card">
          <Typography variant="h3">Результат</Typography>
          <p className="atelier__muted">Здесь появятся варианты времени после расчёта.</p>
        </section>
      ) : null}
        </div>
      </div>
        </>
      ) : null}

      {diaryOpen && (
        <div className="atelier__modal">
          <div className="atelier__modal-card">
            <Typography variant="h3">Импорт из дневника</Typography>
            <p className="rectification-screen__subtitle">
              Показано {diaryRows.length}
              {diaryTotal ? ` из ${diaryTotal}` : ''}
            </p>
            <ul>
              {diaryRows.map((row) => (
                <li key={row.event_id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedDiary.includes(row.event_id)}
                      onChange={(e) => {
                        setSelectedDiary((prev) =>
                          e.target.checked
                            ? [...prev, row.event_id]
                            : prev.filter((id) => id !== row.event_id),
                        );
                      }}
                    />
                    {row.event_date} — {row.title}
                  </label>
                </li>
              ))}
            </ul>
            <div className="atelier__modal-actions">
              <button type="button" onClick={() => setDiaryOpen(false)}>
                Закрыть
              </button>
              <button type="button" disabled={!selectedDiary.length || busy} onClick={importSelected}>
                Добавить на доску
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BirthTimeRectificationScreen;
