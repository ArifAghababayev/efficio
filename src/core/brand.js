/* Efficio mark: an E whose middle arm is a load curve with a spike, the waste Efficio finds.
   `light` = yellow tile for dark backgrounds. */
export const LOGO = (light) => {
  const tile = light ? "#F2B705" : "#0B3B4F", e = light ? "#0B3B4F" : "#FFFFFF", pulse = light ? "#0B3B4F" : "#F2B705";
  return `<svg viewBox="0 0 48 48" class="logo"><rect x="2" y="2" width="44" height="44" rx="13" fill="${tile}"/><path d="M33 13 H15 V35 H33" fill="none" stroke="${e}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 24 H21.5 L24.5 19.5 L27.2 28.5 L29.6 24 H32.5" fill="none" stroke="${pulse}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
