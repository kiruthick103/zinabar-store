/**
 * Shared ZINABAR brand lockup & rose-window icon helpers.
 * Uses the user-provided optimized SVG/PNG assets without redrawing or recolouring.
 */
export function roseIconImg(cls = "zn-lockup-icon", alt = "ZINABAR") {
  return `<img class="${cls}" src="/brand/zinabar-icon.svg" width="36" height="36" alt="${alt}" decoding="async">`;
}

export function logoSvg() {
  return `${roseIconImg("zn-lockup-icon", "ZINABAR")}<span class="zn-lockup-word">Zinabar</span>`;
}
