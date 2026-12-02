import { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  PenLine,
  Send,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
} from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  WRITER_TAKEOVER_MS,
  canTakeOverWriter,
  getGroupWriterId,
} from '../../shared/logic';
import type {
  GroupIdea,
  GroupProposal,
  RoomState,
  RuleTag,
  Student,
} from '../../shared/types';
import { getTranslations } from '../i18n';
import { triggerHaptic } from '../utils/feedback';

interface GroupCollaborationPanelProps {
  room: RoomState;
  me: Student;
  stageId: 'decide' | 'build';
  clockOffsetMs: number;
  onSaveIdea: (text: string, shared: boolean) => void;
  onSubmitProposal: (kind: GroupProposal['kind'], text: string, tag?: RuleTag) => void;
  onVoteItem: (targetType: 'idea' | 'proposal', targetId: string, vote: 'up' | 'down') => void;
  onTakeOverWriter: () => void;
  onMergeIdea?: (idea: GroupIdea) => void;
  onAcceptProposal?: (proposal: GroupProposal) => void;
}

export function GroupCollaborationPanel({
  room,
  me,
  stageId,
  clockOffsetMs,
  onSaveIdea,
  onSubmitProposal,
  onVoteItem,
  onTakeOverWriter,
  onMergeIdea,
  onAcceptProposal,
}: GroupCollaborationPanelProps) {
  const t = getTranslations();
  const groupId = me.groupId;
  const theme = PHILOSOPHY_THEMES[groupId];

  const writerId = getGroupWriterId(room, groupId, stageId);
  const writerStudent = writerId ? room.students[writerId] : undefined;
  const isWriter = writerId === me.id;

  const [nowMs, setNowMs] = useState(() => Date.now() + clockOffsetMs);
  useEffect(() => {
    if (!writerStudent || writerStudent.connected) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now() + clockOffsetMs);
    }, 1000);
    return () => window.clearInterval(id);
  }, [writerStudent, clockOffsetMs]);

  const takeoverReady = canTakeOverWriter(room, groupId, stageId, nowMs);
  const offlineSecLeft =
    writerStudent && !writerStudent.connected && writerStudent.disconnectedAt !== null
      ? Math.max(0, Math.ceil((WRITER_TAKEOVER_MS - (nowMs - writerStudent.disconnectedAt)) / 1000))
      : null;

  const myIdeaKey = `${stageId}:${me.id}`;
  const myIdea = room.ideas[myIdeaKey];
  const [ideaDraft, setIdeaDraft] = useState(myIdea?.text ?? '');

  useEffect(() => {
    if (myIdea?.text !== undefined) {
      setIdeaDraft(myIdea.text);
    }
  }, [myIdea?.text]);

  const sharedIdeas = Object.values(room.ideas)
    .filter((i) => i.stageId === stageId && i.groupId === groupId && i.shared)
    .sort((a, b) => b.upvotes.length - a.upvotes.length || a.updatedAt - b.updatedAt);

  const proposals = Object.values(room.proposals)
    .filter((p) => p.stageId === stageId && p.groupId === groupId)
    .sort((a, b) => b.createdAt - a.createdAt);

  const [proposalKind, setProposalKind] = useState<GroupProposal['kind']>(
    stageId === 'decide' ? 'move' : 'rule'
  );
  const [proposalText, setProposalText] = useState('');
  const [proposalTag, setProposalTag] = useState<RuleTag>('we_set_together');

  return (
    <div className="space-y-4">
      {/* Rotating Writer Banner + 30s Offline Takeover */}
      <div
        className="rounded-3xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
        style={{ borderColor: isWriter ? theme.hex : undefined }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black text-white"
            style={{ backgroundColor: theme.hex }}
          >
            <PenLine className="h-3.5 w-3.5" />
            {t.groupWork.writerBadge}: {writerStudent?.name ?? '—'}
          </span>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Rotates per step
          </span>
        </div>

        <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          {isWriter
            ? t.groupWork.youAreWriter
            : `${writerStudent?.name ?? 'Your teammate'} ${t.groupWork.otherIsWriterSuffix}`}
        </p>

        {!isWriter && writerStudent && !writerStudent.connected && (
          <div className="mt-3">
            {takeoverReady ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic([20, 30]);
                  onTakeOverWriter();
                }}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 text-xs font-black text-white shadow-sm hover:bg-amber-500 active:scale-[0.98]"
              >
                <UserCheck className="h-4 w-4" />
                {t.groupWork.takeOverWriterButton}
              </button>
            ) : (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                {t.groupWork.writerOfflineWaiting}
                {offlineSecLeft !== null ? ` (${offlineSecLeft}s)` : ''}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Step 1: Private "My Idea" */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {t.groupWork.step1Title}
          </h3>
          {myIdea?.shared ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              <Check className="h-3.5 w-3.5" />
              {t.groupWork.ideaSharedStatus}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Lock className="h-3 w-3" />
              Private
            </span>
          )}
        </div>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.groupWork.step1Hint}
        </p>

        <textarea
          rows={2}
          value={ideaDraft}
          onChange={(e) => setIdeaDraft(e.target.value)}
          onBlur={() => {
            if (ideaDraft.trim()) onSaveIdea(ideaDraft, Boolean(myIdea?.shared));
          }}
          placeholder={t.groupWork.ideaPlaceholder}
          className="mt-2.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="button"
          disabled={!ideaDraft.trim()}
          onClick={() => {
            triggerHaptic(20);
            onSaveIdea(ideaDraft, true);
          }}
          className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black text-white shadow-sm disabled:opacity-40 active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <Send className="h-4 w-4" />
          {myIdea?.shared ? 'Update Shared Idea' : t.groupWork.shareIdeaButton}
        </button>
      </div>

      {/* Step 2: Group Idea Board */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          {t.groupWork.step2Title}
        </h3>

        {sharedIdeas.length === 0 ? (
          <p className="mt-2 text-xs font-medium text-slate-400">
            No shared ideas yet — write yours above and tap Share!
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {sharedIdeas.map((idea) => {
              const myUp = idea.upvotes.includes(me.id);
              const myDown = idea.downvotes.includes(me.id);
              return (
                <div
                  key={idea.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold" style={{ color: theme.hex }}>
                      {t.groupWork.writtenBy} {idea.authorName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(14);
                          onVoteItem('idea', idea.id, 'up');
                        }}
                        className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-black ${
                          myUp
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {idea.upvotes.length}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(14);
                          onVoteItem('idea', idea.id, 'down');
                        }}
                        className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-black ${
                          myDown
                            ? 'bg-rose-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        {idea.downvotes.length}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {idea.text}
                  </p>
                  {isWriter && onMergeIdea && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(18);
                        onMergeIdea(idea);
                      }}
                      className="mt-2 min-h-[40px] rounded-xl bg-slate-900 px-3 text-xs font-extrabold text-white dark:bg-white dark:text-slate-900"
                    >
                      {t.groupWork.mergeIdeaButton}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Proposals & Team Votes */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          {t.groupWork.proposalsHeading}
        </h3>

        <form
          className="mt-2.5 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!proposalText.trim()) return;
            triggerHaptic(18);
            onSubmitProposal(
              proposalKind,
              proposalText.trim(),
              proposalKind === 'rule' ? proposalTag : undefined
            );
            setProposalText('');
          }}
        >
          <div className="flex flex-wrap gap-2">
            {stageId === 'build' ? (
              <>
                <button
                  type="button"
                  onClick={() => setProposalKind('rule')}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-extrabold ${
                    proposalKind === 'rule'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Propose Rule
                </button>
                <button
                  type="button"
                  onClick={() => setProposalKind('risk')}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-extrabold ${
                    proposalKind === 'risk'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Propose Risk
                </button>
              </>
            ) : (
              <span className="text-xs font-bold text-slate-500">
                {t.groupWork.proposeTitle}
              </span>
            )}
          </div>

          {stageId === 'build' && proposalKind === 'rule' && (
            <div className="grid grid-cols-3 gap-1.5">
              {(['teacher_sets', 'we_set_together', 'students_decide'] as RuleTag[]).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setProposalTag(tag)}
                  className={`min-h-[38px] rounded-xl px-2 text-[11px] font-extrabold ${
                    proposalTag === tag
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t.ruleTags[tag]}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={proposalText}
              onChange={(e) => setProposalText(e.target.value)}
              placeholder={t.groupWork.proposePlaceholder}
              className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!proposalText.trim()}
              className="min-h-[48px] rounded-2xl bg-indigo-600 px-4 text-xs font-black text-white disabled:opacity-40"
            >
              {t.groupWork.sendProposalButton}
            </button>
          </div>
        </form>

        {proposals.length > 0 && (
          <div className="mt-3 space-y-2">
            {proposals.map((prop) => {
              const myUp = prop.upvotes.includes(me.id);
              const myDown = prop.downvotes.includes(me.id);
              return (
                <div
                  key={prop.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                      <span className="uppercase text-indigo-600 dark:text-indigo-400">
                        {prop.kind}
                      </span>
                      <span className="text-slate-500">· {prop.authorName}</span>
                      {prop.tag && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] dark:bg-slate-700">
                          {t.ruleTags[prop.tag]}
                        </span>
                      )}
                      {prop.accepted && (
                        <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] text-white">
                          {t.groupWork.acceptedLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onVoteItem('proposal', prop.id, 'up')}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2 text-xs font-black ${
                          myUp
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {prop.upvotes.length}
                      </button>
                      <button
                        type="button"
                        onClick={() => onVoteItem('proposal', prop.id, 'down')}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2 text-xs font-black ${
                          myDown
                            ? 'bg-rose-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        {prop.downvotes.length}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {prop.text}
                  </p>
                  {isWriter && !prop.accepted && onAcceptProposal && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(18);
                        onAcceptProposal(prop);
                      }}
                      className="mt-2 min-h-[40px] rounded-xl bg-emerald-600 px-3 text-xs font-extrabold text-white"
                    >
                      {t.groupWork.acceptProposalButton}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
