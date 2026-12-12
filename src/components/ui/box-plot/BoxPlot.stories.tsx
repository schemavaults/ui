import type { Meta, StoryObj } from "@storybook/react";
import type { ReactElement } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { chartColorIds } from "@/components/ui/chart-primitives/chart-colors";

import { BoxPlot, type BoxPlotSeries } from "./box-plot";
import { summarizeDistribution } from "./summarize-distribution";

function readoutOf(canvasElement: HTMLElement): HTMLElement | null {
  return canvasElement.querySelector<HTMLElement>('[data-slot="chart-tooltip"]');
}

/**
 * A deterministic latency-like sample: a body around `median`, a right skew
 * of `spread`, and `slow` pathological requests far out in the tail.
 */
function latencySample(median: number, spread: number, slow: number[] = []): number[] {
  const body: number[] = Array.from({ length: 200 }, (_, i): number => {
    const u: number = (i + 0.5) / 200;
    // Inverse of a skewed logistic-ish curve: tight below the median, long above.
    const z: number = Math.log(u / (1 - u));
    return Math.max(1, Math.round(median + (z < 0 ? z * spread * 0.35 : z * spread)));
  });
  return [...body, ...slow];
}

function formatMs(ms: number): string {
  if (Math.abs(ms) >= 1_000) {
    return `${(ms / 1_000).toLocaleString("en-US", { maximumFractionDigits: 2 })} s`;
  }
  return `${Math.round(ms).toLocaleString("en-US")} ms`;
}

const ENDPOINTS: BoxPlotSeries[] = [
  { id: "list-vaults", label: "GET /vaults", values: latencySample(42, 9, [310, 420]) },
  { id: "get-vault", label: "GET /vaults/:id", values: latencySample(28, 6, [190]) },
  { id: "create-vault", label: "POST /vaults", values: latencySample(118, 22, [610, 740, 905]) },
  { id: "put-secret", label: "PUT /secrets/:key", values: latencySample(86, 18) },
  { id: "rotate", label: "POST /keys/rotate", values: latencySample(240, 40, [1_180]) },
];

const meta = {
  title: "Charts & Graphs/BoxPlot",
  component: BoxPlot,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A horizontal box-and-whisker chart for comparing distributions — latency per endpoint, build times per runner, bundle sizes per release. Each row's box spans the middle half (Q1–Q3), the dark line is the median, the diamond is the mean, whiskers reach the furthest values within 1.5 × IQR (`whiskers=\"tukey\"`, the default) or the min / max (`whiskers=\"min-max\"`), and hollow dots are outliers.\n\nPass raw `values` per series (summarized with the exported `summarizeDistribution()`, type-7 quantiles) or a precomputed `summary` from the server. Boxes share one nice value axis; an optional `reference` draws a dashed rule such as an SLO. Hover or the arrow keys read out the full summary, and a visually hidden table lists every number. Pair it with the [Histogram](?path=/docs/charts-graphs-histogram--docs) when one distribution needs its full shape.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    color: { options: chartColorIds, control: { type: "select" } },
    whiskers: { options: ["tukey", "min-max"], control: { type: "inline-radio" } },
  },
  args: {
    label: "Request latency by endpoint",
    series: ENDPOINTS,
    formatValue: formatMs,
  },
  render: (args): ReactElement => (
    <div className="w-full max-w-3xl rounded-lg border bg-card p-4">
      <p className="mb-3 text-sm font-medium">Request latency by endpoint</p>
      <BoxPlot {...args} />
    </div>
  ),
} satisfies Meta<typeof BoxPlot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }): Promise<void> => {
    const canvas = within(canvasElement);
    const chart = canvas.getByRole("img", { name: "Request latency by endpoint" });

    expect(canvasElement.querySelectorAll('[data-slot="box-plot-box"]').length).toBe(5);
    expect(
      canvasElement.querySelectorAll('[data-slot="box-plot-outlier"]').length,
    ).toBeGreaterThan(0);

    chart.focus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => {
      const readout = readoutOf(canvasElement);
      expect(readout).toHaveTextContent("GET /vaults");
      expect(readout).toHaveTextContent("median");
      expect(readout).toHaveTextContent("n = 202");
      expect(canvas.getByRole("status")).toHaveTextContent(/^GET \/vaults: median/);
    });
    await userEvent.keyboard("{End}");
    await waitFor(() => {
      expect(readoutOf(canvasElement)).toHaveTextContent("POST /keys/rotate");
    });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(readoutOf(canvasElement)).toBeNull());

    const rows = canvasElement.querySelectorAll('[data-slot="chart-data-table"] tbody tr');
    expect(rows.length).toBe(ENDPOINTS.length);
  },
};

export const ColorBySeries: Story = {
  args: { colorBySeries: true },
  parameters: {
    docs: {
      description: {
        story: "`colorBySeries` paints each box its own categorical slot (chart-1, chart-2 …).",
      },
    },
  },
};

export const WithReference: Story = {
  args: {
    reference: { value: 300, label: "SLO 300 ms" },
  },
  parameters: {
    docs: {
      description: {
        story:
          "A `reference` draws a dashed rule across every row — here a 300 ms latency SLO, so the endpoints whose tails cross it stand out.",
      },
    },
  },
};

export const MinMaxWhiskers: Story = {
  args: { whiskers: "min-max", showMean: false },
  parameters: {
    docs: {
      description: {
        story:
          "`whiskers=\"min-max\"` runs the whiskers to the extremes and draws no outlier dots; `showMean={false}` hides the diamond.",
      },
    },
  },
};

export const PrecomputedSummaries: Story = {
  args: {
    label: "Bundle size by release",
    formatValue: (kb: number): string => `${Math.round(kb)} kB`,
    color: "chart-3",
    series: [
      {
        id: "v1",
        label: "v1.0",
        summary: summarizeDistribution([180, 190, 205, 212, 220, 236, 260, 410]),
      },
      {
        id: "v2",
        label: "v1.1",
        summary: {
          count: 48,
          min: 150,
          q1: 172,
          median: 188,
          q3: 201,
          max: 240,
          mean: 189,
          lowerWhisker: 150,
          upperWhisker: 240,
          outliers: [],
        },
      },
      { id: "v3", label: "v1.2 (no builds yet)", summary: null },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          "Series can carry a precomputed `summary` instead of raw values (e.g. quantiles from the database). A `null` summary renders a \"No data\" row.",
      },
    },
  },
};

export const Narrow: Story = {
  args: { width: 340, rowHeight: 36 },
};

export const Empty: Story = {
  args: { series: [], emptyMessage: "No requests in this window" },
};
