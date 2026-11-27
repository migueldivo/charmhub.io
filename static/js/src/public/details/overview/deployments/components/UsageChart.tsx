import { useState } from "react";

import { DEFINITIONS } from "../definitions";
import {
  CHART_COLOURS,
  formatCompact,
  formatNumber,
  isOtherSeries,
  seriesColours,
} from "../format";
import type { ITimeline } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";
import SegmentedToggle from "./SegmentedToggle";
import StackedBarChart from "./StackedBarChart";

type Metric = "deployments" | "active_models";
type Range = "weekly" | "monthly";
type Grouping = "track" | "channel";

type Props = {
  timeline: {
    weekly: ITimeline;
    monthly: ITimeline;
  };
};

export const UsageChart = ({ timeline }: Props) => {
  const [metric, setMetric] = useState<Metric>("deployments");
  const [range, setRange] = useState<Range>("weekly");
  const [grouping, setGrouping] = useState<Grouping>("track");

  const data = timeline[range];
  const period = range === "weekly" ? "week" : "month";
  const isDeployments = metric === "deployments";
  const unit = isDeployments ? "deployments" : "active models";
  const title = isDeployments
    ? `Deployments per ${period}`
    : `Active models per ${period}, by ${grouping}`;

  const rawSeries = isDeployments
    ? [{ name: "Deployments", values: data.deployments }]
    : data.active_models[grouping];
  const colours = isDeployments
    ? [CHART_COLOURS[0]]
    : seriesColours(rawSeries.map((item) => item.name));
  const series = rawSeries.map((item, index) => ({
    ...item,
    name:
      !isDeployments && grouping === "track" && !isOtherSeries(item.name)
        ? `Track ${item.name}`
        : item.name,
    colour: colours[index],
  }));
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
      "The data is also available as a table below the chart."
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
            onChange={setMetric}
            options={[
              { value: "deployments", label: "Deployments" },
              { value: "active_models", label: "Active models" },
            ]}
          />
          {!isDeployments && (
            <SegmentedToggle
              label="Group active models by"
              value={grouping}
              onChange={setGrouping}
              options={[
                { value: "track", label: "By track" },
                { value: "channel", label: "By channel" },
              ]}
            />
          )}
          <SegmentedToggle
            label="Period"
            value={range}
            onChange={setRange}
            options={[
              { value: "weekly", label: "12 weeks" },
              { value: "monthly", label: "12 months" },
            ]}
          />
        </div>
      </div>
      {!isDeployments && (
        <p className="p-text--small u-text--muted">
          A track is a major version line, such as 16. A channel is a track and
          its risk level, such as 16/stable.
        </p>
      )}
      <StackedBarChart
        title={title}
        description={description}
        buckets={buckets}
        series={series}
        unit={unit}
      />
      <details className="p-deployment-stats__data">
        <summary>Show the chart data as a table</summary>
        <table>
          <caption className="u-off-screen">{title}</caption>
          <thead>
            <tr>
              <th scope="col">{range === "weekly" ? "Week" : "Month"}</th>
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
        <p className="p-text--small u-text--muted u-no-margin--bottom">
          Active models are a daily average for each period. Deployments are the
          total for each period. Numbers above the bars are rounded, for example{" "}
          {formatCompact(1234)}.
        </p>
      </details>
    </div>
  );
};

export default UsageChart;
