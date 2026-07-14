import confetti from 'canvas-confetti';

// R24a: skip the celebratory burst for users who've asked for less motion.
export function fireCelebrationConfetti(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
}
