import { Sparkles } from 'lucide-react';
import { getTranslations } from '../i18n';

export function InterpretationBadge({ className = '' }: { className?: string }) {
  const t = getTranslations();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-900 dark:border-amber-500/40 dark:bg-amber-900/40 dark:text-amber-200 ${className}`}
    >
      <Sparkles className="h-3 w-3 shrink-0" />
      {t.app.interpretationBadge}
    </span>
  );
}
