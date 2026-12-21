import type { ObjectDirective } from "vue";

type Cursor = { cell?: HTMLButtonElement; focused: boolean };

const cursors = new WeakMap<HTMLElement, Cursor>();
const buttons = (board: HTMLElement) => Array.from(board.querySelectorAll<HTMLButtonElement>(":scope > button"));

function refresh(board: HTMLElement) {
  const cursor = cursors.get(board)!;
  const items = buttons(board);
  const anchor = cursor.cell ? items.indexOf(cursor.cell) : 0;
  const next = items.find((b, i) => i >= anchor && !b.disabled) ?? items.find((b) => !b.disabled);

  for (const button of items) {
    const stop = button === next ? 0 : -1;
    if (button.getAttribute("tabindex") !== String(stop)) button.tabIndex = stop;
  }

  // Keep the user's place while all cells are disabled for a bot turn.
  const lostCell =
    cursor.cell?.disabled && (document.activeElement === document.body || document.activeElement === cursor.cell);

  if (next) cursor.cell = next;

  if (cursor.focused && (lostCell || document.activeElement === board)) {
    const target = next ?? board;
    if (document.activeElement !== target) target.focus({ preventScroll: true });
  }
}

function remember(this: HTMLElement, event: FocusEvent) {
  if (!(event.target instanceof HTMLButtonElement)) return;

  const cursor = cursors.get(this)!;
  if (cursor.cell && cursor.cell !== event.target) cursor.cell.tabIndex = -1;
  cursor.cell = event.target;
  cursor.cell.tabIndex = 0;
}

// Use rendered positions so sparse legal moves and the staggered edges of
// Dots & Boxes work without baking individual board geometries into this code.
function navigate(this: HTMLElement, event: KeyboardEvent) {
  const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
  if (!(event.target instanceof HTMLButtonElement)) return;

  event.preventDefault();

  const cells = buttons(this)
    .filter((button) => !button.disabled)
    .map((button) => {
      const rect = button.getBoundingClientRect();
      return { button, x: rect.left + rect.width / 2, y: Math.round(rect.top + rect.height / 2) };
    })
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const index = cells.findIndex((c) => c.button === event.target);
  const current = cells[index];

  if (!current) return;

  let next;

  switch (event.key) {
    case "Home":
      next = cells[0];
      break;
    case "End":
      next = cells.at(-1);
      break;
    case "ArrowRight":
      next = cells[index + 1];
      break;
    case "ArrowLeft":
      next = cells[index - 1];
      break;

    default: {
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const candidates = cells.filter((c) => (c.y - current.y) * direction > 0);

      const nearest = candidates.sort(
        (a, b) => direction * (a.y - b.y) || Math.abs(a.x - current.x) - Math.abs(b.x - current.x),
      );

      next = nearest[0];
    }
  }

  next?.button.focus();
}

export const vBoardNavigation: ObjectDirective<HTMLElement> = {
  mounted(board) {
    cursors.set(board, { focused: false });
    board.tabIndex = -1;
    board.setAttribute("aria-description", "Use arrow keys to move, Home or End to jump, and Enter or Space to play.");
    board.addEventListener("focusin", remember);
    board.addEventListener("keydown", navigate);
    refresh(board);
  },
  beforeUpdate(board) {
    cursors.get(board)!.focused = board.contains(document.activeElement);
  },
  updated: refresh,
  unmounted(board) {
    board.removeEventListener("focusin", remember);
    board.removeEventListener("keydown", navigate);
    cursors.delete(board);
  },
};
