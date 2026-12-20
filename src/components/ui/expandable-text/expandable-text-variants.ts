import { cva } from "class-variance-authority";

/** How the "Show more" / "Show less" toggle is drawn. */
export const expandableTextToggleVariantIds = [
  "link",
  "muted",
  "button",
] as const satisfies readonly string[];
export type ExpandableTextToggleVariant =
  (typeof expandableTextToggleVariantIds)[number];

/**
 * The surface the text sits on. The collapsed fade blends into this color, so
 * it must match the parent's background or the gradient shows up as a smudge.
 * `"none"` turns the fade off entirely.
 */
export const expandableTextFadeIds = [
  "background",
  "card",
  "muted",
  "popover",
  "none",
] as const satisfies readonly string[];
export type ExpandableTextFade = (typeof expandableTextFadeIds)[number];

export const expandableTextSizeIds = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly string[];
export type ExpandableTextSize = (typeof expandableTextSizeIds)[number];

export const expandableTextRootVariants = cva(
  "relative flex flex-col items-start gap-1 text-foreground",
  {
    variants: {
      size: {
        sm: "text-sm leading-5",
        md: "text-base leading-6",
        lg: "text-lg leading-7",
      } satisfies Record<ExpandableTextSize, string>,
    },
    defaultVariants: { size: "md" },
  },
);

export const expandableTextFadeVariants = cva(
  "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent transition-opacity duration-200 motion-reduce:transition-none",
  {
    variants: {
      fade: {
        background: "to-background",
        card: "to-card",
        muted: "to-muted",
        popover: "to-popover",
        none: "hidden",
      } satisfies Record<ExpandableTextFade, string>,
      size: {
        sm: "h-5",
        md: "h-6",
        lg: "h-7",
      } satisfies Record<ExpandableTextSize, string>,
    },
    defaultVariants: { fade: "background", size: "md" },
  },
);

export const expandableTextToggleVariants = cva(
  "inline-flex items-center gap-1 rounded-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200 motion-reduce:[&_svg]:transition-none",
  {
    variants: {
      toggleVariant: {
        link: "text-primary underline-offset-4 hover:underline",
        muted: "text-muted-foreground hover:text-foreground",
        button:
          "rounded-md border border-input bg-background px-2.5 py-1 text-foreground shadow-sm hover:bg-accent hover:text-accent-foreground",
      } satisfies Record<ExpandableTextToggleVariant, string>,
      size: {
        sm: "text-xs [&_svg]:size-3.5",
        md: "text-sm [&_svg]:size-4",
        lg: "text-base [&_svg]:size-4",
      } satisfies Record<ExpandableTextSize, string>,
    },
    defaultVariants: { toggleVariant: "link", size: "md" },
  },
);
