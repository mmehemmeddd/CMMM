import confetti from 'canvas-confetti';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function triggerHaptic(pattern: number | number[] = 25): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore environments where vibration is blocked
    }
  }
}

export function triggerConfetti(colors?: string[]): void {
  if (prefersReducedMotion()) return;
  try {
    confetti({
      particleCount: 65,
      spread: 72,
      origin: { y: 0.68 },
      colors: colors ?? ['#2563EB', '#059669', '#D97706', '#E11D48', '#7C3AED'],
      disableForReducedMotion: true,
    });
  } catch {
    // Non-fatal in headless/unsupported contexts
  }
}

export function celebrateMilestone(colors?: string[]): void {
  triggerHaptic([25, 40, 35]);
  triggerConfetti(colors);
}
