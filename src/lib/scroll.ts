/** Rolagem suave só para quem não pediu menos movimento. */
export const smoothScroll = (): ScrollBehavior =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
