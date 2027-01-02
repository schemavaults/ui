import type { Meta, StoryObj } from "@storybook/react";
import { useRef, useState, type ReactElement } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { TableOfContents, type TableOfContentsProps } from "./table-of-contents";
import {
  tableOfContentsColorIds,
  tableOfContentsSizeIds,
  tableOfContentsVariantIds,
} from "./table-of-contents-variants";
import type { TableOfContentsItem } from "./table-of-contents";

const ITEMS: TableOfContentsItem[] = [
  { id: "toc-overview", label: "Overview", level: 1 },
  { id: "toc-install", label: "Installation", level: 1 },
  { id: "toc-install-bun", label: "With bun", level: 2 },
  { id: "toc-install-npm", label: "With npm", level: 2 },
  { id: "toc-vaults", label: "Creating a vault", level: 1 },
  { id: "toc-versions", label: "Publishing schema versions", level: 1 },
  { id: "toc-versions-pin", label: "Pinning a version", level: 2 },
  { id: "toc-webhooks", label: "Webhooks", level: 1 },
  { id: "toc-faq", label: "FAQ", level: 1 },
];

const PARAGRAPH =
  "SchemaVaults stores every version of your schemas, so a breaking change can always be traced back to the commit that introduced it. " +
  "Each vault keeps an append-only history of schema revisions, signed by the API key that published them. " +
  "Consumers pin a version and SchemaVaults validates payloads against that exact revision.";

const STICKY_HEADER_PX = 44;

type DemoProps = Omit<TableOfContentsProps, "scrollContainerRef" | "offset"> & {
  /** Story-only: also render a sticky header and pass its height as `offset`. */
  stickyHeader?: boolean;
};

/**
 * A docs-like page: a scrollable article with the table of contents beside
 * it. The article scrolls inside its own panel because the Storybook canvas
 * is an iframe whose window scroll is awkward to drive.
 */
function TableOfContentsDemo({
  stickyHeader = false,
  items,
  ...props
}: DemoProps): ReactElement {
  const scrollRef = useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-[760px] max-w-full gap-8 rounded-lg border border-border bg-background p-4 shadow-sm">
      <div
        ref={scrollRef}
        data-testid="toc-article"
        className="h-[420px] flex-1 overflow-y-auto rounded-md border border-border"
      >
        {stickyHeader ? (
          <div
            className="sticky top-0 z-10 flex items-center border-b border-border bg-background/95 px-5 text-sm font-medium backdrop-blur"
            style={{ height: STICKY_HEADER_PX }}
          >
            SchemaVaults Docs
          </div>
        ) : null}
        <article className="space-y-3 px-5 pb-[300px] pt-4 text-sm leading-relaxed text-muted-foreground">
          {items.map(
            (item: TableOfContentsItem): ReactElement =>
              (item.level ?? 1) === 1 ? (
                <section key={item.id} className="space-y-3">
                  <h2
                    id={item.id}
                    className="pt-4 text-lg font-semibold text-foreground"
                  >
                    {item.label}
                  </h2>
                  <p>{PARAGRAPH}</p>
                  <p>{PARAGRAPH}</p>
                </section>
              ) : (
                <section key={item.id} className="space-y-3">
                  <h3
                    id={item.id}
                    className="pt-2 text-base font-medium text-foreground"
                  >
                    {item.label}
                  </h3>
                  <p>{PARAGRAPH}</p>
                </section>
              ),
          )}
        </article>
      </div>
      <TableOfContents
        {...props}
        items={items}
        scrollContainerRef={scrollRef}
        offset={stickyHeader ? STICKY_HEADER_PX : 0}
        className="w-48 shrink-0 self-start"
      />
    </div>
  );
}

const meta = {
  title: "Navigation/Table Of Contents",
  component: TableOfContentsDemo,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          'An **"On this page"** navigation that lists a page\'s headings and highlights the one being read (scroll-spy). ' +
          "Clicking an entry smooth-scrolls to its heading (instant under `prefers-reduced-motion`) and moves focus there. " +
          "By default it follows the window's scroll; pass `scrollContainerRef` to follow a scrolling panel instead, and `offset` for the height of a sticky header. " +
          "Nested `level`s are indented. The scroll-tracking logic is also exported as the `useActiveHeading()` hook. " +
          "For a reading-progress bar, pair it with [ScrollProgress](?path=/docs/motion-effects-scrollprogress--docs).",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    variant: { options: tableOfContentsVariantIds, control: { type: "radio" } },
    color: { options: tableOfContentsColorIds, control: { type: "select" } },
    size: { options: tableOfContentsSizeIds, control: { type: "radio" } },
    title: { control: { type: "text" } },
    stickyHeader: { control: { type: "boolean" } },
    updateHash: { control: { type: "boolean" } },
  },
  args: {
    items: ITEMS,
    variant: "line",
    color: "primary",
    size: "md",
    title: "On this page",
    stickyHeader: false,
    onItemClick: fn(),
  },
} satisfies Meta<typeof TableOfContentsDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "On this page" });
    const links = within(nav).getAllByRole("link");
    await expect(links).toHaveLength(ITEMS.length);

    // Before scrolling, the first section is current.
    await waitFor(() =>
      expect(links[0]).toHaveAttribute("aria-current", "location"),
    );

    // Clicking an entry scrolls its heading to the top and makes it current.
    const webhooks = within(nav).getByRole("link", { name: "Webhooks" });
    await userEvent.click(webhooks);
    await expect(args.onItemClick).toHaveBeenCalledWith("toc-webhooks");
    await waitFor(
      () => expect(webhooks).toHaveAttribute("aria-current", "location"),
      { timeout: 3000 },
    );
    await expect(links[0]).not.toHaveAttribute("aria-current");
    await expect(canvasElement.ownerDocument.activeElement?.id).toBe(
      "toc-webhooks",
    );
  },
};

export const TracksScrolling: Story = {
  name: "Tracks Scrolling",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByTestId("toc-article");
    const heading = canvasElement.ownerDocument.getElementById(
      "toc-versions",
    ) as HTMLElement;

    // Scroll the article directly (no click) so the scroll-spy has to notice.
    article.scrollTop =
      heading.getBoundingClientRect().top -
      article.getBoundingClientRect().top +
      article.scrollTop;
    await waitFor(() =>
      expect(
        canvas.getByRole("link", { name: "Publishing schema versions" }),
      ).toHaveAttribute("aria-current", "location"),
    );

    // At the very bottom the last (short) section wins.
    article.scrollTop = article.scrollHeight;
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: "FAQ" })).toHaveAttribute(
        "aria-current",
        "location",
      ),
    );
  },
};

export const Dot: Story = { args: { variant: "dot" } };

export const Pill: Story = { args: { variant: "pill" } };

export const BrandColor: Story = {
  name: "Brand Color",
  args: { variant: "pill", color: "brand" },
};

export const Small: Story = { args: { size: "sm", variant: "dot" } };

export const WithStickyHeader: Story = {
  name: "With Sticky Header (offset)",
  args: { stickyHeader: true },
  parameters: {
    docs: {
      description: {
        story:
          "The article has a 44px sticky header, passed as `offset`. Clicked headings land just below it instead of hiding underneath, and a heading only becomes current once it reaches the header's bottom edge.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByTestId("toc-article");
    await userEvent.click(canvas.getByRole("link", { name: "Creating a vault" }));
    const heading = canvasElement.ownerDocument.getElementById(
      "toc-vaults",
    ) as HTMLElement;
    await waitFor(
      () => {
        const top =
          heading.getBoundingClientRect().top -
          article.getBoundingClientRect().top;
        // The article's 1px border sits above the scrollport.
        expect(
          Math.abs(top - article.clientTop - STICKY_HEADER_PX),
        ).toBeLessThanOrEqual(2);
      },
      { timeout: 3000 },
    );
    // The scroll-spy updates on the next animation frame after scrolling.
    await waitFor(() =>
      expect(
        canvas.getByRole("link", { name: "Creating a vault" }),
      ).toHaveAttribute("aria-current", "location"),
    );
  },
};

export const ColorVariants: Story = {
  name: "Color Variants",
  render: (): ReactElement => (
    <div className="flex flex-wrap gap-8 rounded-lg border border-border bg-background p-6">
      {tableOfContentsVariantIds.map((variant) => (
        <div key={variant} className="flex gap-6">
          {tableOfContentsColorIds.map((color) => (
            <TableOfContents
              key={color}
              items={ITEMS.slice(0, 4)}
              activeId="toc-install"
              variant={variant}
              color={color}
              size="sm"
              title={`${variant} / ${color}`}
              className="w-32"
            />
          ))}
        </div>
      ))}
    </div>
  ),
};

function ControlledDemo(): ReactElement {
  const [active, setActive] = useState<string>("toc-overview");
  return (
    <div className="flex items-start gap-8 rounded-lg border border-border bg-background p-6">
      <TableOfContents
        items={ITEMS}
        activeId={active}
        onItemClick={setActive}
        title="Settings"
        variant="pill"
        className="w-48"
      />
      <p className="w-56 text-sm text-muted-foreground">
        Controlled: <code data-testid="active-id">{active}</code>. Scroll
        tracking is off; the parent decides which entry is current.
      </p>
      {/* Headings the links point at, kept out of view. */}
      <div className="sr-only">
        {ITEMS.map((item) => (
          <span key={item.id} id={item.id}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export const Controlled: Story = {
  render: (): ReactElement => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("link", { name: "FAQ" }));
    await expect(canvas.getByTestId("active-id")).toHaveTextContent("toc-faq");
    await expect(canvas.getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  },
};
