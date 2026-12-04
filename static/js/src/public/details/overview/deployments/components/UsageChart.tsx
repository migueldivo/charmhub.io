import { useState } from "react";

import { DEFINITIONS } from "../definitions";
import { CHART_COLOURS, formatNumber, seriesColours } from "../format";
import type { ITimeline } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";
import SegmentedToggle from "./SegmentedToggle";
import StackedBarChart from "./StackedBarChart";

type Metric = "deployments" | "active_models";
type Range = "daily" | "weekly" | "monthly";

const PERIODS: Record<Range, { name: string; heading: string }> = {
  daily: { name: "day", heading: "Day" },
  weekly: { name: "week", heading: "Week" },
  monthly: { name: "month", heading: "Month" },
};

type Props = {
  timeline: {
    daily: ITimeline;
    weekly: ITimeline;
    monthly: ITimeline;
  };
};

export const UsageChart = ({ timeline }: Props) => {
  const [metric, setMetric] = useState<Metric>("deployments");
  const [range, setRange] = useState<Range>("daily");
  // A channel picked from the legend, to show on its own.
  const [selected, setSelected] = useState<string | null>(null);

  const data = timeline[range];
  const period = PERIODS[range].name;
  const isDeployments = metric === "deployments";
  const unit = isDeployments ? "deployments" : "active models";
  const title = isDeployments
    ? `Deployments per ${period}`
    : selected && data.active_models.some((item) => item.name === selected)
      ? `Active models per ${period}, ${selected}`
      : `Active models per ${period}, by channel`;

  const rawSeries = isDeployments
    ? [{ name: "Deployments", values: data.deployments }]
    : data.active_models;
  const colours = isDeployments
    ? [CHART_COLOURS[0]]
    : seriesColours(rawSeries.map((item) => item.name));
  const allSeries = rawSeries.map((item, index) => ({
    ...item,
    colour: colours[index],
  }));
  const selectedSeries = isDeployments
    ? undefined
    : allSeries.find((item) => item.name === selected);
  const series = selectedSeries ? [selectedSeries] : allSeries;
  const buckets = data.buckets.map((bucket) => ({
    label: bucket.label,
    longLabel: bucket.long_label,
    // Only totals are understated by an incomplete period, not averages.
    partial: isDeployments && bucket.partial,
  }));
  const totals = buckets.map((_, index) =>
    series.reduce((sum, item) => sum + (item.values[index] ?? 0), 0)
  );

  const peak = totals.indexOf(Math.max(...totals));
  const description = buckets.length
    ? `${title}, from ${buckets[0].longLabel} to ` +
      `${buckets[buckets.length - 1].longLabel}. Highest: ` +
      `${formatNumber(totals[peak])} ${unit} (${buckets[peak].longLabel}). ` +
      `Latest: ${formatNumber(totals[totals.length - 1])} ${unit}. ` +
      "The numbers are also in the table after the chart."
    : `${title}: no data.`;

  return (
    <div className="p-deployment-stats__chart">
      <div className="p-deployment-stats__chart-header">
        <HeadingWithInfo
          level={3}
          className="u-no-margin--bottom"
          info={{
            label: `About ${unit}`,
            message: isDeployments
              ? DEFINITIONS.deployments
              : DEFINITIONS.activeModels,
          }}
        >
          {title}
        </HeadingWithInfo>
        <div className="p-deployment-stats__controls">
          <SegmentedToggle
            label="Number shown"
            value={metric}
            onChange={(value) => {
              setMetric(value);
              setSelected(null);
            }}
            options={[
              { value: "deployments", label: "Deployments" },
              { value: "active_models", label: "Active models" },
            ]}
          />
          <SegmentedToggle
            label="Period"
            value={range}
            onChange={setRange}
            options={[
              { value: "daily", label: "30 days" },
              { value: "weekly", label: "12 weeks" },
              { value: "monthly", label: "12 months" },
            ]}
          />
        </div>
      </div>
      <StackedBarChart
        title={title}
        description={description}
        buckets={buckets}
        series={series}
        unit={unit}
        legend={
          isDeployments
            ? undefined
            : {
                items: allSeries,
                selected: selectedSeries ? selectedSeries.name : null,
                onSelect: setSelected,
                resetLabel: "Show all channels",
              }
        }
      />
      {/* The chart's numbers for screen readers. */}
      <div className="u-off-screen">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">{PERIODS[range].heading}</th>
              {series.length > 1 &&
                series.map((item) => (
                  <th key={item.name} scope="col" className="u-align--right">
                    {item.name}
                  </th>
                ))}
              <th scope="col" className="u-align--right">
                {series.length > 1
                  ? "Total"
                  : isDeployments
                    ? "Deployments"
                    : "Active models"}
              </th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket, index) => (
              <tr key={bucket.longLabel}>
                <th scope="row">{bucket.longLabel}</th>
                {series.length > 1 &&
                  series.map((item) => (
                    <td key={item.name} className="u-align--right">
                      {formatNumber(item.values[index] ?? 0)}
                    </td>
                  ))}
                <td className="u-align--right">
                  {formatNumber(totals[index])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsageChart;
