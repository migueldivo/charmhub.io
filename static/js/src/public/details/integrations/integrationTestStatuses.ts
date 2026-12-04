import type { IIntegrationTestResult } from "./types";

export const UNAVAILABLE_LABEL = "QA status unavailable";

// Placeholder until the documentation page is published.
export const INTEGRATION_TEST_DOCS_URL = "#";

// Every integration test status, in the order they're explained in the
// column legend and offered as filters.
export const INTEGRATION_TEST_STATUSES: {
  label: string;
  appearance: IIntegrationTestResult["appearance"] | null;
  description: string;
}[] = [
  {
    label: "Passed",
    appearance: "positive",
    description:
      "The charms integrated, settled to active/idle, and passed the interface checks for the versions shown.",
  },
  {
    label: "Failed. Awaiting QA review",
    appearance: "negative",
    description:
      "The integration tests failed, and the QA team hasn't confirmed the cause yet.",
  },
  {
    label: "Failed. Known issue",
    appearance: "negative",
    description:
      "The integration tests failed because of a known issue in one of the charms.",
  },
  {
    label: "Test interrupted",
    appearance: "caution",
    description:
      "A test infrastructure issue stopped the run, so the result doesn't reflect the charms.",
  },
  {
    label: "Pending",
    appearance: "information",
    description:
      "A test is scheduled. The version shown is the latest one that passed, or the partner charm's latest version if none has.",
  },
  {
    label: "In progress",
    appearance: "information",
    description:
      "A test is running now. The version shown is the latest one that passed, or the partner charm's latest version if none has.",
  },
  {
    label: "Not tested",
    appearance: "",
    description: "These versions haven't been tested together yet.",
  },
  {
    label: UNAVAILABLE_LABEL,
    appearance: null,
    description:
      "The QA test service is currently unavailable. Please try again later.",
  },
];
