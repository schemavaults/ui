"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  expandableTextFadeVariants,
  expandableTextRootVariants,
  expandableTextToggleVariants,
  type ExpandableTextFade,
  type ExpandableTextSize,
  type ExpandableTextToggleVariant,
} from "./expandable-text-variants";

export interface ExpandableTextProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The (potentially long) content to clamp. Plain text or inline/block nodes. */
  children: ReactNode;
  /** How many lines to show while collapsed. Defaults to `3`. */
  lines?: number;
  /** Controlled expanded state. */
  expanded?: boolean;
  /** Initial expanded state when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called whenever the toggle is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Text size; also sizes the toggle and the fade. Defaults to `"md"`. */
  size?: ExpandableTextSize;
  /**
   * The surface the text sits on, so the collapsed fade blends into it.
   * Use `"card"` inside a `<Card>`, `"none"` to rely on the ellipsis alone.
   * Defaults to `"background"`.
   */
  fade?: ExpandableTextFade;
  /** Look of the "Show more" toggle. Defaults to `"link"`. */
  toggleVariant?: ExpandableTextToggleVariant;
  /** Label of the toggle while collapsed. */
  expandLabel?: ReactNode;
  /** Label of the toggle while expanded. */
  collapseLabel?: ReactNode;
  /** Show a rotating chevron next to the toggle label. Defaults to `true`. */
  showToggleIcon?: boolean;
  /**
   * Hide the toggle once expanded, making expansion one-way ("Read more"
   * pattern for feeds). Defaults to `false`.
   */
  hideCollapse?: boolean;
  /** Extra classes for the clamped content element. */
  contentClassName?: string;
  /** Extra classes for the toggle button. */
  toggleClassName?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Reads the element's computed line height in px. Falls back to 1.5× the font
 * size when the line height is `normal` (which `parseFloat` can't read).
 */
function readLineHeightPx(el: HTMLElement): number {
  const style = window.getComputedStyle(el);
  const lineHeight = Number.parseFloat(style.lineHeight);
  if (Number.isFinite(lineHeight)) return lineHeight;
  const fontSize = Number.parseFloat(style.fontSize);
  return Number.isFinite(fontSize) ? fontSize * 1.5 : 24;
}

/**
 * Long text clamped to a fixed number of lines, with a "Show more" toggle
 * that only appears when the text actually overflows. Overflow is re-measured
 * with a `ResizeObserver`, so the toggle shows up or disappears as the
 * container is resized.
 */
function ExpandableText({
  children,
  lines = 3,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  size = "md",
  fade = "background",
  toggleVariant = "link",
  expandLabel = "Show more",
  collapseLabel = "Show less",
  showToggleIcon = true,
  hideCollapse = false,
  className,
  contentClassName,
  toggleClassName,
  ref,
  ...props
}: ExpandableTextProps): ReactElement {
  const clampLines = Math.max(1, Math.floor(lines));
  const [internalExpanded, setInternalExpanded] =
    useState<boolean>(defaultExpanded);
  const isControlled = expandedProp !== undefined;
  const expanded = isControlled ? expandedProp : internalExpanded;

  const contentRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState<boolean>(false);
  const contentId = `expandable-text-${useId()}`;

  // Measure whether the content is taller than the clamp. This works in both
  // states: while expanded, the full height is compared against the height
  // the clamp *would* allow, so the "Show less" toggle survives a resize.
  useLayoutEffect((): (() => void) | undefined => {
    const el = contentRef.current;
    if (el === null) return undefined;

    const measure = (): void => {
      const maxHeight = readLineHeightPx(el) * clampLines;
      // +1px tolerance for sub-pixel rounding of line boxes.
      setOverflowing(el.scrollHeight > maxHeight + 1);
    };

    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return (): void => observer.disconnect();
  }, [clampLines, children, size]);

  const toggle = useCallback((): void => {
    const next = !expanded;
    if (!isControlled) setInternalExpanded(next);
    onExpandedChange?.(next);
  }, [expanded, isControlled, onExpandedChange]);

  const clamped = !expanded && overflowing;
  const clampStyle: CSSProperties | undefined = expanded
    ? undefined
    : {
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: clampLines,
        overflow: "hidden",
      };

  const showToggle = overflowing && !(expanded && hideCollapse);

  return (
    <div
      ref={ref}
      data-slot="expandable-text"
      data-state={expanded ? "expanded" : "collapsed"}
      data-overflowing={overflowing ? "" : undefined}
      className={cn(expandableTextRootVariants({ size }), className)}
      {...props}
    >
      <div className="relative w-full">
        <div
          ref={contentRef}
          id={contentId}
          data-slot="expandable-text-content"
          style={clampStyle}
          className={cn("break-words [&>*+*]:mt-2", contentClassName)}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          data-slot="expandable-text-fade"
          className={cn(
            expandableTextFadeVariants({ fade, size }),
            clamped ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
      {showToggle ? (
        <button
          type="button"
          data-slot="expandable-text-toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={toggle}
          className={cn(
            expandableTextToggleVariants({ toggleVariant, size }),
            toggleClassName,
          )}
        >
          {expanded ? collapseLabel : expandLabel}
          {showToggleIcon ? (
            <ChevronDown
              aria-hidden="true"
              className={cn(expanded && "rotate-180")}
            />
          ) : null}
        </button>
      ) : null}
    </div>
  );
}

export { ExpandableText };
export default ExpandableText;
