# 19: Premade and restore controls as buttons

**What to build:** "Browse premade lists" uses `.btn`. The restore "Choose file" control is a `.btn` label over a visually hidden native file input that stays keyboard-reachable, with a focus ring on the label, and keeps its id, `accept` and import behaviour (R45.2).

**Blocked by:** 18

**Covers:** R45.2

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t19`)

- [ ] R45.2's criterion holds: neither control shows the browser's default look.
- [ ] The file picker opens from the keyboard.
- [ ] Choosing a backup file through the label still imports it.
- [ ] Axe reports no violations; the lint passes.
