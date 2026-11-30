import { useEffect, useRef, useState } from "react";

// Delays from the design-system tooltip guidelines, so popovers don't flash
// open while the pointer passes over the page.
const OPEN_DELAY = 400;
const CLOSE_DELAY = 400;

/**
 * Opens a design-system Popover on hover, and keeps it open after a click
 * until Escape, an outside click or a second click.
 *
 * Spread `wrapperProps` on an element around the Popover, pass `open` and
 * `onOpenChange` to the Popover, and spread `triggerProps` on an element
 * inside its trigger.
 */
export const useHoverPopover = () => {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clicked = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const schedule = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };

  const onOpenChange = (next: boolean) => {
    clearTimeout(timer.current);
    // Clicking a popover that hover already opened should keep it open.
    if (!next && clicked.current && !pinned) {
      setPinned(true);
      setOpen(true);
      return;
    }
    setOpen(next);
    setPinned(next);
  };

  return {
    open,
    onOpenChange,
    wrapperProps: {
      onMouseEnter: () => !pinned && schedule(true, open ? 0 : OPEN_DELAY),
      onMouseLeave: () => !pinned && schedule(false, CLOSE_DELAY),
    },
    triggerProps: {
      onClickCapture: () => {
        clicked.current = true;
        // React runs capture and bubble listeners separately, so reset after
        // the whole click has been handled.
        setTimeout(() => {
          clicked.current = false;
        });
      },
    },
  };
};
