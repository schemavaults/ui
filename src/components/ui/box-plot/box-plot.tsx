"use client";

import type {
  FocusEvent,
  HTMLAttributes,
  KeyboardEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { useId, useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import {
  chartPaintClass,
  getChartSeriesColorId,
  type ChartColorId,
  type ChartPaint,
} from "@/components/ui/chart-primitives/chart-colors";
import { ChartDataTable } from "@/components/ui/chart-primitives/chart-data-table";
import { formatChartNumber } from "@/components/ui/chart-primitives/chart-format";
import {
  cleanNumber,
  closestNiceStep,
  estimateLabelWidth,
  niceTicksWithin,
  thinLabels,
} from "@/components/ui/chart-primitives/chart-scale";
import {
  ChartLiveRegion,
  ChartTooltip,
  ChartTooltipRow,
} from "@/components/ui/chart-primitives/chart-tooltip";
import {
  useChartWidth,
  type ChartWidth,
} from "@/components/ui/chart-primitives/use-chart-width";

import {
  summarizeDistribution,
  type BoxPlotWhiskers,
  type DistributionSummary,
} from "./summarize-distribution";

/** One box: a named sample, given as raw values or a precomputed summary. */
export interface BoxPlotSeries {
  /** Stable id, used for React keys and colour. */
  id: string;
  /** Row label, drawn to the left of the box. */
  label: string;
  /** Raw values, summarized with `summarizeDistribution()`. */
  values?: readonly number[];
  /** A precomputed summary (e.g. from the server); wins over `values`. */
  summary?: DistributionSummary | null;
  /** Colour of this box; overrides `color` / `colorBySeries`. */
  color?: ChartColorId;
}

/** A vertical rule across every row, e.g. an SLO or a budget. */
export interface BoxPlotReference {
  value: number;
  /** Short label drawn above the rule, e.g. "SLO 300 ms". */
  label?: string;
  /** Defaults to `"destructive"`. */
  color?: ChartColorId;
}

export interface BoxPlotProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** The boxes, top to bottom. */
  series: ReadonlyArray<BoxPlotSeries>;
  /** Accessible label describing what the chart represents. */
  label: string;
  /**
   * Canvas width in pixels, or `"auto"` (the default) to fill the container
   * and redraw when it resizes.
   */
  width?: ChartWidth;
  /** Height of each row in pixels. Defaults to `44`. */
  rowHeight?: number;
  /** Colour of every box. Defaults to `"chart-1"`. */
  color?: ChartColorId;
  /** Paint each box its own categorical slot (chart-1, chart-2 …) instead. */
  colorBySeries?: boolean;
  /** How far whiskers reach when summarizing `values`. Defaults to `"tukey"`. */
  whiskers?: BoxPlotWhiskers;
  /** The Tukey fence multiplier. Defaults to `1.5`. */
  iqrMultiplier?: number;
  /** Draw a diamond at the mean. Defaults to `true`. */
  showMean?: boolean;
  /** Draw outliers as hollow dots. Defaults to `true`. */
  showOutliers?: boolean;
  /**
   * Fix the value axis, e.g. `[0, 1000]`. Defaults to nice bounds around
   * every whisker (and outlier, when shown).
   */
  domain?: readonly [number, number];
  /** A vertical reference rule. */
  reference?: BoxPlotReference;
  /** Format a value for ticks and the readout. */
  formatValue?: (value: number) => string;
  /** Show the hover / focus readout. Defaults to `true`. */
  showTooltip?: boolean;
  /** Text rendered when no series has data. */
  emptyMessage?: string;
  /** Hold the current render at reduced opacity while new data loads. */
  loading?: boolean;
  ref?: Ref<HTMLDivElement>;
}

interface ResolvedRow {
  series: BoxPlotSeries;
  summary: DistributionSummary | null;
  paint: ChartPaint;
}

const MARGIN = { top: 12, right: 16, bottom: 28 } as const;
const FONT_PX: number = 11;
/** Gap between the row labels and the plot. */
const LABEL_GAP: number = 12;
/** Room each x-axis tick needs. */
const TICK_SPACING: number = 72;
const MAX_BOX_HEIGHT: number = 24;

/**
 * A horizontal box-and-whisker chart: for each named sample, the box spans
 * the middle half (Q1–Q3), a line marks the median, whiskers reach the most
 * extreme values within 1.5 × IQR (or the min / max) and anything past them
 * is a hollow outlier dot. A diamond marks the mean.
 *
 * Boxes share one value axis, so distributions compare at a glance — e.g.
 * latency per endpoint or region. Hover or the arrow keys read out a box's
 * full summary, and a visually hidden table lists every number.
 *
 * Pass raw `values` (summarized with `summarizeDistribution()`) or a
 * precomputed `summary`.
 */
function BoxPlot({
  series,
  label,
  width = "auto",
  rowHeight = 44,
  color = "chart-1",
  colorBySeries = false,
  whiskers = "tukey",
  iqrMultiplier = 1.5,
  showMean = true,
  showOutliers = true,
  domain,
  reference,
  formatValue = formatChartNumber,
  showTooltip = true,
  emptyMessage = "No data",
  loading = false,
  className,
  style,
  ref,
  ...props
}: BoxPlotProps): ReactElement {
  const chart = useChartWidth<HTMLDivElement>(width, 480, ref);
  const W: number | null = chart.width;
  const hintId: string = useId();
  const [activeState, setActive] = useState<number | null>(null);
  const [announce, setAnnounce] = useState<boolean>(false);

  const rows: ResolvedRow[] = useMemo(
    (): ResolvedRow[] =>
      series.map((entry: BoxPlotSeries, index: number): ResolvedRow => ({
        series: entry,
        summary:
          entry.summary !== undefined
            ? entry.summary
            : summarizeDistribution(entry.values ?? [], {
                whiskers,
                iqrMultiplier,
              }),
        paint: {
          colorId:
            entry.color ?? (colorBySeries ? getChartSeriesColorId(index) : color),
        },
      })),
    [series, whiskers, iqrMultiplier, colorBySeries, color],
  );

  const count: number = rows.length;
  const hasData: boolean = rows.some((row: ResolvedRow): boolean => row.summary !== null);
  const active: number | null =
    activeState !== null && activeState < count ? activeState : null;

  // ----- Value domain -------------------------------------------------------
  const extent: number[] = [];
  for (const row of rows) {
    const s: DistributionSummary | null = row.summary;
    if (!s) continue;
    extent.push(s.lowerWhisker, s.upperWhisker);
    if (showOutliers) extent.push(...s.outliers);
  }
  if (reference && Number.isFinite(reference.value)) extent.push(reference.value);

  const labelWidth: number = Math.ceil(
    Math.max(0, ...rows.map((row: ResolvedRow): number => estimateLabelWidth(row.series.label, 12))),
  );
  const marginLeft: number = Math.min(
    labelWidth + LABEL_GAP,
    Math.max(64, (W ?? 0) * 0.35),
  );
  const plotX0: number = marginLeft;
  const plotX1: number = Math.max(plotX0 + 1, (W ?? 0) - MARGIN.right);
  const plotW: number = plotX1 - plotX0;
  const tickTarget: number = Math.max(2, Math.floor(plotW / TICK_SPACING));

  let lo: number;
  let hi: number;
  if (domain) {
    [lo, hi] = domain;
  } else if (extent.length > 0) {
    const rawLo: number = Math.min(...extent);
    const rawHi: number = Math.max(...extent);
    const span: number = rawHi - rawLo || Math.abs(rawHi) || 1;
    const step: number = closestNiceStep(span, tickTarget);
    lo = cleanNumber(Math.floor(rawLo / step) * step);
    hi = cleanNumber(Math.ceil(rawHi / step) * step);
    if (hi <= lo) hi = lo + step;
  } else {
    lo = 0;
    hi = 1;
  }
  if (!(hi > lo)) hi = lo + 1;

  const project = (value: number): number =>
    plotX0 + ((Math.min(hi, Math.max(lo, value)) - lo) / (hi - lo)) * plotW;

  const plotY0: number = MARGIN.top + (reference?.label ? 14 : 0);
  const H: number = plotY0 + count * rowHeight + MARGIN.bottom;
  const plotY1: number = plotY0 + count * rowHeight;
  const boxH: number = Math.min(MAX_BOX_HEIGHT, rowHeight * 0.55);
  const rowMid = (index: number): number => plotY0 + (index + 0.5) * rowHeight;

  const ticks = thinLabels(
    niceTicksWithin(lo, hi, tickTarget).map((value: number) => ({
      x: project(value),
      value,
      text: formatValue(value),
    })),
    FONT_PX,
  );

  const readoutEnabled: boolean = showTooltip && hasData;
  const activeRow: ResolvedRow | undefined = active === null ? undefined : rows[active];

  const describe = (row: ResolvedRow): string => {
    const s: DistributionSummary | null = row.summary;
    if (!s) return `${row.series.label}: no data`;
    const outlierText: string =
      s.outliers.length > 0
        ? `, ${s.outliers.length} ${s.outliers.length === 1 ? "outlier" : "outliers"}`
        : "";
    return `${row.series.label}: median ${formatValue(s.median)}, middle half ${formatValue(s.q1)} – ${formatValue(s.q3)}, whiskers ${formatValue(s.lowerWhisker)} – ${formatValue(s.upperWhisker)}${outlierText}, ${s.count} values`;
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>): void => {
    if (!readoutEnabled) return;
    const last: number = count - 1;
    let next: number | null = active;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = active === null ? 0 : Math.min(last, active + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = active === null ? last : Math.max(0, active - 1);
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = last;
    } else if (event.key === "Escape") {
      next = null;
    } else {
      return;
    }
    event.preventDefault();
    setActive(next);
    setAnnounce(true);
  };

  const onBlur = (event: FocusEvent<SVGSVGElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setActive(null);
    }
  };

  const referenceX: number | null =
    reference && Number.isFinite(reference.value) && reference.value >= lo && reference.value <= hi
      ? project(reference.value)
      : null;
  const referencePaint: ChartPaint = { colorId: reference?.color ?? "destructive" };

  const plot: ReactElement | null =
    W === null ? null : (
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        aria-describedby={readoutEnabled ? hintId : undefined}
        tabIndex={readoutEnabled ? 0 : undefined}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onPointerLeave={(): void => setActive(null)}
        className="block overflow-visible rounded-sm text-[11px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {hasData ? (
          <g aria-hidden="true" data-slot="box-plot-value-axis" className="pointer-events-none select-none">
            {ticks.map((tick) => (
              <g key={`tick-${tick.value}`}>
                <line
                  x1={tick.x}
                  x2={tick.x}
                  y1={plotY0}
                  y2={plotY1}
                  strokeWidth={1}
                  className="stroke-border"
                />
                <text
                  x={tick.x}
                  y={plotY1 + 16}
                  textAnchor="middle"
                  className="fill-muted-foreground tabular-nums"
                >
                  {tick.text}
                </text>
              </g>
            ))}
            <line
              x1={plotX0}
              x2={plotX1}
              y1={plotY1}
              y2={plotY1}
              strokeWidth={1}
              className="stroke-muted-foreground/50"
            />
          </g>
        ) : null}

        {active !== null ? (
          <rect
            aria-hidden="true"
            x={0}
            y={plotY0 + active * rowHeight}
            width={W}
            height={rowHeight}
            rx={4}
            className="pointer-events-none fill-muted/60"
          />
        ) : null}

        <g data-slot="box-plot-boxes" className="pointer-events-none">
          {rows.map((row: ResolvedRow, index: number): ReactElement => {
            const s: DistributionSummary | null = row.summary;
            const cy: number = rowMid(index);
            const dimmed: boolean = active !== null && active !== index;
            const strokeClass: string | undefined = chartPaintClass(row.paint, "stroke");
            const fillClass: string | undefined = chartPaintClass(row.paint, "fill");
            return (
              <g
                key={row.series.id}
                data-slot="box-plot-row"
                data-series-id={row.series.id}
                className={cn("transition-opacity", dimmed && "opacity-40")}
              >
                <text
                  aria-hidden="true"
                  x={plotX0 - LABEL_GAP}
                  y={cy}
                  textAnchor="end"
                  dominantBaseline="central"
                  className="select-none fill-foreground text-xs"
                >
                  {row.series.label}
                </text>
                {s ? (
                  <g aria-hidden="true">
                    {/* Whiskers and caps */}
                    <line
                      x1={project(s.lowerWhisker)}
                      x2={project(s.q1)}
                      y1={cy}
                      y2={cy}
                      strokeWidth={1.5}
                      className={strokeClass}
                    />
                    <line
                      x1={project(s.q3)}
                      x2={project(s.upperWhisker)}
                      y1={cy}
                      y2={cy}
                      strokeWidth={1.5}
                      className={strokeClass}
                    />
                    {[s.lowerWhisker, s.upperWhisker].map((value: number, capIndex: number) => (
                      <line
                        key={`cap-${capIndex}`}
                        data-slot="box-plot-whisker-cap"
                        x1={project(value)}
                        x2={project(value)}
                        y1={cy - boxH / 4}
                        y2={cy + boxH / 4}
                        strokeWidth={1.5}
                        className={strokeClass}
                      />
                    ))}
                    {/* Box: Q1 – Q3 */}
                    <rect
                      data-slot="box-plot-box"
                      x={project(s.q1)}
                      y={cy - boxH / 2}
                      width={Math.max(2, project(s.q3) - project(s.q1))}
                      height={boxH}
                      rx={3}
                      fillOpacity={0.22}
                      strokeWidth={1.5}
                      className={cn(fillClass, strokeClass)}
                    />
                    {/* Median */}
                    <line
                      data-slot="box-plot-median"
                      x1={project(s.median)}
                      x2={project(s.median)}
                      y1={cy - boxH / 2}
                      y2={cy + boxH / 2}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      className="stroke-foreground"
                    />
                    {showMean ? (
                      <path
                        data-slot="box-plot-mean"
                        d={`M${project(s.mean)},${cy - 4}L${project(s.mean) + 4},${cy}L${project(s.mean)},${cy + 4}L${project(s.mean) - 4},${cy}Z`}
                        strokeWidth={1.25}
                        className="fill-background stroke-foreground"
                      />
                    ) : null}
                    {showOutliers
                      ? s.outliers.map((value: number, outlierIndex: number) => (
                          <circle
                            key={`outlier-${outlierIndex}`}
                            data-slot="box-plot-outlier"
                            cx={project(value)}
                            cy={cy}
                            r={3}
                            strokeWidth={1.5}
                            className={cn("fill-background", strokeClass)}
                          />
                        ))
                      : null}
                  </g>
                ) : (
                  <text
                    aria-hidden="true"
                    x={plotX0 + 4}
                    y={cy}
                    dominantBaseline="central"
                    className="fill-muted-foreground italic"
                  >
                    No data
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {referenceX !== null && reference ? (
          <g aria-hidden="true" data-slot="box-plot-reference" className="pointer-events-none select-none">
            <line
              x1={referenceX}
              x2={referenceX}
              y1={plotY0 - 2}
              y2={plotY1}
              strokeWidth={1.5}
              strokeDasharray="4 3"
              className={chartPaintClass(referencePaint, "stroke")}
            />
            {reference.label ? (
              <text
                x={referenceX}
                y={plotY0 - 6}
                textAnchor="middle"
                className={cn("font-medium", chartPaintClass(referencePaint, "fill"))}
              >
                {reference.label}
              </text>
            ) : null}
          </g>
        ) : null}

        {readoutEnabled
          ? rows.map((row: ResolvedRow, index: number) => (
              <rect
                key={`hit-${row.series.id}`}
                aria-hidden="true"
                x={0}
                y={plotY0 + index * rowHeight}
                width={W}
                height={rowHeight}
                fill="transparent"
                onPointerEnter={(): void => {
                  setActive(index);
                  setAnnounce(false);
                }}
              />
            ))
          : null}

        {!hasData ? (
          <text
            x={W / 2}
            y={H / 2}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-muted-foreground text-sm"
          >
            {emptyMessage}
          </text>
        ) : null}
      </svg>
    );

  const activeSummary: DistributionSummary | null | undefined = activeRow?.summary;
  const tooltip: ReactNode =
    showTooltip && activeRow && activeSummary && active !== null && W !== null ? (
      <ChartTooltip
        x={project(activeSummary.median)}
        y={rowMid(active) - boxH / 2}
        containerWidth={W}
      >
        <div className="mb-1 font-medium">{activeRow.series.label}</div>
        <ChartTooltipRow
          value={formatValue(activeSummary.median)}
          label="median"
          colorClassName={chartPaintClass(activeRow.paint, "bg")}
        />
        <ChartTooltipRow
          value={`${formatValue(activeSummary.q1)} – ${formatValue(activeSummary.q3)}`}
          label="middle 50%"
        />
        <ChartTooltipRow
          value={`${formatValue(activeSummary.lowerWhisker)} – ${formatValue(activeSummary.upperWhisker)}`}
          label="whiskers"
        />
        {showMean ? (
          <ChartTooltipRow value={formatValue(activeSummary.mean)} label="mean" />
        ) : null}
        <div className="mt-0.5 text-muted-foreground tabular-nums">
          n = {formatChartNumber(activeSummary.count)}
          {activeSummary.outliers.length > 0
            ? ` · ${activeSummary.outliers.length} ${activeSummary.outliers.length === 1 ? "outlier" : "outliers"}`
            : ""}
        </div>
      </ChartTooltip>
    ) : null;

  return (
    <div
      ref={chart.ref}
      data-slot="box-plot"
      aria-busy={loading || undefined}
      className={cn(
        "relative flex flex-col gap-1 transition-opacity",
        chart.rootClassName,
        loading && "opacity-60",
        className,
      )}
      style={{ ...chart.rootStyle, ...style }}
      {...props}
    >
      <div data-slot="box-plot-plot" className="relative w-full shrink-0" style={{ height: H }}>
        {plot}
        {readoutEnabled && W !== null ? (
          <>
            <span id={hintId} hidden>
              Use the arrow keys to read each box.
            </span>
            <ChartLiveRegion
              message={announce && activeRow ? describe(activeRow) : ""}
            />
          </>
        ) : null}
        {tooltip}
      </div>

      {W !== null && hasData ? (
        <ChartDataTable
          caption={label}
          columns={["Series", "Min", "Q1", "Median", "Q3", "Max", "Mean", "Outliers", "Count"]}
          rows={rows.map((row: ResolvedRow) => {
            const s: DistributionSummary | null = row.summary;
            return {
              key: row.series.id,
              cells: s
                ? [
                    row.series.label,
                    formatValue(s.min),
                    formatValue(s.q1),
                    formatValue(s.median),
                    formatValue(s.q3),
                    formatValue(s.max),
                    formatValue(s.mean),
                    formatChartNumber(s.outliers.length),
                    formatChartNumber(s.count),
                  ]
                : [row.series.label, "—", "—", "—", "—", "—", "—", "—", "0"],
            };
          })}
        />
      ) : null}
    </div>
  );
}
BoxPlot.displayName = "BoxPlot";

export { BoxPlot };
