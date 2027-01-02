"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";

import { cn } from "@/lib/utils";
import {
  tableOfContentsDotVariants,
  tableOfContentsLinkVariants,
  tableOfContentsListVariants,
  type TableOfContentsColor,
  type TableOfContentsSize,
  type TableOfContentsVariant,
} from "./table-of-contents-variants";
import { useActiveHeading } from "./use-active-heading";

export interface TableOfContentsItem {
  /** The `id` of the heading/section element this entry links to. */
  id: string;
  /** What the entry reads as. */
  label: ReactNode;
  /**
   * Heading depth (e.g. `2` for an `<h2>`). Entries are indented relative to
   * the shallowest level in `items`. Defaults to `2`.
   */
  level?: number;
}

export interface TableOfContentsProps
  extends Omit<HTMLAttributes<HTMLElement>, "color" | "title"> {
  /** The sections to list, in document order. */
  items: readonly TableOfContentsItem[];
  /** Heading rendered above the list. Pass `null` to hide. */
  title?: ReactNode;
  /** Visual treatment of the list and its active entry. Defaults to `"line"`. */
  variant?: TableOfContentsVariant;
  /** Colour of the active entry. Defaults to `"brand"`. */
  color?: TableOfContentsColor;
  /** Text size. Defaults to `"md"`. */
  size?: TableOfContentsSize;
  /**
   * The scroll container the sections live in. When omitted, the window is
   * tracked and scrolled.
   */
  containerRef?: RefObject<HTMLElement | null>;
  /**
   * Distance in px from the top of the scroll root at which a section
   * becomes active, and where a clicked section is scrolled to. Set it to
   * the height of any sticky header. Defaults to `80`.
   */
  offset?: number;
  /** Controlled active id. When set, the built-in scroll-spy is disabled. */
  activeId?: string | null;
  /** Called when the scroll-spy moves to a new section. */
  onActiveIdChange?: (id: string | null) => void;
  /** Called when an entry is clicked, before scrolling. */
  onItemClick?: (item: TableOfContentsItem) => void;
  /**
   * Write the clicked section to `location.hash` (via `history.replaceState`,
   * so no extra history entries). Defaults to `false`.
   */
  updateHash?: boolean;
  /** Hide nested entries (deeper than the shallowest level). */
  maxDepth?: number;
  /** Extra classes for the `<ul>`. */
  listClassName?: string;
  ref?: Ref<HTMLElement>;
}

const INDENT_REM: Record<TableOfContentsVariant, number> = {
  line: 0.875,
  dot: 0.875,
  pill: 0.75,
};

const BASE_PADDING_REM: Record<TableOfContentsVariant, number> = {
  line: 0.875,
  dot: 0,
  pill: 0.625,
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * An "On this page" navigation list with a built-in scroll-spy: the entry
 * for the section currently being read is highlighted as the page (or a
 * scroll container) scrolls, and clicking an entry smoothly scrolls to its
 * section (instantly under `prefers-reduced-motion`).
 *
 * The active entry is exposed with `aria-current="location"`.
 */
function TableOfContents({
  items,
  title = "On this page",
  variant = "line",
  color = "brand",
  size = "md",
  containerRef,
  offset = 80,
  activeId: activeIdProp,
  onActiveIdChange,
  onItemClick,
  updateHash = false,
  maxDepth,
  className,
  listClassName,
  ref,
  "aria-label": ariaLabel,
  ...props
}: TableOfContentsProps): ReactElement {
  const isControlled = activeIdProp !== undefined;
  const ids = items.map((item) => item.id);
  const { activeId: spiedId, pin } = useActiveHeading(ids, {
    containerRef,
    offset,
    enabled: !isControlled,
  });
  const activeId = isControlled ? activeIdProp : spiedId;

  const onChangeRef = useRef(onActiveIdChange);
  useEffect((): void => {
    onChangeRef.current = onActiveIdChange;
  }, [onActiveIdChange]);
  const lastReported = useRef<string | null | undefined>(undefined);
  useEffect((): void => {
    if (isControlled || lastReported.current === spiedId) return;
    lastReported.current = spiedId;
    onChangeRef.current?.(spiedId);
  }, [spiedId, isControlled]);

  const minLevel = items.reduce(
    (min, item) => Math.min(min, item.level ?? 2),
    Number.POSITIVE_INFINITY,
  );
  const visible =
    maxDepth === undefined
      ? items
      : items.filter((item) => (item.level ?? 2) - minLevel < maxDepth);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, item: TableOfContentsItem): void => {
      onItemClick?.(item);
      if (event.defaultPrevented) return;
      const target = document.getElementById(item.id);
      if (target === null) return;
      event.preventDefault();

      const root = containerRef?.current ?? null;
      const behavior: ScrollBehavior = prefersReducedMotion()
        ? "auto"
        : "smooth";
      if (root !== null) {
        const top =
          target.getBoundingClientRect().top -
          root.getBoundingClientRect().top +
          root.scrollTop -
          offset;
        root.scrollTo({ top: Math.max(0, top), behavior });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, top), behavior });
      }

      if (!isControlled) pin(item.id);
      if (updateHash) {
        window.history.replaceState(null, "", `#${item.id}`);
      }
      // Move focus for keyboard & screen-reader users without re-scrolling.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    },
    [containerRef, offset, onItemClick, isControlled, pin, updateHash],
  );

  return (
    <nav
      ref={ref}
      aria-label={ariaLabel ?? "Table of contents"}
      data-slot="table-of-contents"
      className={cn("flex flex-col gap-3", className)}
      {...props}
    >
      {title !== null && (
        <p
          className={cn(
            "font-semibold text-foreground",
            size === "sm" ? "text-xs" : "text-sm",
          )}
        >
          {title}
        </p>
      )}
      <ul
        className={cn(
          tableOfContentsListVariants({ variant, size }),
          listClassName,
        )}
      >
        {visible.map((item) => {
          const depth = (item.level ?? 2) - minLevel;
          const active = item.id === activeId;
          const style: CSSProperties = {
            paddingLeft: `${BASE_PADDING_REM[variant] + depth * INDENT_REM[variant]}rem`,
          };
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                data-active={active}
                data-depth={depth}
                aria-current={active ? "location" : undefined}
                onClick={(event): void => handleClick(event, item)}
                className={tableOfContentsLinkVariants({ variant, color })}
                style={style}
              >
                {variant === "dot" && (
                  <span
                    aria-hidden="true"
                    className={tableOfContentsDotVariants({ color })}
                  />
                )}
                <span className="min-w-0 truncate">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { TableOfContents };
