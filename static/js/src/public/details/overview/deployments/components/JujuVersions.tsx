import { withOther } from "../format";
import { DEFINITIONS } from "../definitions";
import type { IJujuVersions } from "../types";
import DonutChart from "./DonutChart";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  juju: IJujuVersions;
};

// Up to 6 series, as the data viz guidelines recommend.
const MAX_ITEMS = 6;

// Where the charm's users run it: the share of active models per Juju version.
export const JujuVersions = ({ juju }: Props) => {
  // Ordered by share, with the smallest grouped so the donut has up to 6
  // segments.
  const items = withOther(
    juju.versions
      .map((version) => ({
        name: `Juju ${version.version}`,
        active_models: version.active_models,
        share: version.share,
      }))
      .sort((a, b) => b.active_models - a.active_models),
    MAX_ITEMS,
    "Other versions",
    (name, active_models, share) => ({ name, active_models, share })
  );

  return (
    <section className="p-deployment-stats__share">
      <HeadingWithInfo
        level={3}
        info={{
          label: "About Juju versions",
          message: DEFINITIONS.jujuVersions,
        }}
      >
        Juju versions in use
      </HeadingWithInfo>
      <DonutChart
        items={items}
        total={items.reduce((sum, item) => sum + item.active_models, 0)}
        totalLabel="active models"
      />
      <p className="p-deployment-stats__note u-text--muted">
        Daily average over the last 30 days.
      </p>
    </section>
  );
};

export default JujuVersions;
