import type { UserEvent } from '@testing-library/user-event'

/** Tabs forward until `target` has focus, past the search controls every page now starts with (D173). */
export async function tabTo(user: UserEvent, target: HTMLElement): Promise<void> {
  for (let i = 0; i < 100 && document.activeElement !== target; i++) await user.tab()
}
