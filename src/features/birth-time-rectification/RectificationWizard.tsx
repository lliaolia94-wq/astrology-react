import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { Typography } from '../../design-system/components';
import {
  type RectificationJudgeOption,
  type PendingRectificationChatRequest,
  type RectificationRun,
  type RectificationWorkspace,
  type SearchMode,
  type SlackDays,
  type TimeTrustLevel,
} from '../../services/birthTimeRectificationService';
import { RectificationConversationPanel } from './RectificationConversationPanel';
import { packRectificationOptions } from './rectificationOptions';
import type { RectificationChatController } from './useRectificationChat';

const SLACK_OPTIONS: SlackDays[] = [1, 3, 5];

const EXAMPLE_CHIPS = [
  'Свадьба — 12 июня 2010',
  'Переезд в другой город — осень 2015',
  'Рождение ребёнка — 3 марта 2018',
  'Развод родителей — 1990',
];

type WizardStep = 1 | 2 | 3 | 4;

const CATEGORY_LABELS: Record<string, string> = {
  career: 'карьера',
  finances: 'финансы',
  relationships: 'отношения',
  family: 'семья',
  home: 'дом / переезд',
  health: 'здоровье',
  spiritual: 'личные перемены',
};

function describeCoverage(categoryCounts: Record<string, number>) {
  const categories = Object.keys(categoryCounts);
  if (categories.length !== 1) return null;
  const current = CATEGORY_LABELS[categories[0]] || categories[0];
  return (
    `Сейчас расчёт опирается только на события категории «${current}». ` +
    'Для независимой проверки добавьте 1–2 события из отношений, семьи, переезда / дома или здоровья.'
  );
}

type Props = {
  scene: string;
  workspace: RectificationWorkspace | null;
  run: RectificationRun | null;
  busy: boolean;
  boardReadOnly: boolean;
  draftDate: string;
  draftTitle: string;
  draftExperience: string;
  draftSlack: SlackDays;
  editingAnchorId: string | null;
  setDraftDate: (v: string) => void;
  setDraftTitle: (v: string) => void;
  setDraftExperience: (v: string) => void;
  setDraftSlack: (v: SlackDays) => void;
  onAddAnchor: () => void;
  onEditAnchor: (anchor: import('../../services/birthTimeRectificationService').RectificationAnchor) => void;
  onCancelAnchorEdit: () => void;
  onEnrich: () => void;
  onStartRun: () => void;
  onConfirm: (option: RectificationJudgeOption) => void;
  onOpenDiary: () => void;
  onUpdateSearchMode: (mode: SearchMode) => void;
  onSaveReference: (value: string) => void;
  onSetTimeTrust: (
    trust: TimeTrustLevel,
    extras?: { search_mode?: SearchMode; reference_local_time?: string | null },
  ) => void;
  onWorkspace: (ws: RectificationWorkspace) => void;
  onError: (message: string) => void;
  confirmId: number | null;
  onSwitchAdvanced: () => void;
  onExplainChartImpact: (runId: string) => void;
  pendingChatRequest: PendingRectificationChatRequest | null;
  chartImpactStreaming: boolean;
  onPendingChatRequestConsumed: (requestId: string) => void;
  onChatStreamingChange: (streaming: boolean) => void;
  chatController: RectificationChatController;
};

/** Recommended furthest step from board/run state (not a hard lock). */
function suggestedStepFromScene(scene: string, workspace: RectificationWorkspace | null): WizardStep {
  if (scene === 'choose' || scene === 'confirmed' || scene === 'locked') return 4;
  if (scene === 'waiting') return 3;
  if (scene === 'ready' || workspace?.sufficient) return 3;
  if (scene === 'review') return 2;
  const active = (workspace?.anchors || []).filter((a) => !a.excluded);
  if (active.length >= 3) return 2;
  return 1;
}

function maxReachableStep(
  scene: string,
  workspace: RectificationWorkspace | null,
  hasOptions: boolean,
): WizardStep {
  if (scene === 'confirmed' || scene === 'locked') return 4;
  if (scene === 'choose' || hasOptions) return 4;
  if (scene === 'waiting' || scene === 'ready' || workspace?.sufficient) return 3;
  const active = (workspace?.anchors || []).filter((a) => !a.excluded);
  if (active.length >= 1 || scene === 'review') return 2;
  return 1;
}

export const RectificationWizard: React.FC<Props> = ({
  scene,
  workspace,
  run,
  busy,
  boardReadOnly,
  draftDate,
  draftTitle,
  draftExperience,
  draftSlack,
  editingAnchorId,
  setDraftDate,
  setDraftTitle,
  setDraftExperience,
  setDraftSlack,
  onAddAnchor,
  onEditAnchor,
  onCancelAnchorEdit,
  onEnrich,
  onStartRun,
  onConfirm,
  onOpenDiary,
  onUpdateSearchMode,
  onSaveReference,
  onSetTimeTrust,
  onWorkspace,
  onError,
  confirmId,
  onSwitchAdvanced,
  onExplainChartImpact,
  pendingChatRequest,
  chartImpactStreaming,
  onPendingChatRequestConsumed,
  onChatStreamingChange,
  chatController,
}) => {
  const [showMore, setShowMore] = useState(false);
  const [manualStep, setManualStep] = useState<WizardStep | null>(null);
  const chatDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const chatSummaryRef = useRef<HTMLElement | null>(null);

  const options = run?.judge_result?.options ?? [];
  const hasOptions = options.length > 0;
  const suggested = suggestedStepFromScene(scene, workspace);
  const maxReachable = maxReachableStep(scene, workspace, hasOptions);
  const step: WizardStep = manualStep ?? suggested;

  // When the pipeline advances (waiting / choose / locked), follow the system step.
  useEffect(() => {
    if (scene === 'waiting' || scene === 'choose' || scene === 'confirmed' || scene === 'locked') {
      setManualStep(null);
    }
  }, [scene]);

  // Keep manual step within what the user can still open.
  useEffect(() => {
    if (manualStep != null && manualStep > maxReachable) {
      setManualStep(null);
    }
  }, [manualStep, maxReachable]);

  useEffect(() => {
    if (!pendingChatRequest) return;
    setShowMore(true);
    window.setTimeout(() => {
      chatDetailsRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      chatSummaryRef.current?.focus();
    }, 0);
  }, [pendingChatRequest]);

  const activeAnchors = useMemo(
    () => (workspace?.anchors || []).filter((a) => !a.excluded),
    [workspace?.anchors],
  );
  const liveCoverageMessage = useMemo(() => {
    const categoryCounts = activeAnchors.reduce<Record<string, number>>((counts, anchor) => {
      if (anchor.category) counts[anchor.category] = (counts[anchor.category] || 0) + 1;
      return counts;
    }, {});
    return describeCoverage(categoryCounts);
  }, [activeAnchors]);
  const distinctOptions = packRectificationOptions(options);
  const primaryOption =
    distinctOptions.find((option) => option.is_primary_recommendation) || distinctOptions[0];
  const alternativeOptions = distinctOptions.filter((option) => option !== primaryOption);
  const maxEvidenceScore = Math.max(
    0,
    ...distinctOptions.map((option) => Number(option.evidence_score || 0)),
  );
  const evidenceCoverage = run?.judge_result?.evidence_coverage;
  const decisionCoverageMessage = evidenceCoverage?.needs_diversity_warning
    ? evidenceCoverage.message
    : liveCoverageMessage;
  const supportingEvents = (option: RectificationJudgeOption) =>
    Array.from(
      new Map(
        option.explains_best
          .map((eventRef) =>
            (workspace?.anchors || []).find((anchor) => anchor.id === String(eventRef)),
          )
          .filter((anchor): anchor is NonNullable<typeof anchor> => Boolean(anchor))
          .map((anchor) => [anchor.id, anchor]),
      ).values(),
    );
  const renderSupportingEvents = (option: RectificationJudgeOption) => {
    const events = supportingEvents(option);
    if (events.length === 0) {
      return (
        <p className="atelier__muted">
          Для этого ранее выполненного расчёта список событий не сохранён. Пересчитайте, чтобы
          увидеть конкретные совпадения.
        </p>
      );
    }
    const firstEvents = events.slice(0, 4);
    const remaining = events.slice(4);
    const relativeStrength =
      maxEvidenceScore > 0
        ? Math.round((Number(option.evidence_score || 0) / maxEvidenceScore) * 100)
        : null;
    return (
      <>
        <div className="rectification-wizard__evidence-summary">
          <span>Событий с вкладом: {events.length}</span>
          {relativeStrength != null ? (
            <span>
              Сравнительная сила: <strong>{relativeStrength}%</strong> от лидера
            </span>
          ) : null}
        </div>
        <ul className="rectification-wizard__evidence-list">
          {firstEvents.map((anchor) => (
            <li key={anchor.id}>
              <strong>{anchor.event_date.slice(0, 10)}</strong> — {anchor.title}
            </li>
          ))}
        </ul>
        {remaining.length > 0 ? (
          <details className="rectification-wizard__evidence-more">
            <summary>Показать ещё {remaining.length}</summary>
            <ul className="rectification-wizard__evidence-list">
              {remaining.map((anchor) => (
                <li key={anchor.id}>
                  <strong>{anchor.event_date.slice(0, 10)}</strong> — {anchor.title}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </>
    );
  };

  const lockedFlow = scene === 'confirmed' || scene === 'locked';
  const waiting = scene === 'waiting';

  const goTo = (target: WizardStep) => {
    if (lockedFlow || waiting) return;
    if (target > maxReachable) return;
    setManualStep(target);
  };

  const steps = [
    { id: 1 as const, label: 'События' },
    { id: 2 as const, label: 'Разбор' },
    { id: 3 as const, label: 'Расчёт' },
    { id: 4 as const, label: 'Выбор' },
  ];

  const navRow = (current: WizardStep) => (
    <div className="rectification-wizard__nav">
      {current > 1 ? (
        <button
          type="button"
          className="atelier__btn atelier__btn--ghost"
          disabled={busy || waiting || lockedFlow}
          onClick={() => goTo((current - 1) as WizardStep)}
        >
          ← Назад
        </button>
      ) : (
        <span />
      )}
      {current < 4 && current < maxReachable ? (
        <button
          type="button"
          className="atelier__btn atelier__btn--ghost"
          disabled={busy || waiting || lockedFlow}
          onClick={() => goTo((current + 1) as WizardStep)}
        >
          Далее →
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="rectification-wizard">
      <ol className="rectification-wizard__steps" aria-label="Шаги уточнения времени">
        {steps.map((s) => {
          const clickable = !lockedFlow && !waiting && s.id <= maxReachable;
          const isCurrent = !waiting && step === s.id;
          const isDone = step > s.id || lockedFlow || (waiting && s.id < 3);
          return (
            <li key={s.id}>
              <button
                type="button"
                className={[
                  'rectification-wizard__step',
                  isCurrent || (waiting && s.id === 3) ? 'is-current' : '',
                  isDone ? 'is-done' : '',
                  clickable ? 'is-clickable' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={!clickable}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => goTo(s.id)}
              >
                <span className="rectification-wizard__step-num">{s.id}</span>
                <span>{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {lockedFlow && (
        <section className="rectification-card">
          <Typography variant="h3">Время закреплено</Typography>
          <p>
            Новые правки доски закрыты. Если нужно объяснить результат — откройте диалог в
            расширенном режиме.
          </p>
          <button type="button" className="atelier__btn atelier__btn--ghost" onClick={onSwitchAdvanced}>
            Открыть расширенный режим
          </button>
        </section>
      )}

      {waiting && run && (
        <section className="rectification-card rectification-wizard__hero">
          <Loader2 className="rectification-screen__spin" size={28} />
          <Typography variant="h3">Ищем подходящую минуту…</Typography>
          <p className="atelier__muted">Это может занять несколько минут. Не закрывайте страницу.</p>
          <p className="atelier__muted">Статус: {run.phase || run.status}</p>
        </section>
      )}

      {!waiting && !lockedFlow && step === 1 && (
        <section className="rectification-card rectification-wizard__hero">
          <Typography variant="h3">Шаг 1. Добавьте 3–5 важных событий</Typography>
          <p>
            Нам нужны повороты жизни с примерно известной датой: свадьба, переезд, рождение ребёнка,
            развод, смена работы. Чем ярче событие — тем лучше.
          </p>
          <p className="rectification-screen__subtitle">
            Сейчас на доске: <strong>{activeAnchors.length}</strong> активных событий
            {workspace?.sufficient ? ' — уже достаточно' : ' — желательно ещё'}.
          </p>

          <div className="rectification-wizard__chips" aria-label="Примеры">
            {EXAMPLE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                className="rectification-wizard__chip"
                disabled={boardReadOnly || busy}
                onClick={() => {
                  const yearMatch = chip.match(/(\d{4})/);
                  setDraftTitle(chip.split('—')[0].trim());
                  if (yearMatch) setDraftDate(`${yearMatch[1]}-01-01`);
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {!editingAnchorId ? (
            <div className="atelier__draft">
              <input
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                disabled={boardReadOnly}
              />
              <select
                value={draftSlack}
                onChange={(e) => setDraftSlack(Number(e.target.value) as SlackDays)}
                disabled={boardReadOnly}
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
                placeholder="Что случилось?"
                disabled={boardReadOnly}
              />
              <textarea
                value={draftExperience}
                onChange={(e) => setDraftExperience(e.target.value)}
                placeholder="Опишите событие своими словами: что произошло, как переживалось и что изменилось"
                rows={3}
                disabled={boardReadOnly}
              />
            </div>
          ) : null}

          <div className="rectification-wizard__cta-row">
            {!editingAnchorId ? (
              <button
                type="button"
                className="atelier__primary"
                disabled={busy || boardReadOnly || !draftDate || !draftTitle.trim()}
                onClick={onAddAnchor}
              >
                <Plus size={16} /> Добавить событие
              </button>
            ) : null}
            <button type="button" disabled={busy || boardReadOnly} onClick={onOpenDiary}>
              Взять из дневника
            </button>
            {activeAnchors.length >= 1 && (
              <button
                type="button"
                className="atelier__btn atelier__btn--ghost"
                disabled={busy}
                onClick={() => goTo(2)}
              >
                Дальше к разбору →
              </button>
            )}
          </div>

          {(workspace?.anchors || []).length > 0 && (
            <ul className="rectification-wizard__mini-list">
              {(workspace?.anchors || []).map((a) => {
                const isEditing = editingAnchorId === a.id;
                return (
                  <li key={a.id} className={isEditing ? 'is-editing' : ''}>
                    {isEditing ? (
                      <div className="atelier__edit rectification-wizard__event-editor">
                        <strong>Редактирование события</strong>
                        <label>
                          Дата события
                          <input
                            type="date"
                            value={draftDate}
                            onChange={(e) => setDraftDate(e.target.value)}
                          />
                        </label>
                        <label>
                          Точность даты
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
                        </label>
                        <label>
                          Название события
                          <input
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder="Что случилось?"
                          />
                        </label>
                        <label>
                          Описание события своими словами
                          <textarea
                            value={draftExperience}
                            onChange={(e) => setDraftExperience(e.target.value)}
                            placeholder="Что произошло, как вы это переживали и что изменилось после события"
                            rows={4}
                          />
                        </label>
                        <div className="rectification-wizard__cta-row">
                          <button
                            type="button"
                            className="atelier__primary"
                            disabled={busy || !draftDate || !draftTitle.trim()}
                            onClick={onAddAnchor}
                          >
                            Сохранить изменения
                          </button>
                          <button
                            type="button"
                            className="atelier__btn atelier__btn--ghost"
                            disabled={busy}
                            onClick={onCancelAnchorEdit}
                          >
                            Отменить
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <strong>{a.event_date.slice(0, 10)}</strong> — {a.title}
                          {a.excluded ? (
                            <span className="atelier__muted"> · исключено из расчёта</span>
                          ) : null}
                        </div>
                        {a.experience_text ? (
                          <p className="atelier__muted">{a.experience_text}</p>
                        ) : (
                          <p className="atelier__muted">Описание своими словами пока не добавлено.</p>
                        )}
                        {!boardReadOnly ? (
                          <button
                            type="button"
                            className="atelier__btn atelier__btn--ghost"
                            disabled={busy}
                            onClick={() => onEditAnchor(a)}
                          >
                            Изменить событие
                          </button>
                        ) : null}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {navRow(1)}
        </section>
      )}

      {!waiting && !lockedFlow && step === 2 && (
        <section className="rectification-card rectification-wizard__hero">
          <Typography variant="h3">Шаг 2. Разберём ваши события</Typography>
          <p>
            Ассистент отметит сильные и слабые якоря и подскажет, чего не хватает. Это не меняет
            время рождения — только готовит доску к расчёту.
          </p>
          <p className="atelier__muted">{workspace?.assistant_message}</p>
          {(workspace?.missing_hints || []).length > 0 && (
            <ul className="atelier__hints">
              {workspace!.missing_hints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          )}
          {liveCoverageMessage ? (
            <p className="rectification-screen__notice rectification-screen__notice--warning">
              <strong>Независимая проверка пока ограничена.</strong> {liveCoverageMessage}
            </p>
          ) : null}
          <div className="rectification-wizard__cta-row">
            <button
              type="button"
              className="atelier__primary"
              disabled={busy || boardReadOnly || activeAnchors.length === 0}
              onClick={onEnrich}
            >
              {busy ? <Loader2 className="rectification-screen__spin" size={16} /> : null}
              Разобрать события
            </button>
            {workspace?.sufficient && (
              <button
                type="button"
                className="atelier__btn atelier__btn--ghost"
                disabled={busy}
                onClick={() => goTo(3)}
              >
                Дальше к расчёту →
              </button>
            )}
          </div>
          {workspace?.sufficient && (
            <p className="rectification-screen__notice rectification-screen__notice--success">
              Набора достаточно — можно переходить к расчёту времени.
            </p>
          )}
          {navRow(2)}
        </section>
      )}

      {!waiting && !lockedFlow && step === 3 && scene !== 'choose' && (
        <section className="rectification-card rectification-wizard__hero">
          <Typography variant="h3">Шаг 3. Насколько вы доверяете времени?</Typography>
          <p>
            Время из регистрации само по себе не считается истиной. Сначала выберите, знаете ли вы
            опору. Полных расчётов в день: {workspace?.full_runs_today ?? 0}/
            {workspace?.daily_run_limit ?? 3}.
          </p>

          {workspace?.profile_birth_time_hint && !workspace.profile_birth_time_trusted ? (
            <p className="rectification-screen__notice rectification-screen__notice--warning">
              В профиле есть {workspace.profile_birth_time_hint}, но это могло быть случайным временем
              при регистрации. Не используем его, пока вы не подтвердите.
            </p>
          ) : null}

          <div className="atelier__modes">
            <button
              type="button"
              className={workspace?.time_trust_level === 'unknown' ? 'is-active' : ''}
              disabled={busy || boardReadOnly}
              onClick={() => onSetTimeTrust('unknown', { search_mode: 'unknown_pm' })}
            >
              Не знаю даже примерно
            </button>
            <button
              type="button"
              className={workspace?.time_trust_level === 'approximate' ? 'is-active' : ''}
              disabled={busy || boardReadOnly}
              onClick={() =>
                onSetTimeTrust('approximate', {
                  search_mode: 'approximate',
                  reference_local_time:
                    workspace?.reference_local_time ||
                    (workspace?.profile_birth_time_trusted
                      ? workspace.profile_birth_time_hint
                      : null),
                })
              }
            >
              Знаю примерно
            </button>
            <button
              type="button"
              className={workspace?.time_trust_level === 'certificate' ? 'is-active' : ''}
              disabled={busy || boardReadOnly}
              onClick={() =>
                onSetTimeTrust('certificate', {
                  search_mode: 'approximate',
                  reference_local_time: workspace?.reference_local_time || null,
                })
              }
            >
              Есть время с бирки
            </button>
          </div>

          {workspace?.time_trust_level === 'unknown' && (
            <div className="atelier__modes">
              {(
                [
                  ['unknown_am', 'До полудня (00:00–12:00)'],
                  ['unknown_pm', 'После полудня (12:00–00:00)'],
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
          )}

          {(workspace?.time_trust_level === 'approximate' ||
            workspace?.time_trust_level === 'certificate') && (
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

          <button
            type="button"
            className="atelier__primary"
            disabled={
              busy ||
              boardReadOnly ||
              !workspace?.sufficient ||
              ((workspace?.time_trust_level === 'approximate' ||
                workspace?.time_trust_level === 'certificate') &&
                !workspace?.reference_local_time)
            }
            onClick={onStartRun}
          >
            {busy ? <Loader2 className="rectification-screen__spin" size={16} /> : null}
            Пересчитать время
          </button>
          {navRow(3)}
        </section>
      )}

      {!waiting &&
        step === 4 &&
        hasOptions && (
          <section className="rectification-card rectification-wizard__hero">
            <Typography variant="h3">Шаг 4. Итог анализа</Typography>
            <p>
              {run?.judge_result?.assistant_message ||
                'Сопоставили варианты с отмеченными событиями. Ниже — рабочая гипотеза и независимые альтернативы.'}
            </p>
            {run?.judge_result?.far_peak_warning ? (
              <p className="rectification-screen__notice rectification-screen__notice--warning">
                {run.judge_result.far_peak_warning}
              </p>
            ) : null}
            {decisionCoverageMessage ? (
              <p className="rectification-screen__notice rectification-screen__notice--warning">
                <strong>Важно для уверенности.</strong> {decisionCoverageMessage}
              </p>
            ) : null}
            <p className="atelier__muted rectification-wizard__ranking-note">
              Порядок зависит не только от количества событий: учитываются сила каждого
              совпадения, точность даты, значимость и независимость жизненных сфер.
            </p>
            {primaryOption ? (
              <article className="rectification-wizard__recommendation">
                <div className="atelier__muted">Основная рабочая гипотеза</div>
                <Typography variant="h3">
                  {primaryOption.display_range &&
                  primaryOption.display_range.from !== primaryOption.display_range.to
                    ? `${primaryOption.display_range.from}–${primaryOption.display_range.to}`
                    : primaryOption.label}
                </Typography>
                {primaryOption.peak_kind === 'near_prior' ? (
                  <p className="atelier__muted">Этот вариант расположен рядом с указанным вами временем.</p>
                ) : null}
                <h4>Почему этот вариант появился</h4>
                <p>{primaryOption.why}</p>
                <h4>Какие события лучше всего совпали</h4>
                {renderSupportingEvents(primaryOption)}
                {!lockedFlow ? (
                  <button
                    type="button"
                    className="atelier__primary"
                    disabled={busy || !primaryOption.candidate_id || scene !== 'choose'}
                    onClick={() => onConfirm(primaryOption)}
                  >
                    {confirmId === primaryOption.candidate_id ? (
                      <Loader2 className="rectification-screen__spin" size={16} />
                    ) : primaryOption.requires_far_peak_ack ? (
                      'Рассмотреть дальний вариант…'
                    ) : (
                      'Закрепить рекомендуемый вариант'
                    )}
                  </button>
                ) : null}
              </article>
            ) : null}
            {alternativeOptions.length > 0 ? (
              <div className="rectification-wizard__alternatives">
                <div className="atelier__muted">
                  Другие самостоятельные гипотезы ({alternativeOptions.length})
                </div>
                {alternativeOptions.map((option) => (
                  <article
                    key={`${option.rank}-${option.label}`}
                    className="rectification-wizard__recommendation rectification-wizard__recommendation--alt"
                  >
                    <Typography variant="h3">
                      {option.display_range &&
                      option.display_range.from !== option.display_range.to
                        ? `${option.display_range.from}–${option.display_range.to}`
                        : option.label}
                    </Typography>
                    <h4>Почему этот вариант появился</h4>
                    <p>{option.why}</p>
                    <h4>Какие события лучше всего совпали</h4>
                    {renderSupportingEvents(option)}
                    {!lockedFlow ? (
                      <button
                        type="button"
                        className="atelier__primary atelier__primary--ghost"
                        disabled={busy || !option.candidate_id || scene !== 'choose'}
                        onClick={() => onConfirm(option)}
                      >
                        {confirmId === option.candidate_id ? (
                          <Loader2 className="rectification-screen__spin" size={16} />
                        ) : option.requires_far_peak_ack ? (
                          'Рассмотреть дальний вариант…'
                        ) : (
                          'Выбрать этот вариант'
                        )}
                      </button>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="atelier__primary atelier__primary--ghost"
              disabled={busy || chartImpactStreaming || !run?.id || run.status === 'stale'}
              aria-controls="rectification-wizard-chat"
              onClick={() => {
                if (run?.id) onExplainChartImpact(run.id);
              }}
            >
              Что изменится при выборе времени?
            </button>
            {scene === 'choose' && (
              <p className="rectification-screen__notice rectification-screen__notice--warning">
                Подтверждение запишет время в профиль и пересчитает карту.
              </p>
            )}
            {navRow(4)}
          </section>
        )}

      {!waiting && !lockedFlow && step === 4 && !hasOptions && (
        <section className="rectification-card rectification-wizard__hero">
          <Typography variant="h3">Шаг 4. Выберите вариант</Typography>
          <p className="atelier__muted">
            Сначала запустите расчёт на шаге 3 — здесь появятся варианты времени.
          </p>
          {navRow(4)}
        </section>
      )}

      <details
        ref={chatDetailsRef}
        id="rectification-wizard-chat"
        className="rectification-wizard__more"
        open={showMore}
        aria-live="polite"
        onToggle={(e) => setShowMore((e.target as HTMLDetailsElement).open)}
      >
        <summary ref={chatSummaryRef} tabIndex={-1}>
          Дополнительно: диалог с ассистентом
        </summary>
        {workspace ? (
          <RectificationConversationPanel
            workspace={workspace}
            boardReadOnly={boardReadOnly}
            onWorkspace={onWorkspace}
            onError={onError}
            pendingChatRequest={pendingChatRequest}
            onPendingChatRequestConsumed={onPendingChatRequestConsumed}
            onChatStreamingChange={onChatStreamingChange}
            chatController={chatController}
          />
        ) : (
          <p className="atelier__muted">Рабочее пространство ещё загружается…</p>
        )}
      </details>

      <button type="button" className="atelier__btn atelier__btn--ghost" onClick={onSwitchAdvanced}>
        Показать расширенный режим (доска + диалог + результат)
      </button>
    </div>
  );
};
