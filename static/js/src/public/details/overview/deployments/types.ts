export type DeploymentStatsStatus = "ok" | "new" | "no_data";

export interface ISeries {
  name: string;
  values: number[];
}

export interface ITimelineBucket {
  label: string;
  long_label: string;
  start: string;
  end: string;
  partial: boolean;
}

export interface ITimeline {
  buckets: ITimelineBucket[];
  deployments: number[];
  active_models: {
    track: ISeries[];
    channel: ISeries[];
  };
}

export interface IDeploymentSummary {
  total_deployments: number;
  deployments_30d: number;
  deployments_30d_change: number | null;
  active_models: number;
  active_models_change: number | null;
}

export interface IBreakdownChannel {
  name: string;
  risk: string;
  branch: string | null;
  active_models: number;
  share: number;
}

export interface IBreakdownTrack {
  name: string;
  active_models: number;
  share: number;
  channels: IBreakdownChannel[];
}

export interface IJujuVersion {
  version: string;
  active_models: number;
  share: number;
  // null when the charm doesn't declare a Juju version in "assumes".
  supported: boolean | null;
}

export interface IJujuVersions {
  versions: IJujuVersion[];
  most_used: string;
  most_used_share: number;
  requirement: string | null;
}

export interface IDeploymentStats {
  status: DeploymentStatsStatus;
  as_of: string;
  as_of_label: string;
  first_day: string;
  first_day_label: string;
  summary?: IDeploymentSummary;
  timeline?: {
    weekly: ITimeline;
    monthly: ITimeline;
  } | null;
  breakdown?: IBreakdownTrack[];
  juju_versions?: IJujuVersions | null;
}
