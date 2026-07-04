const DRAFT_PROMPT_KEY = 'shipflow:draft-prompt';

/** See PRD §5.1/§5.2 — the landing-page textbox seeds the very first chat message post-signup. */
export function saveDraftPrompt(value: string) {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(DRAFT_PROMPT_KEY, value);
}

export function readDraftPrompt(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(DRAFT_PROMPT_KEY);
}

export function clearDraftPrompt() {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(DRAFT_PROMPT_KEY);
}
