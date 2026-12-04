import { CHART_COLOURS, withOther } from "../format";
import { DEFINITIONS } from "../definitions";
import type { IChannelActiveModels } from "../types";
import ChartComparison from "./ChartComparison";
import DonutChart from "./DonutChart";
import HorizontalBarChart from "./HorizontalBarChart";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  breakdown: IChannelActiveModels[];
  activeModels: number;
};

// Up to 6 series, as the data viz guidelines recommend.
const MAX_ITEMS = 6;

export const ChannelBreakdown = ({ breakdown, activeModels }: Props) => {
  const items = withOther(
    breakdown,
    MAX_ITEMS,
    "Other channels",
    (name, active_models, share) => ({ name, active_models, share })
  );

  return (
    <section className="p-deployment-stats__share">
      <HeadingWithInfo
        level={3}
        info={{
          label: "About active models",
          message: DEFINITIONS.activeModels,
        }}
      >
        Active models by channel
      </HeadingWithInfo>
      <ChartComparison
        bars={
          <HorizontalBarChart
            items={items}
            colour={CHART_COLOURS[0]}
            comparedWith="the most used channel"
          />
        }
        donut={
          <DonutChart
            items={items}
            total={activeModels}
            totalLabel="active models"
          />
        }
      />
      <p className="p-text--small u-text--muted">
        Daily average over the last 7 days.
      </p>
    </section>
  );
};

export default ChannelBreakdown;
