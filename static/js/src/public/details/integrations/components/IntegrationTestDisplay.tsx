import React, { useEffect, useRef, useState } from "react";
import { Chip } from "@canonical/react-components";
import Popover from "@canonical/react-ds-global/dist/esm/lib/component/Popover/Popover.js";

import type { IIntegrationTestResult } from "../types";

interface IntegrationTestDisplayProps {
  result: IIntegrationTestResult;
  partnerName: string;
}

// Delays from the design-system tooltip guidelines, so the popover doesn't
// flash open while the pointer passes over the list.
const OPEN_DELAY = 400;
const CLOSE_DELAY = 400;

export const IntegrationTestDisplay = ({
  result,
  partnerName,
}: IntegrationTestDisplayProps) => {
  const [open, setOpen] = useState(false);
  // A click keeps the popover open until Escape, an outside click, or a
  // second click; hovering alone opens it only while the pointer is over it.
  const [pinned, setPinned] = useState(false);
  const fullLabel = result.lead
    ? `${result.lead}: ${result.label}`
    : result.label;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clicked = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const schedule = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };

  const handleOpenChange = (next: boolean) => {
    clearTimeout(timer.current);
    // Clicking a popover that hover already opened should keep it open.
    if (!next && clicked.current && !pinned) {
      setPinned(true);
      setOpen(true);
      return;
    }
    setOpen(next);
    setPinned(next);
  };

  return (
    <div
      className="p-integration-test"
      onMouseEnter={() => !pinned && schedule(true, open ? 0 : OPEN_DELAY)}
      onMouseLeave={() => !pinned && schedule(false, CLOSE_DELAY)}
    >
      <Popover
        open={open}
        onOpenChange={handleOpenChange}
        maxWidth="20rem"
        aria-label={`Integration test with ${partnerName}: ${fullLabel}`}
        trigger={
          <span
            onClickCapture={() => {
              clicked.current = true;
              // React runs capture and bubble listeners separately, so reset
              // after the whole click has been handled.
              setTimeout(() => {
                clicked.current = false;
              });
            }}
          >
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

          {result.test_observer_url && (
            <a
              className="p-integration-test__link"
              href={result.test_observer_url}
              target="_blank"
              rel="noreferrer"
            >
              View results in Test Observer&nbsp;&rsaquo;
            </a>
          )}
        </div>
      </Popover>
    </div>
  );
};

export default IntegrationTestDisplay;
