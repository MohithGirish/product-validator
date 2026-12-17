// Calls `onEscape` when the Escape key is pressed while `active` is true.
// Shared by the dialogs and menus so each one closes from the keyboard.

import { useEffect } from 'react';

export const useEscapeKey = (active: boolean, onEscape: () => void) => {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onEscape(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, onEscape]);
};
