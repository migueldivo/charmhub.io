import React from "react";
import { Chip } from "@canonical/react-components";
import Popover from "@canonical/react-ds-global/dist/esm/lib/component/Popover/Popover.js";

import type { IIntegrationTestResult } from "../types";
import { useHoverPopover } from "../useHoverPopover";

interface IntegrationTestDisplayProps {
  result: IIntegrationTestResult;
  partnerName: string;
}

export const IntegrationTestDisplay = ({
  result,
  partnerName,
}: IntegrationTestDisplayProps) => {
  const { open, onOpenChange, wrapperProps, triggerProps } = useHoverPopover();
  const fullLabel = result.lead
    ? `${result.lead}: ${result.label}`
    : result.label;
  const hasDetails =
    result.versions.length > 0 ||
    Boolean(result.environment || result.date || result.issue);

  return (
    <div className="p-integration-test" {...wrapperProps}>
      <Popover
        open={open}
        onOpenChange={onOpenChange}
        maxWidth="20rem"
        aria-label={`Integration test with ${partnerName}: ${fullLabel}`}
        trigger={
          <span {...triggerProps}>
            <Chip
              isReadOnly
              isDense
              value={result.label}
              appearance={result.appearance || undefined}
              className="u-no-margin--bottom"
            />
          </span>
        }
      >
        <div className="p-integration-test__popover">
          <p className="p-integration-test__title">{fullLabel}</p>
          <p>{result.description}</p>

          {result.newer_run && (
            <p className="p-integration-test__note">{result.newer_run.text}</p>
          )}

          {hasDetails && (
            <dl className="p-integration-test__details">
              {result.versions.map(({ charm, version }) => (
                <React.Fragment key={charm}>
                  <dt>{charm}</dt>
                  <dd>{version ?? "Unknown version"}</dd>
                </React.Fragment>
              ))}
              {result.environment && (
                <>
                  <dt>Environment</dt>
                  <dd>{result.environment}</dd>
                </>
              )}
              {result.date && (
                <>
                  <dt>{result.date.label}</dt>
                  <dd>{result.date.value}</dd>
                </>
              )}
              {result.issue && (
                <>
                  <dt>Linked issue</dt>
                  <dd>
                    <a href={result.issue.url} target="_blank" rel="noreferrer">
                      {result.issue.title}
                    </a>
                  </dd>
                </>
              )}
            </dl>
          )}

          {result.test_observer_url && (
            <a
              className="p-integration-test__link"
              href={result.test_observer_url}
              target="_blank"
              rel="noreferrer"
            >
              View results in Test Observer
            </a>
          )}
        </div>
      </Popover>
    </div>
  );
};

export default IntegrationTestDisplay;
