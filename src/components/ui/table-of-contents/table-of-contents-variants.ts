import { cva } from "class-variance-authority";

/** How the active entry is marked. */
export const tableOfContentsVariantIds = [
  "line",
  "dot",
  "pill",
] as const satisfies readonly string[];
export type TableOfContentsVariant =
  (typeof tableOfContentsVariantIds)[number];

/** Theme color used to highlight the active entry. */
export const tableOfContentsColorIds = [
  "primary",
  "foreground",
  "brand",
  "warning",
  "destructive",
] as const satisfies readonly string[];
export type TableOfContentsColor = (typeof tableOfContentsColorIds)[number];

export const tableOfContentsSizeIds = [
  "sm",
  "md",
] as const satisfies readonly string[];
export type TableOfContentsSize = (typeof tableOfContentsSizeIds)[number];

export const tableOfContentsRootVariants = cva("flex flex-col gap-2", {
  variants: {
    size: {
      sm: "text-xs",
      md: "text-sm",
    } satisfies Record<TableOfContentsSize, string>,
  },
  defaultVariants: { size: "md" },
});

export const tableOfContentsListVariants = cva("flex flex-col", {
  variants: {
    variant: {
      // The track the active marker sits on.
      line: "border-l border-border",
      dot: "gap-0.5",
      pill: "gap-0.5",
    } satisfies Record<TableOfContentsVariant, string>,
  },
  defaultVariants: { variant: "line" },
});

export const tableOfContentsLinkVariants = cva(
  "group/toc-link relative flex items-center gap-2 rounded-sm text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none data-[active]:font-medium",
  {
    variants: {
      variant: {
        line: "-ml-px border-l-2 border-transparent pr-2",
        dot: "pr-2",
        pill: "rounded-md px-2 hover:bg-muted",
      } satisfies Record<TableOfContentsVariant, string>,
      size: {
        sm: "py-1",
        md: "py-1.5",
      } satisfies Record<TableOfContentsSize, string>,
      color: {
        primary: "data-[active]:text-primary",
        foreground: "data-[active]:text-foreground",
        brand: "data-[active]:text-schemavaults-brand-blue",
        warning: "data-[active]:text-warning",
        destructive: "data-[active]:text-destructive",
      } satisfies Record<TableOfContentsColor, string>,
    },
    compoundVariants: [
      // line: colored left bar
      { variant: "line", color: "primary", className: "data-[active]:border-primary" },
      { variant: "line", color: "foreground", className: "data-[active]:border-foreground" },
      { variant: "line", color: "brand", className: "data-[active]:border-schemavaults-brand-blue" },
      { variant: "line", color: "warning", className: "data-[active]:border-warning" },
      { variant: "line", color: "destructive", className: "data-[active]:border-destructive" },
      // pill: tinted background
      { variant: "pill", color: "primary", className: "data-[active]:bg-primary/10 data-[active]:hover:bg-primary/15" },
      { variant: "pill", color: "foreground", className: "data-[active]:bg-muted" },
      { variant: "pill", color: "brand", className: "data-[active]:bg-[color-mix(in_oklab,var(--schemavaults-brand-blue)_20%,transparent)] data-[active]:hover:bg-[color-mix(in_oklab,var(--schemavaults-brand-blue)_28%,transparent)]" },
      { variant: "pill", color: "warning", className: "data-[active]:bg-warning/15 data-[active]:hover:bg-warning/20" },
      { variant: "pill", color: "destructive", className: "data-[active]:bg-destructive/10 data-[active]:hover:bg-destructive/15" },
    ],
    defaultVariants: { variant: "line", size: "md", color: "primary" },
  },
);

/** The bullet drawn before each entry in the `dot` variant. */
export const tableOfContentsDotVariants = cva(
  "size-1.5 shrink-0 rounded-full bg-border transition-[background-color,transform] duration-150 motion-reduce:transition-none group-data-[active]/toc-link:scale-125",
  {
    variants: {
      color: {
        primary: "group-data-[active]/toc-link:bg-primary",
        foreground: "group-data-[active]/toc-link:bg-foreground",
        brand: "group-data-[active]/toc-link:bg-schemavaults-brand-blue",
        warning: "group-data-[active]/toc-link:bg-warning",
        destructive: "group-data-[active]/toc-link:bg-destructive",
      } satisfies Record<TableOfContentsColor, string>,
    },
    defaultVariants: { color: "primary" },
  },
);
