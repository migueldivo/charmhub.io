import React from "react";

import type { ICharm } from "../../../../shared/types";
import { Col, Row, Spinner, Tooltip } from "@canonical/react-components";

import { integrationResultKey, useIntegrationTests } from "../integrationTests";
import { IntegrationTestDisplay } from "./IntegrationTestDisplay";

interface InterfaceRowProps {
  charm: ICharm;
  charmName?: string;
  endpoint?: string;
  interfaceName?: string;
}

const getDisplayName = (charm: ICharm) => {
  if (charm.package.display_name) {
    return charm.package.display_name;
  }

  return charm.package.name.replace(/-/g, " ");
};

const getChannel = (charm: ICharm) => {
  const { track, risk, name } = charm.package.channel;

  if (track && risk) {
    return `${track}/${risk}`;
  }

  if (name && name !== "/") {
    return name;
  }

  return "";
};

export const InterfaceRow = ({
  charm,
  charmName: charmAName = "",
  endpoint = "",
  interfaceName = "",
}: InterfaceRowProps) => {
  const charmName = getDisplayName(charm);
  const packageLink = `/${charm.package.name}`;
  const channel = getChannel(charm);
  const supportsVm = charm.package.platforms.includes("vm");
  const supportsKubernetes =
    charm.package.platforms.includes("kubernetes") ||
    charm.package.platforms.includes("k8s");

  const { data: tests, status: testsStatus } = useIntegrationTests(charmAName);
  const result =
    tests?.results?.[
      integrationResultKey(endpoint, interfaceName, charm.package.name)
    ];
  // Either the whole request failed, or this pairing's result couldn't be
  // retrieved.
  const isUnavailable =
    testsStatus === "error" || result?.status === "unavailable";

  return (
    <Row>
      <Col size={2}>
        <div className="u-flex">
          <a href={packageLink} className="p-integration-row__icon">
            <img
              src={
                charm.package.icon_url ||
                "https://assets.ubuntu.com/v1/be6eb412-snapcraft-missing-icon.svg"
              }
              alt={charmName}
              width={48}
              height={48}
            />
          </a>
          <div className="p-integration-row__meta">
            <a className="p-integration-row__name" href={packageLink}>
              {charmName}
            </a>
            <p className="u-text--muted u-no-margin--bottom">
              {charm.publisher.display_name}
            </p>
          </div>
        </div>
      </Col>

      <Col size={1}>
        <div className="p-integration-row__platforms">
          {supportsVm && (
            <img
              src="https://assets.ubuntu.com/v1/99dc6866-machine.svg"
              width={24}
              height={24}
              alt="Machine"
            />
          )}
          {supportsKubernetes && (
            <img
              src="https://assets.ubuntu.com/v1/f1852c07-Kubernetes.svg"
              width={24}
              height={24}
              alt="Kubernetes"
            />
          )}
        </div>
      </Col>

      <Col size={2}>
        <p className="p-integration-row__description u-no-margin--bottom">
          {charm.package.description}
        </p>
      </Col>

      <Col size={2}>
        {result?.charm_b_version.label && (
          <p className="u-no-margin--bottom">{result.charm_b_version.label}</p>
        )}
        {testsStatus === "loading" && (
          <p className="u-text--muted u-no-margin--bottom">
            Loading version <Spinner />
          </p>
        )}
        {(testsStatus === "error" ||
          (testsStatus === "success" && !result?.charm_b_version.label)) && (
          <p className="u-text--muted u-no-margin--bottom">{channel}</p>
        )}
      </Col>

      <Col size={2}>
        {result && !isUnavailable && (
          <IntegrationTestDisplay result={result} partnerName={charmName} />
        )}
        {testsStatus === "loading" && (
          <p className="u-text--muted u-no-margin--bottom">
            Loading QA status <Spinner />
          </p>
        )}
        {isUnavailable && (
          <p className="u-text--muted u-no-margin--bottom">
            QA status unavailable{" "}
            <Tooltip
              message="The QA test service is currently unavailable. Please try again later."
              position="top-center"
              tooltipClassName="p-integration-row__tooltip"
            >
              <i
                className="p-icon--information p-integration-row__unavailable-icon"
                tabIndex={0}
              >
                Why is the QA status unavailable?
              </i>
            </Tooltip>
          </p>
        )}
      </Col>
    </Row>
  );
};

export default InterfaceRow;
