import React, { useEffect, useState } from 'react';
import { StageId } from '../../shared/types';
import { en } from '../i18n/en';

interface OptionalWhyNoteProps {
  stageId: StageId;
  initialText?: string;
  onSave: (stageId: StageId, text: string) => void;
}

export const OptionalWhyNote: React.FC<OptionalWhyNoteProps> = ({
  stageId,
  initialText = '',
  onSave,
}) => {
  const [text, setText] = useState(initialText);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setText(initialText);
  }, [initialText, stageId]);

  const handleCommit = (val: string) => {
    const trimmed = val.trim().slice(0, 80);
    if (trimmed !== initialText) {
      onSave(stageId, trimmed);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1500);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 px-3 py-2 flex items-center gap-2">
      <input
        type="text"
        maxLength={80}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => handleCommit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit(text);
          }
        }}
        placeholder={en.studentShell.whyNotePlaceholder}
        aria-label={en.studentShell.whyNotePlaceholder}
        className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
      />
      <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
        {savedFlash ? en.studentShell.whyNoteSaved : `${text.length}/80`}
      </span>
    </div>
  );
};
