import { useState } from "react";

import { formatNumber, formatShare, seriesColours } from "../format";
import type { IShareItem } from "./HorizontalBarChart";

type Props = {
  items: IShareItem[];
  total: number;
  totalLabel: string;
};

const SIZE = 160;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// The data viz guidelines ask for a 2px gap between donut segments.
const GAP = 2;

// A donut with the total in the middle and a legend with each share, so
// colour isn't the only way to read it. Hovering a segment or legend item
// highlights it and shows its share in the middle.
export const DonutChart = ({ items, total, totalLabel }: Props) => {
  const [highlight, setHighlight] = useState<string | null>(null);
  const colours = seriesColours(items.map((item) => item.name));
  const sum = items.reduce((acc, item) => acc + item.share, 0) || 1;
  const highlighted = items.find((item) => item.name === highlight);
  const isDimmed = (name: string) => highlight !== null && highlight !== name;
  let start = 0;

  return (
    <div className="p-donut-chart" onMouseLeave={() => setHighlight(null)}>
      <div className="p-donut-chart__ring">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
        >
          <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
            {items.map((item, index) => {
              const length = (item.share / sum) * CIRCUMFERENCE;
              const dash = Math.max(length - (items.length > 1 ? GAP : 0), 0.5);
              const offset = start;
              start += length;
              return (
                <circle
                  key={item.name}
                  className={`p-donut-chart__segment${
                    isDimmed(item.name) ? " is-dimmed" : ""
                  }`}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={colours[index]}
                  strokeWidth={STROKE}
                  strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                  strokeDashoffset={-offset}
                  onMouseEnter={() => setHighlight(item.name)}
                />
              );
            })}
          </g>
        </svg>
        <div className="p-donut-chart__total" aria-hidden="true">
          <span className="p-donut-chart__value">
            {highlighted ? formatShare(highlighted.share) : formatNumber(total)}
          </span>
          <span className="p-donut-chart__label u-text--muted">
            {highlighted ? highlighted.name : totalLabel}
          </span>
        </div>
      </div>
      <ul className="p-donut-chart__legend">
        {items.map((item, index) => (
          <li
            key={item.name}
            className={`p-donut-chart__legend-item${
              isDimmed(item.name) ? " is-dimmed" : ""
            }`}
            onMouseEnter={() => setHighlight(item.name)}
          >
            <span
              className="p-donut-chart__swatch"
              style={{ backgroundColor: colours[index] }}
              aria-hidden="true"
            />
            <span className="p-donut-chart__name">{item.name}</span>
            <span className="p-donut-chart__share">
              {formatShare(item.share)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default DonutChart;
