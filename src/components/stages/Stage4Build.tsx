import { useEffect, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  GripVertical,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  getGroupWriterId,
  isGroupReady,
} from '../../../shared/logic';
import type {
  GroupIdea,
  GroupProposal,
  RoomState,
  RuleItem,
  RuleTag,
  Student,
} from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';
import { GroupCollaborationPanel } from '../GroupCollaborationPanel';
import { InterpretationBadge } from '../InterpretationBadge';

interface Stage4BuildProps {
  room: RoomState;
  me: Student;
  onUpdateBuild: (patch: {
    rules?: RuleItem[];
    risk?: string;
    riskAuthorName?: string;
    acceptProposalId?: string;
  }) => void;
  onSaveIdea: (text: string, shared: boolean) => void;
  onSubmitProposal: (kind: GroupProposal['kind'], text: string, tag?: RuleTag) => void;
  onVoteItem: (targetType: 'idea' | 'proposal', targetId: string, vote: 'up' | 'down') => void;
  onConfirmArrived: () => void;
}

const TAG_OPTIONS: RuleTag[] = ['teacher_sets', 'we_set_together', 'students_decide'];

function SortableRuleRow({
  rule,
  index,
  total,
  accentHex,
  canEdit,
  onChangeTag,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  rule: RuleItem;
  index: number;
  total: number;
  accentHex: string;
  canEdit: boolean;
  onChangeTag: (tag: RuleTag) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  const t = getTranslations();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: rule.id, disabled: !canEdit });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl border-2 bg-white p-3.5 shadow-sm dark:bg-slate-900 ${
        isDragging ? 'z-20 border-indigo-500 shadow-xl opacity-95' : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <div className="flex items-start gap-2">
        {canEdit && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
            className="mt-0.5 flex h-12 w-10 shrink-0 cursor-grab items-center justify-center rounded-xl bg-slate-100 text-slate-500 active:cursor-grabbing dark:bg-slate-800 dark:text-slate-300"
          >
            <GripVertical className="h-5 w-5" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-black text-white"
              style={{ backgroundColor: accentHex }}
            >
              {index + 1}
            </span>
            {rule.authorName && (
              <span className="text-[11px] font-bold text-slate-500">
                {t.groupWork.writtenBy} {rule.authorName}
              </span>
            )}
            {rule.isInterpretationExample && <InterpretationBadge />}
          </div>
          <p className="mt-1.5 text-sm font-bold leading-snug text-slate-900 dark:text-white">
            {rule.text}
          </p>
        </div>

        {canEdit && (
          <div className="flex shrink-0 flex-col gap-1">
            <div className="flex gap-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={onMoveUp}
                aria-label={t.buildStage.moveUp}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={onMoveDown}
                aria-label={t.buildStage.moveDown}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onRemove}
              aria-label={t.buildStage.removeRule}
              className="flex h-10 w-full items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Tag Selector */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {TAG_OPTIONS.map((tag) => {
          const active = rule.tag === tag;
          return (
            <button
              key={tag}
              type="button"
              disabled={!canEdit}
              onClick={() => {
                triggerHaptic(14);
                onChangeTag(tag);
              }}
              className={`min-h-[44px] rounded-xl px-2 py-1.5 text-[11px] font-extrabold transition-all disabled:opacity-80 ${
                active
                  ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.ruleTags[tag]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Stage4Build({
  room,
  me,
  onUpdateBuild,
  onSaveIdea,
  onSubmitProposal,
  onVoteItem,
  onConfirmArrived,
}: Stage4BuildProps) {
  const t = getTranslations();
  const groupId = me.groupId ?? 'essentialism';
  const group = room.groups[groupId];
  const theme = PHILOSOPHY_THEMES[groupId];
  const phil = t.philosophies[groupId];

  const writerId = getGroupWriterId(room.students, groupId, 'build');
  const isWriter = writerId === me.id;
  const groupReady = isGroupReady(room.students, groupId);
  const canEditShared = isWriter && groupReady;

  const [rules, setRules] = useState<RuleItem[]>(group.rules);
  const [customRuleText, setCustomRuleText] = useState('');
  const [riskDraft, setRiskDraft] = useState(group.risk);
  const [celebrated3, setCelebrated3] = useState(false);

  useEffect(() => {
    setRules(group.rules);
  }, [group.rules]);

  useEffect(() => {
    setRiskDraft(group.risk);
  }, [group.risk]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 140, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const commitRules = (next: RuleItem[], acceptProposalId?: string) => {
    if (!canEditShared) return;
    const capped = next.slice(0, 3);
    setRules(capped);
    onUpdateBuild({ rules: capped, acceptProposalId });
    if (capped.length === 3 && !celebrated3) {
      setCelebrated3(true);
      celebrateMilestone([theme.hex]);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!canEditShared) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = rules.findIndex((r) => r.id === active.id);
    const newIndex = rules.findIndex((r) => r.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    triggerHaptic(16);
    commitRules(arrayMove(rules, oldIndex, newIndex));
  };

  const defaultTagForGroup: RuleTag =
    groupId === 'essentialism'
      ? 'teacher_sets'
      : groupId === 'existentialism'
      ? 'students_decide'
      : 'we_set_together';

  const addRule = (
    text: string,
    tag: RuleTag,
    isInterpretationExample = false,
    authorName = me.name,
    acceptProposalId?: string
  ) => {
    if (!canEditShared) return;
    const clean = text.trim();
    if (!clean || rules.length >= 3) return;
    triggerHaptic(20);
    const newRule: RuleItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: clean,
      tag,
      isInterpretationExample,
      authorName,
    };
    commitRules([...rules, newRule], acceptProposalId);
  };

  const moveRule = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= rules.length) return;
    triggerHaptic(14);
    commitRules(arrayMove(rules, index, target));
  };

  const handleMergeIdea = (idea: GroupIdea) => {
    addRule(idea.text, defaultTagForGroup, false, idea.authorName);
  };

  const handleAcceptProposal = (prop: GroupProposal) => {
    if (prop.kind === 'risk') {
      setRiskDraft(prop.text);
      onUpdateBuild({
        risk: prop.text,
        riskAuthorName: prop.authorName,
        acceptProposalId: prop.id,
      });
    } else {
      addRule(
        prop.text,
        prop.tag ?? defaultTagForGroup,
        false,
        prop.authorName,
        prop.id
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Section 5b: Private Idea -> Group Idea Board -> Proposals & Votes */}
      <GroupCollaborationPanel
        room={room}
        me={me}
        stageId="build"
        onSaveIdea={onSaveIdea}
        onSubmitProposal={onSubmitProposal}
        onVoteItem={onVoteItem}
        onMergeIdea={handleMergeIdea}
        onAcceptProposal={handleAcceptProposal}
        onConfirmArrived={onConfirmArrived}
      />

      {/* Shared Rule Builder (Writer-controlled) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t.buildStage.title}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.buildStage.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!canEditShared && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Lock className="h-3 w-3" />
                Writer-only
              </span>
            )}
            <span
              className="shrink-0 rounded-2xl px-3 py-1.5 font-mono text-sm font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              {rules.length}/3
            </span>
          </div>
        </div>

        {/* Sortable Selected Rules */}
        <div className="mt-4 space-y-2.5">
          {rules.length > 0 && canEditShared && (
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {t.buildStage.dragHint}
            </p>
          )}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={rules.map((r) => r.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2.5">
                {rules.map((rule, idx) => (
                  <SortableRuleRow
                    key={rule.id}
                    rule={rule}
                    index={idx}
                    total={rules.length}
                    accentHex={theme.hex}
                    canEdit={canEditShared}
                    onChangeTag={(tag) =>
                      commitRules(rules.map((r) => (r.id === rule.id ? { ...r, tag } : r)))
                    }
                    onMoveUp={() => moveRule(idx, -1)}
                    onMoveDown={() => moveRule(idx, 1)}
                    onRemove={() => {
                      triggerHaptic(14);
                      commitRules(rules.filter((r) => r.id !== rule.id));
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {rules.length >= 3 && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              {t.buildStage.maxThreeNote}
            </p>
          )}
        </div>

        {/* Add Custom Rule (Writer only) */}
        {canEditShared && rules.length < 3 && (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!customRuleText.trim()) return;
              addRule(customRuleText, defaultTagForGroup, false);
              setCustomRuleText('');
            }}
          >
            <input
              type="text"
              value={customRuleText}
              onChange={(e) => setCustomRuleText(e.target.value)}
              placeholder={t.buildStage.customInputPlaceholder}
              className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!customRuleText.trim()}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-5 text-sm font-extrabold text-white shadow-sm disabled:opacity-40 active:scale-[0.98]"
              style={{ backgroundColor: theme.hex }}
            >
              <Plus className="h-4 w-4" />
              {t.buildStage.addCustomButton}
            </button>
          </form>
        )}

        {/* Suggested Rules (Writer only) */}
        {canEditShared && rules.length < 3 && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.buildStage.suggestedHeading} ({phil.shortName})
              </span>
              <InterpretationBadge />
            </div>
            <div className="space-y-2">
              {phil.suggestedRules.map((sr) => {
                const alreadyAdded = rules.some((r) => r.text === sr.text);
                return (
                  <button
                    key={sr.id}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => addRule(sr.text, sr.defaultTag, true)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                  >
                    <span>{sr.text}</span>
                    <Plus className="h-5 w-5 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Name 1 Risk */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/20">
        <div className="flex items-center justify-between gap-2 text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h3 className="text-base font-black">{t.buildStage.riskHeading}</h3>
          </div>
          {group.riskAuthorName && (
            <span className="text-xs font-bold">
              {t.groupWork.writtenBy} {group.riskAuthorName}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs font-medium text-amber-800/90 dark:text-amber-300/80">
          {t.buildStage.riskHint}
        </p>
        <textarea
          rows={3}
          disabled={!canEditShared}
          value={riskDraft}
          onChange={(e) => setRiskDraft(e.target.value)}
          onBlur={() => {
            if (canEditShared) onUpdateBuild({ risk: riskDraft });
          }}
          placeholder={t.buildStage.riskPlaceholder}
          className="mt-3 w-full rounded-2xl border border-amber-300 bg-white p-3.5 text-sm font-medium text-slate-900 focus:border-amber-500 focus:outline-none disabled:bg-amber-50/50 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
        />
        {canEditShared && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(18);
              onUpdateBuild({ risk: riskDraft });
            }}
            className="mt-2 min-h-[48px] w-full rounded-2xl bg-amber-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-amber-500 active:scale-[0.98]"
          >
            Save Group Risk
          </button>
        )}
      </div>
    </div>
  );
}
