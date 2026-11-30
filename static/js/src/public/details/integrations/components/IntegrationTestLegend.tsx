import React from "react";
import { Chip } from "@canonical/react-components";
import Popover from "@canonical/react-ds-global/dist/esm/lib/component/Popover/Popover.js";

import { INTEGRATION_TEST_STATUSES } from "../integrationTestStatuses";
import { useHoverPopover } from "../useHoverPopover";

/**
 * The "Integration test" column heading, with a popover explaining the
 * column and what each status means.
 */
export const IntegrationTestLegend = () => {
  const { open, onOpenChange, wrapperProps, triggerProps } = useHoverPopover();

  return (
    // Reuses the result popover's styles (.p-integration-test).
    // A div rather than a p, because the popover isn't phrasing content.
    <div
      className="p-integration-test p-integration-test-legend p-text--small-caps u-text--muted"
      {...wrapperProps}
    >
      Integration {/* Keeps the icon on the same line as the last word. */}
      <span className="p-integration-test-legend__nowrap">
        test{" "}
        <Popover
          open={open}
          onOpenChange={onOpenChange}
          maxWidth="28rem"
          aria-label="About integration test results"
          trigger={
            <span {...triggerProps}>
              <i className="p-icon--information p-integration-row__unavailable-icon">
                About integration test results
              </i>
            </span>
          }
        >
          <div className="p-integration-test__popover p-integration-test-legend__popover">
            <p className="p-integration-test__title">Integration test</p>
            <p>
              The result of Solutions QA&apos;s automated integration tests for
              the selected version of this charm and the version of the partner
              charm. A result applies only to the versions and environment that
              were tested.
            </p>
            <dl className="p-integration-test-legend__statuses">
              {INTEGRATION_TEST_STATUSES.map(
                ({ label, appearance, description }) => (
                  <React.Fragment key={label}>
                    <dt>
                      {appearance === null ? (
                        <span className="u-text--muted">{label}</span>
                      ) : (
                        <Chip
                          isReadOnly
                          isDense
                          value={label}
                          appearance={appearance || undefined}
                          className="u-no-margin--bottom"
                        />
                      )}
                    </dt>
                    <dd>{description}</dd>
                  </React.Fragment>
                )
              )}
            </dl>
          </div>
        </Popover>
      </span>
    </div>
  );
};

export default IntegrationTestLegend;
