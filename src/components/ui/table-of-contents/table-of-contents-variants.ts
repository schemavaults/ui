import { cva } from "class-variance-authority";

export const tableOfContentsVariantIds = [
  "line",
  "dot",
  "pill",
] as const satisfies string[];
export type TableOfContentsVariant = (typeof tableOfContentsVariantIds)[number];

export const tableOfContentsColorIds = [
  "brand",
  "primary",
  "foreground",
  "positive",
  "destructive",
] as const satisfies string[];
export type TableOfContentsColor = (typeof tableOfContentsColorIds)[number];

export const tableOfContentsSizeIds = ["sm", "md"] as const satisfies string[];
export type TableOfContentsSize = (typeof tableOfContentsSizeIds)[number];

/** The `<ul>` holding the links. The `line` variant draws the rail on it. */
export const tableOfContentsListVariants = cva("flex flex-col", {
  variants: {
    variant: {
      line: "border-l border-border",
      dot: "gap-0.5",
      pill: "gap-0.5",
    } satisfies Record<TableOfContentsVariant, string>,
    size: {
      sm: "text-xs",
      md: "text-sm",
    } satisfies Record<TableOfContentsSize, string>,
  },
  defaultVariants: { variant: "line", size: "md" },
});

/** A single link. `data-active` flips the active styles per colour. */
export const tableOfContentsLinkVariants = cva(
  [
    "group/toc-link flex items-center gap-2 text-muted-foreground no-underline",
    "transition-colors duration-200 motion-reduce:transition-none",
    "hover:text-foreground",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "data-[active=true]:font-medium",
  ],
  {
    variants: {
      variant: {
        line: "-ml-px border-l-2 border-transparent py-1 pr-2 hover:border-muted-foreground/40",
        dot: "rounded-sm py-1 pr-2",
        pill: "rounded-md px-2.5 py-1 hover:bg-muted",
      } satisfies Record<TableOfContentsVariant, string>,
      color: {
        brand:
          "data-[active=true]:text-schemavaults-brand-blue data-[active=true]:border-schemavaults-brand-blue",
        primary:
          "data-[active=true]:text-primary data-[active=true]:border-primary",
        foreground:
          "data-[active=true]:text-foreground data-[active=true]:border-foreground",
        positive:
          "data-[active=true]:text-green-600 data-[active=true]:border-green-600 dark:data-[active=true]:text-green-400 dark:data-[active=true]:border-green-400",
        destructive:
          "data-[active=true]:text-destructive data-[active=true]:border-destructive",
      } satisfies Record<TableOfContentsColor, string>,
    },
    compoundVariants: [
      {
        variant: "pill",
        color: "brand",
        className: "data-[active=true]:bg-[color-mix(in_srgb,var(--schemavaults-brand-blue)_12%,transparent)]",
      },
      {
        variant: "pill",
        color: "primary",
        className: "data-[active=true]:bg-primary/10",
      },
      {
        variant: "pill",
        color: "foreground",
        className: "data-[active=true]:bg-muted",
      },
      {
        variant: "pill",
        color: "positive",
        className: "data-[active=true]:bg-green-500/10",
      },
      {
        variant: "pill",
        color: "destructive",
        className: "data-[active=true]:bg-destructive/10",
      },
    ],
    defaultVariants: { variant: "line", color: "brand" },
  },
);

/** The marker drawn before each link in the `dot` variant. */
export const tableOfContentsDotVariants = cva(
  [
    "size-1.5 shrink-0 rounded-full bg-border",
    "transition-[background-color,transform] duration-200 motion-reduce:transition-none",
    "group-data-[active=true]/toc-link:scale-150",
  ],
  {
    variants: {
      color: {
        brand: "group-data-[active=true]/toc-link:bg-schemavaults-brand-blue",
        primary: "group-data-[active=true]/toc-link:bg-primary",
        foreground: "group-data-[active=true]/toc-link:bg-foreground",
        positive:
          "group-data-[active=true]/toc-link:bg-green-600 dark:group-data-[active=true]/toc-link:bg-green-400",
        destructive: "group-data-[active=true]/toc-link:bg-destructive",
      } satisfies Record<TableOfContentsColor, string>,
    },
    defaultVariants: { color: "brand" },
  },
);
