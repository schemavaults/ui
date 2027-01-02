import type { Meta, StoryObj } from "@storybook/react";
import { useRef, useState, type ReactElement, type RefObject } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { TableOfContents, type TableOfContentsItem } from "./table-of-contents";
import {
  tableOfContentsColorIds,
  tableOfContentsSizeIds,
  tableOfContentsVariantIds,
  type TableOfContentsColor,
  type TableOfContentsSize,
  type TableOfContentsVariant,
} from "./table-of-contents-variants";

const ITEMS: TableOfContentsItem[] = [
  { id: "toc-overview", label: "Overview", level: 2 },
  { id: "toc-install", label: "Installation", level: 2 },
  { id: "toc-install-cli", label: "Using the CLI", level: 3 },
  { id: "toc-install-api", label: "Using the REST API", level: 3 },
  { id: "toc-versioning", label: "Schema versioning", level: 2 },
  { id: "toc-versioning-pin", label: "Pinning a revision", level: 3 },
  { id: "toc-webhooks", label: "Webhooks", level: 2 },
  { id: "toc-limits", label: "Rate limits", level: 2 },
];

const PARAGRAPH =
  "SchemaVaults stores every version of your schemas, so a breaking change can always be traced back to the commit that introduced it. " +
  "Each vault keeps an append-only history of revisions signed by the API key that published them, and consumers can pin the exact revision they validate against.";

interface DocsPageProps {
  variant?: TableOfContentsVariant;
  color?: TableOfContentsColor;
  size?: TableOfContentsSize;
  offset?: number;
  maxDepth?: number;
  title?: string;
  onActiveIdChange?: (id: string | null) => void;
  onItemClick?: (item: TableOfContentsItem) => void;
}

/**
 * A docs-style page: a scrollable article on the left, the table of contents
 * in a sidebar on the right. The sections live in a scroll container (passed
 * as `containerRef`) so the demo stays inside the Storybook canvas; in an app
 * you would usually omit `containerRef` and let it track the window.
 */
function DocsPage({
  variant,
  color,
  size,
  offset = 16,
  maxDepth,
  title,
  onActiveIdChange,
  onItemClick,
}: DocsPageProps): ReactElement {
  const containerRef: RefObject<HTMLDivElement | null> =
    useRef<HTMLDivElement | null>(null);
  return (
    <div className="grid w-full max-w-4xl grid-cols-[1fr_220px] gap-8 rounded-lg border border-border bg-card p-6 shadow-sm">
      <div
        ref={containerRef}
        data-testid="toc-scroll-container"
        className="h-[440px] overflow-y-auto pr-4"
      >
        <article className="space-y-4 pb-40">
          {ITEMS.map((item) => {
            const Heading = item.level === 3 ? "h3" : "h2";
            return (
              <section key={item.id} className="space-y-3">
                <Heading
                  id={item.id}
                  className={
                    item.level === 3
                      ? "pt-2 text-base font-semibold text-foreground"
                      : "pt-4 text-xl font-bold text-foreground"
                  }
                >
                  {item.label}
                </Heading>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {PARAGRAPH}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {PARAGRAPH}
                </p>
              </section>
            );
          })}
        </article>
      </div>
      <aside>
        <TableOfContents
          items={ITEMS}
          containerRef={containerRef}
          variant={variant}
          color={color}
          size={size}
          offset={offset}
          maxDepth={maxDepth}
          title={title}
          onActiveIdChange={onActiveIdChange}
          onItemClick={onItemClick}
        />
      </aside>
    </div>
  );
}

const meta = {
  title: "Navigation/Table Of Contents",
  component: DocsPage,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "An **On this page** list with a built-in scroll-spy. The entry for the section being read is highlighted (`aria-current=\"location\"`) as the window or a `containerRef` scroll container scrolls, and clicking an entry smoothly scrolls to its section — instantly under `prefers-reduced-motion`. " +
          "Set `offset` to the height of any sticky header. Nested headings are indented by `level`. " +
          "The spy is also exported on its own as the `useActiveHeading(ids, options)` hook. " +
          "Pair it with [ScrollProgress](?path=/docs/motion-effects-scrollprogress--docs) for long-form docs pages.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    variant: { options: tableOfContentsVariantIds, control: { type: "radio" } },
    color: { options: tableOfContentsColorIds, control: { type: "radio" } },
    size: { options: tableOfContentsSizeIds, control: { type: "radio" } },
    offset: { control: { type: "number", min: 0, max: 200 } },
    maxDepth: { control: { type: "number", min: 1, max: 3 } },
    title: { control: { type: "text" } },
  },
  args: {
    variant: "line",
    color: "brand",
    size: "md",
    offset: 16,
    title: "On this page",
    onActiveIdChange: fn(),
    onItemClick: fn(),
  },
} satisfies Meta<typeof DocsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }): Promise<void> => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Table of contents" });
    const links = within(nav).getAllByRole("link");
    await expect(links).toHaveLength(ITEMS.length);

    // The first section is active before any scrolling.
    await expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "location",
    );

    // Clicking an entry scrolls the container and activates that entry.
    const webhooks = within(nav).getByRole("link", { name: "Webhooks" });
    await userEvent.click(webhooks);
    await expect(args.onItemClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "toc-webhooks" }),
    );
    await expect(webhooks).toHaveAttribute("aria-current", "location");
    const container = canvas.getByTestId("toc-scroll-container");
    await waitFor(() => expect(container.scrollTop).toBeGreaterThan(0));
    await expect(
      within(nav).getByRole("link", { name: "Overview" }),
    ).not.toHaveAttribute("aria-current");
  },
};

export const ScrollSpy: Story = {
  name: "Scroll-spy follows the reader",
  parameters: { emulateReducedMotion: true },
  play: async ({ canvasElement, args }): Promise<void> => {
    const canvas = within(canvasElement);
    const container = canvas.getByTestId("toc-scroll-container");
    const nav = canvas.getByRole("navigation", { name: "Table of contents" });

    // Scroll the article so "Schema versioning" sits at the offset line.
    const heading = canvasElement.querySelector("#toc-versioning") as HTMLElement;
    container.scrollTop =
      heading.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      10;
    container.dispatchEvent(new Event("scroll"));

    await waitFor(() =>
      expect(
        within(nav).getByRole("link", { name: "Schema versioning" }),
      ).toHaveAttribute("aria-current", "location"),
    );
    await waitFor(() =>
      expect(args.onActiveIdChange).toHaveBeenLastCalledWith("toc-versioning"),
    );

    // Hitting the bottom activates the last (short) section.
    container.scrollTop = container.scrollHeight;
    container.dispatchEvent(new Event("scroll"));
    await waitFor(() =>
      expect(
        within(nav).getByRole("link", { name: "Rate limits" }),
      ).toHaveAttribute("aria-current", "location"),
    );
  },
};

export const Dot: Story = { args: { variant: "dot" } };

export const Pill: Story = { args: { variant: "pill", color: "primary" } };

export const TopLevelOnly: Story = {
  name: "Top level only (maxDepth)",
  args: { maxDepth: 1 },
  play: async ({ canvasElement }): Promise<void> => {
    const nav = within(canvasElement).getByRole("navigation");
    await expect(within(nav).getAllByRole("link")).toHaveLength(
      ITEMS.filter((item) => item.level === 2).length,
    );
  },
};

export const Small: Story = { args: { size: "sm", title: "Contents" } };

function VariantGallery(): ReactElement {
  const activeId = "toc-install-cli";
  return (
    <div className="flex flex-col gap-8">
      {tableOfContentsVariantIds.map((variant) => (
        <div key={variant} className="flex flex-col gap-2">
          <p className="font-mono text-xs text-muted-foreground">
            variant=&quot;{variant}&quot;
          </p>
          <div className="grid grid-cols-5 gap-6">
            {tableOfContentsColorIds.map((color) => (
              <TableOfContents
                key={color}
                items={ITEMS.slice(0, 5)}
                variant={variant}
                color={color}
                activeId={activeId}
                title={color}
                aria-label={`${variant} ${color}`}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export const AllVariants: Story = {
  name: "All variants × colors",
  render: (): ReactElement => <VariantGallery />,
};

function ControlledExample(): ReactElement {
  const [activeId, setActiveId] = useState<string | null>("toc-overview");
  return (
    <div className="flex gap-8">
      <TableOfContents
        items={ITEMS}
        activeId={activeId}
        onItemClick={(item): void => setActiveId(item.id)}
        title="Controlled"
        variant="pill"
      />
      <p className="max-w-xs text-sm text-muted-foreground">
        With <code className="font-mono">activeId</code> set, the built-in
        scroll-spy is off and the parent decides what is active. Active:{" "}
        <code data-testid="controlled-active" className="font-mono text-foreground">
          {activeId}
        </code>
      </p>
    </div>
  );
}

export const Controlled: Story = {
  render: (): ReactElement => <ControlledExample />,
  play: async ({ canvasElement }): Promise<void> => {
    const canvas = within(canvasElement);
    // No sections exist on this page, so the click is left to the parent.
    await userEvent.click(canvas.getByRole("link", { name: "Webhooks" }));
    await expect(canvas.getByTestId("controlled-active")).toHaveTextContent(
      "toc-webhooks",
    );
    await expect(canvas.getByRole("link", { name: "Webhooks" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  },
};
