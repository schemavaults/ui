import type { Meta, StoryObj } from "@storybook/react";
import type { ReactElement, ReactNode } from "react";
import { expect } from "storybook/test";

import { cn } from "@/lib/utils";

// Tailwind only generates the classes it can find in static source, so every
// class below is written out in full rather than assembled from parts.

interface GradientExample {
  label: string;
  className: string;
}

const DIRECTIONS: ReadonlyArray<GradientExample> = [
  {
    label: "To right",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue to-schemavaults-brand-red",
  },
  {
    label: "To bottom right",
    className:
      "bg-gradient-to-br from-schemavaults-brand-blue to-schemavaults-brand-red",
  },
  {
    label: "To bottom",
    className:
      "bg-gradient-to-b from-schemavaults-brand-blue to-schemavaults-brand-red",
  },
  {
    label: "To bottom left",
    className:
      "bg-gradient-to-bl from-schemavaults-brand-blue to-schemavaults-brand-red",
  },
];

const OPACITY_STEPS: ReadonlyArray<GradientExample> = [
  {
    label: "10%",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue/10 to-schemavaults-brand-red/10",
  },
  {
    label: "25%",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue/25 to-schemavaults-brand-red/25",
  },
  {
    label: "50%",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue/50 to-schemavaults-brand-red/50",
  },
  {
    label: "75%",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue/75 to-schemavaults-brand-red/75",
  },
  {
    label: "100%",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue to-schemavaults-brand-red",
  },
];

const COLOR_STOPS: ReadonlyArray<GradientExample> = [
  {
    label: "Fade out the blue",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue to-schemavaults-brand-blue/0",
  },
  {
    label: "Fade out the red",
    className:
      "bg-gradient-to-l from-schemavaults-brand-red to-schemavaults-brand-red/0",
  },
  {
    label: "Clear in the middle",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue/60 via-transparent to-schemavaults-brand-red/60",
  },
  {
    label: "Positioned stops",
    className:
      "bg-gradient-to-r from-schemavaults-brand-blue from-30% to-schemavaults-brand-red to-70%",
  },
];

const TINTED_SURFACE_CLASSNAME: string =
  "border border-schemavaults-brand-blue/30 bg-gradient-to-br from-schemavaults-brand-blue/15 to-schemavaults-brand-red/15";

const GRADIENT_TEXT_CLASSNAME: string =
  "bg-gradient-to-r from-schemavaults-brand-blue to-schemavaults-brand-red bg-clip-text text-transparent";

const GRADIENT_BORDER_CLASSNAME: string =
  "bg-gradient-to-r from-schemavaults-brand-blue to-schemavaults-brand-red p-0.5";

// Shows through the translucent gradients, so their alpha is visible.
const CHECKERBOARD_CLASSNAME: string =
  "bg-[repeating-conic-gradient(hsl(var(--muted-foreground)/0.25)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px]";

function ClassNames({ children }: { children: string }): ReactElement {
  return (
    <code className="flex flex-wrap gap-x-2 font-mono text-xs text-muted-foreground">
      {children.split(" ").map(
        (className): ReactElement => (
          // Only wrap between class names, not at the hyphens within them.
          <span key={className}>{className}</span>
        ),
      )}
    </code>
  );
}

interface GradientSwatchesProps {
  examples: ReadonlyArray<GradientExample>;
  /** Draw a checkerboard behind each swatch to reveal its transparency. */
  checkerboard?: boolean;
}

function GradientSwatches({
  examples,
  checkerboard = false,
}: GradientSwatchesProps): ReactElement {
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {examples.map(
        ({ label, className }): ReactElement => (
          <li key={label} className="flex min-w-0 flex-col gap-2">
            <div
              className={cn(
                "overflow-hidden rounded-lg border",
                checkerboard && CHECKERBOARD_CLASSNAME,
              )}
            >
              <div
                aria-hidden="true"
                data-testid="brand-gradient"
                className={cn("h-24", className)}
              />
            </div>
            <span className="text-sm font-medium">{label}</span>
            <ClassNames>{className}</ClassNames>
          </li>
        ),
      )}
    </ul>
  );
}

/** Renders the same content on the light theme and on the dark theme. */
function LightAndDark({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-lg border bg-background p-6 text-foreground">
        {children}
      </div>
      <div className="dark rounded-lg border bg-background p-6 text-foreground">
        {children}
      </div>
    </div>
  );
}

/**
 * A class Tailwind has no rule for is silently ignored, which leaves the
 * element without a background image. Checks that every gradient was generated.
 */
async function expectGradientsToRender(
  canvasElement: HTMLElement,
  expectedCount: number,
): Promise<void> {
  const backgrounds: string[] = Array.from(
    canvasElement.querySelectorAll<HTMLElement>(
      '[data-testid="brand-gradient"]',
    ),
  ).map((element): string => getComputedStyle(element).backgroundImage);

  await expect(backgrounds).toHaveLength(expectedCount);
  for (const background of backgrounds) {
    await expect(background).toContain("linear-gradient");
  }
  // No two examples may collapse into the same gradient, e.g. by an opacity
  // modifier being dropped.
  await expect(new Set(backgrounds).size).toBe(expectedCount);
}

const meta = {
  title: "Theme/Brand Gradients",
  component: GradientSwatches,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Gradients between the SchemaVaults brand colours, built from Tailwind's own gradient utilities: `from-`, `via-` and `to-` accept `schemavaults-brand-blue` and `schemavaults-brand-red`. From `@schemavaults/theme` 0.31.0 the brand colours also take an opacity modifier (`from-schemavaults-brand-blue/10`), so a gradient can be a soft tint or fade to nothing. Older versions of the theme generate no CSS for those classes. See [Colors](?path=/docs/theme-colors--docs) for the flat swatches.",
      },
    },
  },
  argTypes: {
    examples: { control: false },
  },
  args: {
    examples: DIRECTIONS,
  },
} satisfies Meta<typeof GradientSwatches>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Brand blue to brand red at full strength, in different directions. */
export const Directions: Story = {
  play: async ({ canvasElement }): Promise<void> => {
    await expectGradientsToRender(canvasElement, DIRECTIONS.length);
  },
};

/**
 * The same gradient with an opacity modifier on both ends. The checkerboard
 * shows how much of the page comes through.
 */
export const Opacity: Story = {
  args: {
    examples: OPACITY_STEPS,
    checkerboard: true,
  },
  play: async ({ canvasElement }): Promise<void> => {
    await expectGradientsToRender(canvasElement, OPACITY_STEPS.length);
  },
};

/** Fade a brand colour out with `/0`, or move where the blend happens. */
export const ColorStops: Story = {
  args: {
    examples: COLOR_STOPS,
    checkerboard: true,
  },
  play: async ({ canvasElement }): Promise<void> => {
    await expectGradientsToRender(canvasElement, COLOR_STOPS.length);
  },
};

/**
 * A low-opacity gradient as a card background. It tints whatever is behind it,
 * so the same classes work on the light and the dark theme.
 */
export const TintedSurface: Story = {
  parameters: { controls: { disable: true } },
  render: (): ReactElement => (
    <LightAndDark>
      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg p-6",
          TINTED_SURFACE_CLASSNAME,
        )}
      >
        <h3 className="text-lg font-semibold">Your vault is ready</h3>
        <p className="text-sm">
          Invite your team, or start by adding your first schema.
        </p>
        <ClassNames>{TINTED_SURFACE_CLASSNAME}</ClassNames>
      </div>
    </LightAndDark>
  ),
};

/**
 * Clip the gradient to the glyphs with `bg-clip-text text-transparent`. Keep
 * it to large headings: the brand blue is too light for body text on white.
 */
export const GradientText: Story = {
  parameters: { controls: { disable: true } },
  render: (): ReactElement => (
    <LightAndDark>
      <div className="flex flex-col gap-4">
        <h3
          className={cn(
            "self-start text-4xl font-bold leading-tight",
            GRADIENT_TEXT_CLASSNAME,
          )}
        >
          SchemaVaults
        </h3>
        <ClassNames>{GRADIENT_TEXT_CLASSNAME}</ClassNames>
      </div>
    </LightAndDark>
  ),
};

/**
 * Put the gradient on a wrapper with a little padding and give the content its
 * own opaque background, and the gradient becomes the border.
 */
export const GradientBorder: Story = {
  parameters: { controls: { disable: true } },
  render: (): ReactElement => (
    <LightAndDark>
      <div className={cn("rounded-lg", GRADIENT_BORDER_CLASSNAME)}>
        <div className="flex flex-col gap-2 rounded-md bg-background p-6">
          <h3 className="text-lg font-semibold">Recommended plan</h3>
          <ClassNames>{GRADIENT_BORDER_CLASSNAME}</ClassNames>
        </div>
      </div>
    </LightAndDark>
  ),
};
