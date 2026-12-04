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
// colour isn't the only way to read it.
export const DonutChart = ({ items, total, totalLabel }: Props) => {
  const colours = seriesColours(items.map((item) => item.name));
  const sum = items.reduce((acc, item) => acc + item.share, 0) || 1;
  let start = 0;

  return (
    <div className="p-donut-chart">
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
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={colours[index]}
                  strokeWidth={STROKE}
                  strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                  strokeDashoffset={-offset}
                />
              );
            })}
          </g>
        </svg>
        <div className="p-donut-chart__total" aria-hidden="true">
          <span className="p-donut-chart__value">{formatNumber(total)}</span>
          <span className="p-text--small u-text--muted">{totalLabel}</span>
        </div>
      </div>
      <ul className="p-donut-chart__legend">
        {items.map((item, index) => (
          <li key={item.name} className="p-donut-chart__legend-item">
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
