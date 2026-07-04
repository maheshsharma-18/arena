import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

/**
 * ShipFlow's brand theme = Astryx's `neutral` theme (restrained warm/pure
 * grays — see PRD §3.1) with exactly one override: a single solid indigo
 * accent used only for primary actions, active nav state, and links. This
 * keeps the whole product "completely minimalistic, simple solid colors"
 * while still giving the product a recognizable identity.
 *
 * Do not add more color overrides here — new colors should be a strong
 * signal that a screen has drifted from the minimal design mandate in the
 * PRD, not a reason to extend this file.
 */
export const shipflowTheme = defineTheme({
  name: 'shipflow',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#4F46E5', '#818CF8'],
    '--color-text-accent': ['#4F46E5', '#818CF8'],
    '--color-icon-accent': ['#4F46E5', '#818CF8'],
    '--color-on-accent': ['#ffffff', '#0a0a0a'],
  },
});
