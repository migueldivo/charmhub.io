export interface IInterfaceData {
  key: string;
  interface: string;
  description: string;
  type?: "provides" | "requires";
  required?: boolean;
}

export interface IFilterChip {
  lead: string;
  value: string;
}

export interface ISearchAndFilter {
  id: string;
  heading: string;
  chips: IFilterChip[];
}

export interface IIntegrationCharm {
  name: string;
  display_name: string;
  channel: string;
  revision: number;
}

export interface ICharmVersion {
  channel: string | null;
  revision: number | null;
  label: string | null;
}

export type IntegrationTestStatus =
  | "tested"
  | "pending"
  | "in_progress"
  | "not_tested"
  | "awaiting_review"
  | "test_interrupted"
  | "known_charm_issue"
  | "unavailable";

export interface IIntegrationTestResult {
  status: IntegrationTestStatus;
  // Set for failures ("Failed"), so the chip reads "Failed: <label>".
  lead: string | null;
  label: string;
  appearance: "positive" | "information" | "caution" | "negative" | "";
  description: string;
  test_plan: string;
  charm_b_version: ICharmVersion;
  // Charm A's selected version, then charm B's version shown in the row.
  versions: { charm: string; version: string | null }[];
  environment: string | null;
  date: { label: string; value: string } | null;
  newer_run: {
    version: ICharmVersion;
    label: string;
    date: string;
    text: string;
  } | null;
  issue: { title: string; url: string } | null;
  test_observer_url: string | null;
}

export interface IIntegrationTestsResponse {
  charm: IIntegrationCharm;
  is_mock?: boolean;
  results: Record<string, IIntegrationTestResult>;
}
