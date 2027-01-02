"use client";

import {
  useCallback,
  useId,
  useMemo,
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
  tableOfContentsRootVariants,
  type TableOfContentsColor,
  type TableOfContentsSize,
  type TableOfContentsVariant,
} from "./table-of-contents-variants";
import { useActiveHeading } from "./use-active-heading";

export interface TableOfContentsItem {
  /** The `id` of the heading element this entry links to. */
  id: string;
  /** Text shown in the list. */
  label: ReactNode;
  /**
   * Nesting depth, starting at `1` for top-level sections (an `<h2>` on most
   * pages). Deeper entries are indented. Defaults to `1`.
   */
  level?: number;
}

export interface TableOfContentsProps
  extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** The headings to list, in document order. */
  items: readonly TableOfContentsItem[];
  /**
   * Controlled active id. When set, scroll tracking is turned off and the
   * caller decides which entry is highlighted.
   */
  activeId?: string;
  /** Called when the active entry changes because of a click. */
  onItemClick?: (id: string) => void;
  /**
   * The element whose scroll position decides the active entry. Defaults to
   * the window.
   */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /**
   * Height in px of anything stuck to the top of the scroll area (a sticky
   * header). Headings count as reached at this line, and clicking an entry
   * scrolls its heading to just below it. Defaults to `0`.
   */
  offset?: number;
  /** Heading shown above the list. Pass `null` to hide it. */
  title?: ReactNode;
  /** How the active entry is marked. Defaults to `"line"`. */
  variant?: TableOfContentsVariant;
  /** Theme color of the active entry. Defaults to `"primary"`. */
  color?: TableOfContentsColor;
  /** Text size and row height. Defaults to `"md"`. */
  size?: TableOfContentsSize;
  /**
   * Write the clicked heading's `#id` into the URL with
   * `history.replaceState`. Defaults to `false`.
   */
  updateHash?: boolean;
  /** Extra classes for each link. */
  linkClassName?: string;
  ref?: Ref<HTMLElement>;
}

const INDENT_PER_LEVEL_REM = 0.75;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * An "On this page" navigation that lists a page's headings and highlights the
 * one currently in view (scroll-spy). Clicking an entry smooth-scrolls to its
 * heading, honouring `prefers-reduced-motion` and a sticky-header `offset`.
 */
function TableOfContents({
  items,
  activeId: activeIdProp,
  onItemClick,
  scrollContainerRef,
  offset = 0,
  title = "On this page",
  variant = "line",
  color = "primary",
  size = "md",
  updateHash = false,
  className,
  linkClassName,
  ref,
  "aria-label": ariaLabel,
  ...props
}: TableOfContentsProps): ReactElement {
  const titleId = `toc-title-${useId()}`;
  const ids = useMemo(
    (): string[] => items.map((item: TableOfContentsItem): string => item.id),
    [items],
  );
  const isControlled = activeIdProp !== undefined;
  const trackedId = useActiveHeading(ids, {
    scrollContainerRef,
    offset,
    disabled: isControlled,
  });
  const activeId = isControlled ? activeIdProp : trackedId;

  const minLevel = useMemo(
    (): number =>
      items.reduce(
        (min: number, item: TableOfContentsItem): number =>
          Math.min(min, item.level ?? 1),
        Number.POSITIVE_INFINITY,
      ),
    [items],
  );

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, id: string): void => {
      onItemClick?.(id);
      // Let modified clicks (open in new tab, etc.) behave natively.
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = document.getElementById(id);
      if (target === null) return;
      event.preventDefault();

      const root = scrollContainerRef?.current ?? null;
      const behavior: ScrollBehavior = prefersReducedMotion()
        ? "auto"
        : "smooth";
      if (root === null) {
        const top =
          target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior });
      } else {
        const top =
          target.getBoundingClientRect().top -
          root.getBoundingClientRect().top -
          root.clientTop +
          root.scrollTop -
          offset;
        root.scrollTo({ top, behavior });
      }
      // Move focus to the heading so keyboard and screen-reader users land
      // where sighted users do, without a second jump.
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
      if (updateHash) {
        window.history.replaceState(null, "", `#${id}`);
      }
    },
    [offset, onItemClick, scrollContainerRef, updateHash],
  );

  const hasTitle = title !== null && title !== undefined && title !== false;

  return (
    <nav
      ref={ref}
      data-slot="table-of-contents"
      aria-label={ariaLabel ?? (hasTitle ? undefined : "Table of contents")}
      aria-labelledby={ariaLabel === undefined && hasTitle ? titleId : undefined}
      className={cn(tableOfContentsRootVariants({ size }), className)}
      {...props}
    >
      {hasTitle ? (
        <p
          id={titleId}
          data-slot="table-of-contents-title"
          className="font-semibold text-foreground"
        >
          {title}
        </p>
      ) : null}
      <ul
        data-slot="table-of-contents-list"
        className={tableOfContentsListVariants({ variant })}
      >
        {items.map((item: TableOfContentsItem): ReactElement => {
          const active = item.id === activeId;
          const depth = Math.max(0, (item.level ?? 1) - minLevel);
          // The line variant's bar sits on the track, so its indent goes on
          // the link's padding; the others indent the whole row.
          const indentRem =
            (variant === "line" ? 0.75 : variant === "pill" ? 0.5 : 0) +
            depth * INDENT_PER_LEVEL_REM;
          return (
            <li key={item.id} data-level={item.level ?? 1}>
              <a
                href={`#${item.id}`}
                data-slot="table-of-contents-link"
                data-active={active ? "" : undefined}
                aria-current={active ? "location" : undefined}
                onClick={(event: MouseEvent<HTMLAnchorElement>): void =>
                  handleClick(event, item.id)
                }
                style={{ paddingLeft: `${indentRem}rem` }}
                className={cn(
                  tableOfContentsLinkVariants({ variant, size, color }),
                  depth > 0 && "data-[active]:font-normal",
                  linkClassName,
                )}
              >
                {variant === "dot" ? (
                  <span
                    aria-hidden="true"
                    data-slot="table-of-contents-dot"
                    className={tableOfContentsDotVariants({ color })}
                  />
                ) : null}
                <span className="min-w-0">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { TableOfContents };
