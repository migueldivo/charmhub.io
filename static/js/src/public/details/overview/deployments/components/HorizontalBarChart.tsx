import { formatNumber, formatShare } from "../format";

export interface IShareItem {
  name: string;
  active_models: number;
  share: number;
}

type Props = {
  items: IShareItem[];
  colour: string;
  // What 100% is compared with, for example "the most used channel".
  comparedWith: string;
};

const TICKS = [0, 25, 50, 75, 100];

// Horizontal bars in the style of the approved Charmhub "Where people are
// using Vault" design: one colour, each bar relative to the most used item.
export const HorizontalBarChart = ({ items, colour, comparedWith }: Props) => {
  const largest = Math.max(...items.map((item) => item.share), 0) || 1;

  return (
    <div className="p-hbar-chart">
      <p className="p-text--small u-text--muted">
        Relative usage, compared with {comparedWith}
      </p>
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
        <ul className="p-hbar-chart__rows">
          {items.map((item) => {
            const relative = item.share / largest;
            return (
              <li
                key={item.name}
                className="p-hbar-chart__row"
                title={`${item.name}: ${formatNumber(item.active_models)} active models, ${formatShare(item.share)}`}
              >
                <span className="p-hbar-chart__label">{item.name}</span>
                <span className="p-hbar-chart__track" aria-hidden="true">
                  <span
                    className="p-hbar-chart__bar"
                    style={{
                      width: `${relative * 100}%`,
                      backgroundColor: colour,
                    }}
                  />
                </span>
                <span className="u-off-screen">
                  {`: ${formatShare(item.share)} of active models`}
                </span>
              </li>
            );
          })}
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
