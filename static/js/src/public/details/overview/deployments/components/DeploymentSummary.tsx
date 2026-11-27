import { useDeploymentStats } from "../api";
import { DEFINITIONS } from "../definitions";
import { formatChange, formatCompact, formatNumber } from "../format";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  charm: string;
};

const Heading = () => (
  <HeadingWithInfo
    level={4}
    className="u-no-margin--bottom"
    info={{ label: "About deployments", message: DEFINITIONS.deployments }}
  >
    Deployments
  </HeadingWithInfo>
);

// The deployment numbers at a glance, in the overview sidebar.
export const DeploymentSummary = ({ charm }: Props) => {
  const { data, status } = useDeploymentStats(charm);

  if (status === "loading" || status === "idle") {
    return null;
  }

  if (status === "error" || !data) {
    return (
      <div className="p-deployment-summary">
        <Heading />
        <p className="u-text--muted">Temporarily unavailable</p>
        <hr className="p-separator--shallow" />
      </div>
    );
  }

  if (!data.summary) {
    return (
      <div className="p-deployment-summary">
        <Heading />
        <p className="u-text--muted">None recorded yet</p>
        <hr className="p-separator--shallow" />
      </div>
    );
  }

  const { summary } = data;
  const change = formatChange(summary.deployments_30d_change);

  return (
    <div className="p-deployment-summary">
      <Heading />
      <p className="p-deployment-summary__total u-no-margin--bottom">
        <span aria-hidden="true">
          {formatCompact(summary.total_deployments)}
        </span>
        <span className="u-off-screen">
          {formatNumber(summary.total_deployments)}
        </span>
      </p>
      <p className="p-text--small u-text--muted">All time</p>
      <ul className="p-list p-text--small">
        <li className="p-list__item u-no-margin--bottom">
          {formatCompact(summary.deployments_30d)} in the last 30 days
          {change && ` (${change.toLowerCase()})`}
        </li>
        <li className="p-list__item u-no-margin--bottom">
          {formatNumber(summary.active_models)} active models
        </li>
        {data.juju_versions && (
          <li className="p-list__item u-no-margin--bottom">
            Most used on Juju {data.juju_versions.most_used}
          </li>
        )}
      </ul>
      <p className="p-text--small">
        <a href="#deployment-stats">See deployment stats</a>
      </p>
      <hr className="p-separator--shallow" />
    </div>
  );
};

export default DeploymentSummary;
