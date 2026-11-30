import { DEFINITIONS } from "../definitions";
import { formatNumber, formatShare } from "../format";
import type { IJujuVersions } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  juju: IJujuVersions;
};

// Where the charm's users run it: the share of active models per Juju version.
export const JujuVersions = ({ juju }: Props) => {
  const widest = Math.max(...juju.versions.map((version) => version.share));

  return (
    <>
      <HeadingWithInfo
        level={3}
        info={{
          label: "About Juju versions",
          message: DEFINITIONS.jujuVersions,
        }}
      >
        Juju versions in use
      </HeadingWithInfo>
      <p>
        Most users run this charm on <strong>Juju {juju.most_used}</strong>,
        with {formatShare(juju.most_used_share)} of active models.
      </p>
      <table className="p-deployment-stats__table p-juju-versions">
        <thead>
          <tr>
            <th scope="col">Juju</th>
            <th scope="col">Share</th>
            <th scope="col" className="u-align--right">
              Active models
            </th>
          </tr>
        </thead>
        <tbody>
          {juju.versions.map((version) => (
            <tr key={version.version}>
              <th scope="row">{version.version}</th>
              <td>
                <div className="p-juju-versions__share">
                  <span
                    className="p-juju-versions__bar"
                    style={{
                      width: `${(version.share / (widest || 1)) * 60}%`,
                    }}
                    aria-hidden="true"
                  />
                  {formatShare(version.share)}
                </div>
              </td>
              <td className="u-align--right">
                {formatNumber(version.active_models)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="p-text--small u-text--muted">
        Daily average over the last 7 days.
      </p>
    </>
  );
};

export default JujuVersions;
