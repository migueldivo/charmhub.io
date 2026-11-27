import { DEFINITIONS } from "../definitions";
import { formatNumber, formatShare } from "../format";
import type { IJujuVersions } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  juju: IJujuVersions;
};

export const JujuVersions = ({ juju }: Props) => {
  const declaresSupport = juju.versions.some(
    (version) => version.supported !== null
  );
  // The most used version the latest revision supports.
  const recommended = [...juju.versions]
    .filter((version) => version.supported !== false)
    .sort((a, b) => b.active_models - a.active_models)[0];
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
      {recommended && (
        <p>
          <strong>Juju {recommended.version}</strong> is the most used
          {declaresSupport ? " supported " : " "}version, with{" "}
          {formatShare(recommended.share)} of active models.
        </p>
      )}
      <table className="p-deployment-stats__table p-juju-versions">
        <thead>
          <tr>
            <th scope="col">Juju</th>
            <th scope="col">Share of active models</th>
            {declaresSupport && <th scope="col">Supported</th>}
          </tr>
        </thead>
        <tbody>
          {juju.versions.map((version) => (
            <tr
              key={version.version}
              className={
                version.supported === false ? "is-unsupported" : undefined
              }
            >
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
                  <span title={`${formatNumber(version.active_models)} models`}>
                    {formatShare(version.share)}
                  </span>
                </div>
              </td>
              {declaresSupport && (
                <td>
                  {version.supported ? (
                    <>
                      <i className="p-icon--success" aria-hidden="true" /> Yes
                    </>
                  ) : (
                    <span className="u-text--muted">No</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="p-text--small u-text--muted">
        {juju.requirement
          ? `The latest revision supports Juju ${juju.requirement}, as declared by the publisher. `
          : "This charm doesn't declare which Juju versions it supports. "}
        Models on other versions may run older revisions.
      </p>
    </>
  );
};

export default JujuVersions;
