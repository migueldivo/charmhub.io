import { useState } from "react";

import { formatNumber, formatShare } from "../format";

export interface IShareItem {
  name: string;
  active_models: number;
  share: number;
}

type Props = {
  items: IShareItem[];
  colour: string;
};

const TICKS = [0, 25, 50, 75, 100];

// Horizontal bars in the style of the approved Charmhub "Where people are
// using Vault" design, in one colour. Each bar is its share of all active
// models, with the percentage at the end.
export const HorizontalBarChart = ({ items, colour }: Props) => {
  // The row under the pointer. The others are dimmed.
  const [highlight, setHighlight] = useState<string | null>(null);

  return (
    <div className="p-hbar-chart">
      <p className="p-text--small u-text--muted">Share of all active models</p>
      <div className="p-hbar-chart__plot">
        <div className="p-hbar-chart__grid" aria-hidden="true">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="p-hbar-chart__gridline"
              style={{ left: `${tick}%` }}
            />
          ))}
        </div>
        <ul
          className="p-hbar-chart__rows"
          onMouseLeave={() => setHighlight(null)}
        >
          {items.map((item) => (
            <li
              key={item.name}
              className={`p-hbar-chart__row${
                highlight !== null && highlight !== item.name
                  ? " is-dimmed"
                  : ""
              }`}
              title={`${item.name}: ${formatNumber(item.active_models)} active models`}
              onMouseEnter={() => setHighlight(item.name)}
            >
              <span className="p-hbar-chart__label">{item.name}</span>
              <span className="p-hbar-chart__track" aria-hidden="true">
                <span
                  className="p-hbar-chart__bar"
                  style={{
                    width: `${Math.min(item.share, 1) * 100}%`,
                    backgroundColor: colour,
                  }}
                />
              </span>
              <span className="p-hbar-chart__value">
                {formatShare(item.share)}
              </span>
            </li>
          ))}
        </ul>
        <div className="p-hbar-chart__axis" aria-hidden="true">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="p-hbar-chart__tick"
              style={{ left: `${tick}%` }}
            >
              {tick}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HorizontalBarChart;
