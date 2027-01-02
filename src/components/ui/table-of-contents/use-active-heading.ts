"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export interface UseActiveHeadingOptions {
  /**
   * The scroll container the headings live in. When omitted, the window's
   * scroll position is tracked.
   */
  containerRef?: RefObject<HTMLElement | null>;
  /**
   * Distance in px from the top of the scroll root at which a heading
   * becomes "current" — typically the height of a sticky header. Defaults
   * to `80`.
   */
  offset?: number;
  /** Set to `false` to stop listening to scroll (e.g. when controlled). */
  enabled?: boolean;
}

export interface UseActiveHeadingResult {
  /** The id of the heading currently scrolled to, or `null` when none exist. */
  activeId: string | null;
  /**
   * Pins `id` as active while a programmatic scroll (e.g. from a link
   * click) is in flight, so the spy does not flicker through the sections
   * in between. The pin is released by the next user scroll once the
   * programmatic scroll has settled.
   */
  pin: (id: string) => void;
}

/**
 * Returns which of the given element `ids` is the current section: the last
 * one whose top edge has scrolled past `offset`. When the scroll root hits
 * the bottom, the last heading wins even if it never reached the offset line
 * (short final sections would otherwise never become active).
 */
export function computeActiveHeading(
  ids: readonly string[],
  root: HTMLElement | null,
  offset: number,
): string | null {
  if (typeof document === "undefined" || ids.length === 0) return null;

  const rootTop = root ? root.getBoundingClientRect().top : 0;
  const scrollTop = root ? root.scrollTop : window.scrollY;
  const clientHeight = root ? root.clientHeight : window.innerHeight;
  const scrollHeight = root
    ? root.scrollHeight
    : document.documentElement.scrollHeight;

  const present = ids.filter((id) => document.getElementById(id) !== null);
  if (present.length === 0) return null;

  const scrollable = scrollHeight > clientHeight + 1;
  if (scrollable && scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2) {
    return present[present.length - 1] ?? null;
  }

  let current: string = present[0] as string;
  for (const id of present) {
    const el = document.getElementById(id) as HTMLElement;
    if (el.getBoundingClientRect().top - rootTop <= offset + 1) current = id;
    else break;
  }
  return current;
}

/**
 * Scroll-spy hook behind `<TableOfContents>`. Tracks which heading in a page
 * (or scroll container) the reader is currently on. Scroll handling is
 * batched with `requestAnimationFrame`.
 */
export function useActiveHeading(
  ids: readonly string[],
  { containerRef, offset = 80, enabled = true }: UseActiveHeadingOptions = {},
): UseActiveHeadingResult {
  const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null);
  const pinnedRef = useRef<{ id: string; settled: boolean } | null>(null);
  const idsKey = ids.join("\u0000");

  useEffect((): (() => void) | undefined => {
    if (!enabled || typeof window === "undefined") return undefined;
    const list = idsKey === "" ? [] : idsKey.split("\u0000");
    const root = containerRef?.current ?? null;
    const target: HTMLElement | Window = root ?? window;
    let frame = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const update = (): void => {
      frame = 0;
      setActiveId(computeActiveHeading(list, root, offset));
    };

    const onScroll = (): void => {
      const pinned = pinnedRef.current;
      if (pinned !== null) {
        if (!pinned.settled) {
          // Programmatic scroll still running: wait for it to go quiet.
          if (settleTimer !== undefined) clearTimeout(settleTimer);
          settleTimer = setTimeout((): void => {
            if (pinnedRef.current !== null) pinnedRef.current.settled = true;
          }, 150);
          return;
        }
        pinnedRef.current = null;
      }
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return (): void => {
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      if (settleTimer !== undefined) clearTimeout(settleTimer);
    };
  }, [idsKey, containerRef, offset, enabled]);

  const pin = (id: string): void => {
    pinnedRef.current = { id, settled: false };
    setActiveId(id);
    // If the target is already in place no scroll event fires; settle soon.
    setTimeout((): void => {
      if (pinnedRef.current?.id === id) pinnedRef.current.settled = true;
    }, 1000);
  };

  return { activeId, pin };
}
