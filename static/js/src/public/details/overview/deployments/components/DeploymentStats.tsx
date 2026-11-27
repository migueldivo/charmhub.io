import { Spinner } from "@canonical/react-components";

import { useDeploymentStats } from "../api";
import { DEFINITIONS } from "../definitions";
import { formatChange, formatCompact, formatNumber } from "../format";
import ChannelBreakdown from "./ChannelBreakdown";
import InfoTooltip from "./InfoTooltip";
import JujuVersions from "./JujuVersions";
import UsageChart from "./UsageChart";

type FigureProps = {
  label: string;
  value: number;
  compact?: boolean;
  detail: string;
  change?: string | null;
  info?: { label: string; message: string };
};

const Figure = ({
  label,
  value,
  compact,
  detail,
  change,
  info,
}: FigureProps) => (
  <div className="p-deployment-stats__figure">
    <p className="p-text--small-caps u-text--muted u-no-margin--bottom">
      {label}
      {info && (
        <>
          {" "}
          <InfoTooltip label={info.label} message={info.message} />
        </>
      )}
    </p>
    <p className="p-deployment-stats__value u-no-margin--bottom">
      {compact ? (
        <>
          <span aria-hidden="true">{formatCompact(value)}</span>
          <span className="u-off-screen">{formatNumber(value)}</span>
        </>
      ) : (
        formatNumber(value)
      )}
    </p>
    <p className="p-text--small u-text--muted u-no-margin--bottom">
      {change && <ChangeLabel change={change} />}
      {change ? ` ${detail}` : detail}
    </p>
  </div>
);

const ChangeLabel = ({ change }: { change: string }) => {
  const arrow = change.startsWith("Up")
    ? "↑"
    : change.startsWith("Down")
      ? "↓"
      : null;
  return (
    <span className="p-deployment-stats__change">
      {arrow && <span aria-hidden="true">{arrow} </span>}
      {change}
    </span>
  );
};

const Heading = () => (
  <h2 className="p-heading--4" id="deployment-stats-heading">
    Deployment stats
  </h2>
);

type Props = {
  charm: string;
};

export const DeploymentStats = ({ charm }: Props) => {
  const { data, status } = useDeploymentStats(charm);

  if (status === "loading" || status === "idle") {
    return (
      <>
        <Heading />
        <Spinner text="Loading deployment stats..." />
      </>
    );
  }

  if (status === "error" || !data) {
    return (
      <>
        <Heading />
        <p className="u-text--muted">
          <i className="p-icon--information" aria-hidden="true" /> Deployment
          stats are temporarily unavailable. Try again later.
        </p>
      </>
    );
  }

  if (data.status === "no_data" || !data.summary) {
    return (
      <>
        <Heading />
        <p className="u-text--muted">No deployments have been recorded yet.</p>
      </>
    );
  }

  const { summary } = data;
  const deploymentsChange = formatChange(summary.deployments_30d_change);
  const activeModelsChange = formatChange(summary.active_models_change);

  return (
    <>
      <Heading />
      <p className="u-text--muted">
        From Charmhub, updated daily. Data up to {data.as_of_label}.
      </p>

      {data.status === "new" && (
        <div className="p-notification--information">
          <div className="p-notification__content">
            <h3 className="p-notification__title">Not enough history yet</h3>
            <p className="p-notification__message">
              Deployments were first recorded on {data.first_day_label}. Trends
              and charts show once there are 4 weeks of data.
            </p>
          </div>
        </div>
      )}

      <div className="p-deployment-stats__figures">
        <Figure
          label="Deployments"
          value={summary.total_deployments}
          compact
          detail="All time"
          info={{
            label: "About deployments",
            message: DEFINITIONS.deployments,
          }}
        />
        <Figure
          label="Last 30 days"
          value={summary.deployments_30d}
          compact
          change={deploymentsChange}
          detail={
            deploymentsChange ? "from the previous 30 days" : "Deployments"
          }
        />
        <Figure
          label="Active models"
          value={summary.active_models}
          change={activeModelsChange}
          detail={activeModelsChange ? "from 30 days ago" : "Daily average"}
          info={{
            label: "About active models",
            message: DEFINITIONS.activeModels,
          }}
        />
      </div>

      {data.timeline && <UsageChart timeline={data.timeline} />}

      <div className="row p-deployment-stats__details">
        {data.breakdown && data.breakdown.length > 0 && (
          <div className="col-5 col-medium-6">
            <ChannelBreakdown breakdown={data.breakdown} />
          </div>
        )}
        {data.juju_versions && (
          <div className="col-4 col-medium-6">
            <JujuVersions juju={data.juju_versions} />
          </div>
        )}
      </div>

      <h3 className="p-heading--5">About these numbers</h3>
      <div className="p-deployment-stats__definitions p-text--small">
        <p>
          <strong>Deployments:</strong> {DEFINITIONS.deployments}
        </p>
        <p>
          <strong>Active models:</strong> {DEFINITIONS.activeModels}
        </p>
        <p>
          <strong>Juju versions:</strong> {DEFINITIONS.jujuVersions}
        </p>
      </div>
    </>
  );
};

export default DeploymentStats;
