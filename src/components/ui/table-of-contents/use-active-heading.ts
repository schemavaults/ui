"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/** How far (px) below the offset line a heading may sit and still count. */
const ACTIVE_TOLERANCE_PX = 4;

export interface UseActiveHeadingOptions {
  /**
   * The element that scrolls. Leave empty (or point at `null`) to track the
   * window's scroll instead.
   */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /**
   * Distance in px from the top of the scroll area at which a heading counts
   * as "reached", e.g. the height of a sticky header. Defaults to `0`.
   */
  offset?: number;
  /** Skip tracking entirely (e.g. for a controlled component). */
  disabled?: boolean;
}

/**
 * Picks the heading the reader is currently looking at: the last heading whose
 * top has scrolled past the `offset` line. Before the first heading the first
 * id is active; once the scroll area reaches its bottom the last id is, so a
 * short final section can still be highlighted.
 *
 * Exported separately from `<TableOfContents>` so other navigation (a mobile
 * dropdown, a breadcrumb) can follow the same scroll position.
 */
export function computeActiveHeadingId(
  ids: readonly string[],
  root: HTMLElement | null,
  offset: number,
): string | undefined {
  if (ids.length === 0 || typeof document === "undefined") return undefined;

  // Measure from the top of the root's scrollport (inside its border), which
  // is where content scrolled with `scrollTop` actually lines up.
  const rootTop =
    root === null ? 0 : root.getBoundingClientRect().top + root.clientTop;
  const scrollTop = root === null ? window.scrollY : root.scrollTop;
  const scrollHeight =
    root === null ? document.documentElement.scrollHeight : root.scrollHeight;
  const clientHeight = root === null ? window.innerHeight : root.clientHeight;

  const present = ids.filter(
    (id: string): boolean => document.getElementById(id) !== null,
  );
  if (present.length === 0) return undefined;

  // At the very bottom the last sections may never reach the offset line.
  if (scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2) {
    return present[present.length - 1];
  }

  let active: string = present[0];
  for (const id of present) {
    const el = document.getElementById(id);
    if (el === null) continue;
    const top = el.getBoundingClientRect().top - rootTop;
    // Small tolerance so a heading scrolled to the offset counts even when
    // layout lands it on a fractional pixel.
    if (top <= offset + ACTIVE_TOLERANCE_PX) active = id;
    else break;
  }
  return active;
}

/**
 * Tracks which of the given heading ids is currently "in view", re-computing
 * on scroll (throttled to one measurement per animation frame) and resize.
 */
export function useActiveHeading(
  ids: readonly string[],
  { scrollContainerRef, offset = 0, disabled = false }: UseActiveHeadingOptions = {},
): string | undefined {
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const idsKey = ids.join("\u0000");

  // A layout effect so the first measurement lands before paint: the list
  // never flashes with nothing highlighted.
  useLayoutEffect((): (() => void) | undefined => {
    if (disabled || typeof window === "undefined") return undefined;
    const root = scrollContainerRef?.current ?? null;
    const idList = idsKey === "" ? [] : idsKey.split("\u0000");

    let frame = 0;
    const measure = (): void => {
      frame = 0;
      setActiveId(computeActiveHeadingId(idList, root, offset));
    };
    const schedule = (): void => {
      if (frame === 0) frame = window.requestAnimationFrame(measure);
    };

    measure();
    const target: HTMLElement | Window = root ?? window;
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return (): void => {
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [idsKey, scrollContainerRef, offset, disabled]);

  return activeId;
}
