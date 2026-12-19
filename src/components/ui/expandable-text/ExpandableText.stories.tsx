import type { Meta, StoryObj } from "@storybook/react";
import { useState, type ReactElement } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ExpandableText } from "./expandable-text";
import {
  expandableTextFadeIds,
  expandableTextSizeIds,
  expandableTextToggleVariantIds,
} from "./expandable-text-variants";

const LONG_TEXT =
  "SchemaVaults stores every version of your schemas, so a breaking change can always be traced back to the commit that introduced it. " +
  "Each vault keeps an append-only history of schema revisions, signed by the API key that published them. " +
  "When a consumer pins a version, SchemaVaults validates incoming payloads against that exact revision, " +
  "and flags any drift between producers and consumers before it reaches production. " +
  "Retention policies, webhooks and per-environment access controls can be configured per vault from the dashboard.";

const SHORT_TEXT = "A short description that fits on a single line.";

const meta = {
  title: "Data Display/Expandable Text",
  component: ExpandableText,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Long text clamped to a fixed number of `lines`, with a **Show more** toggle that only appears when the content actually overflows. " +
          "Overflow is re-measured with a `ResizeObserver`, so the toggle appears/disappears as the container resizes. " +
          "Set `fade` to the surface the text sits on (`card` inside a Card) so the gradient blends in. " +
          "For whole panels of content, use [Collapsible](?path=/docs/layout-collapsible--docs) instead.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    lines: { control: { type: "number", min: 1, max: 10 } },
    size: { options: expandableTextSizeIds, control: { type: "radio" } },
    fade: { options: expandableTextFadeIds, control: { type: "radio" } },
    toggleVariant: {
      options: expandableTextToggleVariantIds,
      control: { type: "radio" },
    },
    showToggleIcon: { control: { type: "boolean" } },
    hideCollapse: { control: { type: "boolean" } },
    expandLabel: { control: { type: "text" } },
    collapseLabel: { control: { type: "text" } },
    children: { control: { type: "text" } },
  },
  args: {
    children: LONG_TEXT,
    lines: 3,
    size: "md",
    fade: "background",
    toggleVariant: "link",
    showToggleIcon: true,
    hideCollapse: false,
    onExpandedChange: fn(),
  },
  decorators: [
    (Story): ReactElement => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ExpandableText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByRole("button", { name: /show more/i });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);
    await expect(args.onExpandedChange).toHaveBeenCalledWith(true);
    const collapse = canvas.getByRole("button", { name: /show less/i });
    await expect(collapse).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(collapse);
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(false);
  },
};

export const ShortTextHasNoToggle: Story = {
  args: { children: SHORT_TEXT },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(SHORT_TEXT)).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const SingleLine: Story = {
  args: { lines: 1, size: "sm" },
};

export const ToggleVariants: Story = {
  render: (args): ReactElement => (
    <div className="flex flex-col gap-8">
      {expandableTextToggleVariantIds.map((v) => (
        <div key={v} className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {v}
          </span>
          <ExpandableText {...args} toggleVariant={v} />
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args): ReactElement => (
    <div className="flex flex-col gap-8">
      {expandableTextSizeIds.map((s) => (
        <div key={s} className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {s}
          </span>
          <ExpandableText {...args} size={s} />
        </div>
      ))}
    </div>
  ),
};

export const InsideCard: Story = {
  args: { fade: "card", toggleVariant: "muted", size: "sm" },
  render: (args): ReactElement => (
    <Card>
      <CardHeader>
        <CardTitle>payments-api</CardTitle>
        <CardDescription>Vault description</CardDescription>
      </CardHeader>
      <CardContent>
        <ExpandableText {...args} />
      </CardContent>
    </Card>
  ),
};

export const OnMutedSurface: Story = {
  args: { fade: "muted", toggleVariant: "button", lines: 2 },
  render: (args): ReactElement => (
    <div className="rounded-lg bg-muted p-4">
      <ExpandableText {...args} />
    </div>
  ),
};

export const NoFade: Story = {
  args: { fade: "none" },
};

export const ReadMoreOneWay: Story = {
  args: { hideCollapse: true, expandLabel: "Read more", showToggleIcon: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /read more/i }),
    );
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const RichContent: Story = {
  args: {
    lines: 4,
    children: (
      <>
        <p>
          <strong>0.128.0</strong> — Added <code>BoxPlot</code>, a horizontal
          box-and-whisker chart with Tukey or min-max whiskers.
        </p>
        <p>
          Median, mean diamond and outlier dots are drawn on top, with an
          optional reference rule for SLO thresholds.
        </p>
        <p>
          A framework-free <code>summarizeDistribution()</code> helper is
          exported for server-side use, with unit tests.
        </p>
      </>
    ),
  },
};

function ControlledDemo(
  args: Story["args"],
): ReactElement {
  const [expanded, setExpanded] = useState<boolean>(false);
  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm text-muted-foreground">
        expanded: <code>{String(expanded)}</code>
      </span>
      <ExpandableText
        {...args}
        expanded={expanded}
        onExpandedChange={setExpanded}
      >
        {LONG_TEXT}
      </ExpandableText>
    </div>
  );
}

export const Controlled: Story = {
  render: (args): ReactElement => <ControlledDemo {...args} />,
};

export const ResponsiveToggle: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Drag the container's bottom-right corner: the toggle appears only once the text no longer fits in 2 lines.",
      },
    },
  },
  args: { lines: 2 },
  render: (args): ReactElement => (
    <div className="w-[28rem] max-w-full resize-x overflow-auto rounded-md border border-dashed border-border p-3">
      <ExpandableText {...args}>
        Short enough to fit on two lines at this width, but not when narrower.
      </ExpandableText>
    </div>
  ),
};
