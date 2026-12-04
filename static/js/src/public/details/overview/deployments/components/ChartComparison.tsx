import type { ReactNode } from "react";

type Props = {
  bars: ReactNode;
  donut: ReactNode;
};

// Prototype only: shows both chart options side by side so they can be
// compared. Keep the chosen one and delete this.
export const ChartComparison = ({ bars, donut }: Props) => (
  <div className="row p-chart-comparison">
    <div className="col-5 col-medium-3">
      <p className="p-text--small-caps u-text--muted">Option A: bars</p>
      {bars}
    </div>
    <div className="col-4 col-medium-3">
      <p className="p-text--small-caps u-text--muted">Option B: donut</p>
      {donut}
    </div>
  </div>
);

export default ChartComparison;
