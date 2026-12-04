import { useEffect, useId, useRef, useState } from "react";

import { formatCompact, formatNumber, niceTicks } from "../format";

export interface IChartBucket {
  label: string;
  longLabel: string;
  partial: boolean;
}

export interface IChartSeries {
  name: string;
  values: number[];
  colour: string;
}

export interface IChartLegend {
  // Every series, including any the chart is filtered to hide.
  items: IChartSeries[];
  // The only series shown, or null to show them all.
  selected: string | null;
  onSelect: (name: string | null) => void;
  // For example "Show all channels".
  resetLabel: string;
}

type Props = {
  title: string;
  // What the chart shows, for screen readers.
  description: string;
  buckets: IChartBucket[];
  // The series to draw.
  series: IChartSeries[];
  unit: string;
  height?: number;
  // A legend whose items filter the chart when clicked.
  legend?: IChartLegend;
};

const MARGIN = { top: 24, right: 8, bottom: 28, left: 44 };
const DEFAULT_WIDTH = 640;
const MAX_BAR_WIDTH = 32;
const SEGMENT_GAP = 2;
// Totals use the pragma tertiary text size.
const TOTAL_FONT_REM = 0.75;

// Roughly how wide a total is, in em, to tell whether it fits above a bar.
const textWidthEm = (text: string) =>
  [...text].reduce((sum, char) => sum + (/[.,]/.test(char) ? 0.25 : 0.56), 0);

const rootFontSize = () =>
  parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

type Highlight = { series?: string; bucket?: number } | null;

const useElementWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) {
        setWidth(entry.contentRect.width);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
};

export const StackedBarChart = ({
  title,
  description,
  buckets,
  series,
  unit,
  height = 280,
  legend,
}: Props) => {
  const [ref, width] = useElementWidth();
  const id = useId();
  // The segment or series under the pointer. Everything else is dimmed.
  const [highlight, setHighlight] = useState<Highlight>(null);

  const totals = buckets.map((_, index) =>
    series.reduce((sum, item) => sum + (item.values[index] ?? 0), 0)
  );
  const ticks = niceTicks(Math.max(0, ...totals));
  const max = ticks[ticks.length - 1];
  const innerWidth = Math.max(width - MARGIN.left - MARGIN.right, 0);
  const innerHeight = height - MARGIN.top - MARGIN.bottom;
  const band = buckets.length ? innerWidth / buckets.length : 0;
  const barWidth = Math.min(MAX_BAR_WIDTH, band * 0.6);
  const y = (value: number) =>
    MARGIN.top + innerHeight - (value / max) * innerHeight;
  // Skip labels when bars are too narrow for them, so they don't overlap.
  const labelEvery = band > 0 ? Math.max(1, Math.ceil(48 / band)) : 1;
  // Totals above the bars, hidden when they would overlap.
  const widestTotal = Math.max(
    ...totals.map((total) => textWidthEm(formatCompact(total))),
    0
  );
  const showTotals = widestTotal * TOTAL_FONT_REM * rootFontSize() + 2 <= band;
  const dimmed = (name: string | null, index: number) =>
    highlight !== null &&
    ((name !== null &&
      highlight.series !== undefined &&
      highlight.series !== name) ||
      (highlight.bucket !== undefined && highlight.bucket !== index));
  const hasPartial = buckets.some((bucket) => bucket.partial);
  // While a series is highlighted, the number above each bar is that
  // series' value instead of the bar's total.
  const highlightedSeries = series.find(
    (item) => item.name === highlight?.series
  );
  const shownValue = (index: number) =>
    highlightedSeries ? (highlightedSeries.values[index] ?? 0) : totals[index];
  const unitFor = (value: number) =>
    value === 1 ? unit.replace(/s$/, "") : unit;

  return (
    <div className="p-stacked-bar-chart" ref={ref}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
        className={highlight ? "has-highlight" : undefined}
        onMouseLeave={() => setHighlight(null)}
      >
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{description}</desc>
        {ticks.map((tick) => (
          <g key={tick} aria-hidden="true">
            <line
              className="p-stacked-bar-chart__grid"
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text
              className="p-stacked-bar-chart__axis-label"
              x={MARGIN.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {formatCompact(tick)}
            </text>
          </g>
        ))}
        {buckets.map((bucket, index) => {
          const x = MARGIN.left + band * index + (band - barWidth) / 2;
          const centre = x + barWidth / 2;
          let stacked = 0;
          const showLabel = (buckets.length - 1 - index) % labelEvery === 0;

          return (
            <g
              key={bucket.longLabel}
              className={bucket.partial ? "is-partial" : undefined}
              data-testid="chart-bar"
            >
              {series.map((item) => {
                const value = item.values[index] ?? 0;
                if (!value) {
                  return null;
                }
                // A gap between stacked segments, as the data viz
                // guidelines ask, so colour isn't the only separator.
                const gap = stacked > 0 ? SEGMENT_GAP : 0;
                const top = y(stacked + value);
                const bottom = y(stacked) - gap;
                stacked += value;
                return (
                  <rect
                    key={item.name}
                    className={`p-stacked-bar-chart__segment${
                      dimmed(item.name, index) ? " is-dimmed" : ""
                    }`}
                    onMouseEnter={() =>
                      setHighlight(
                        series.length > 1
                          ? { series: item.name }
                          : { bucket: index }
                      )
                    }
                    x={x}
                    y={top}
                    width={barWidth}
                    height={Math.max(bottom - top, 0)}
                    fill={item.colour}
                  >
                    <title>
                      {series.length > 1
                        ? `${bucket.longLabel}, ${item.name}: ${formatNumber(value)} ${unitFor(value)}`
                        : `${bucket.longLabel}: ${formatNumber(value)} ${unitFor(value)}`}
                    </title>
                  </rect>
                );
              })}
              {showTotals && shownValue(index) > 0 && (
                <text
                  className={`p-stacked-bar-chart__total${
                    dimmed(null, index) ? " is-dimmed" : ""
                  }`}
                  x={centre}
                  y={y(totals[index]) - 6}
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  {formatCompact(shownValue(index))}
                </text>
              )}
              {showLabel && (
                <text
                  className="p-stacked-bar-chart__axis-label"
                  x={centre}
                  y={height - MARGIN.bottom + 18}
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  {bucket.label}
                </text>
              )}
            </g>
          );
        })}
        <line
          className="p-stacked-bar-chart__baseline"
          x1={MARGIN.left}
          x2={width - MARGIN.right}
          y1={y(0)}
          y2={y(0)}
        />
      </svg>
      {legend && legend.items.length > 1 && (
        <div className="p-stacked-bar-chart__legend">
          <div
            className="p-stacked-bar-chart__legend-items"
            role="group"
            aria-label="Show only one series"
            onMouseLeave={() => setHighlight(null)}
          >
            {legend.items.map((item) => {
              const isSelected = legend.selected === item.name;
              const isDimmed =
                (legend.selected !== null && !isSelected) ||
                (highlight?.series !== undefined &&
                  highlight.series !== item.name);
              return (
                <button
                  key={item.name}
                  type="button"
                  className={`p-stacked-bar-chart__legend-item${
                    isDimmed ? " is-dimmed" : ""
                  }`}
                  aria-pressed={isSelected}
                  title={
                    isSelected ? legend.resetLabel : `Show only ${item.name}`
                  }
                  onMouseEnter={() => {
                    if (legend.selected === null) {
                      setHighlight({ series: item.name });
                    }
                  }}
                  onClick={() => {
                    setHighlight(null);
                    legend.onSelect(isSelected ? null : item.name);
                  }}
                >
                  <span
                    className="p-stacked-bar-chart__swatch"
                    style={{ backgroundColor: item.colour }}
                    aria-hidden="true"
                  />
                  {item.name}
                </button>
              );
            })}
          </div>
          {legend.selected !== null && (
            <button
              type="button"
              className="p-button--base u-no-margin--bottom p-stacked-bar-chart__reset"
              onClick={() => legend.onSelect(null)}
            >
              {legend.resetLabel}
            </button>
          )}
        </div>
      )}
      {hasPartial && (
        <p className="p-deployment-stats__note u-text--muted u-no-margin--bottom">
          Lighter bars cover a period that isn&rsquo;t complete.
        </p>
      )}
    </div>
  );
};

export default StackedBarChart;
