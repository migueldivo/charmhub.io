import type { IDeploymentStats, ITimeline } from "../types";

const timeline = (labels: string[], partialLast = false): ITimeline => ({
  buckets: labels.map((label, index) => ({
    label,
    long_label: `${label} 2026`,
    start: "2026-01-01",
    end: "2026-01-07",
    partial: partialLast && index === labels.length - 1,
  })),
  deployments: labels.map((_, index) => 3000 + index * 100),
  active_models: {
    track: [
      { name: "14", values: labels.map(() => 200) },
      { name: "16", values: labels.map(() => 100) },
    ],
    channel: [
      { name: "14/stable", values: labels.map(() => 190) },
      { name: "16/stable", values: labels.map(() => 95) },
      { name: "Other channels", values: labels.map(() => 15) },
    ],
  },
});

export const okStats: IDeploymentStats = {
  status: "ok",
  as_of: "2026-11-26",
  as_of_label: "26 Nov 2026",
  first_day: "2021-04-01",
  first_day_label: "1 Apr 2021",
  summary: {
    total_deployments: 537036,
    deployments_30d: 14004,
    deployments_30d_change: 0.12,
    active_models: 427,
    active_models_change: -0.03,
  },
  timeline: {
    weekly: timeline(["6 Nov", "13 Nov", "20 Nov"]),
    monthly: timeline(["Sep", "Oct", "Nov"], true),
  },
  breakdown: [
    {
      name: "14",
      active_models: 223,
      share: 0.52,
      channels: [
        {
          name: "14/stable",
          risk: "stable",
          branch: null,
          active_models: 204,
          share: 0.48,
        },
        {
          name: "14/edge",
          risk: "edge",
          branch: null,
          active_models: 3,
          share: 0.007,
        },
      ],
    },
  ],
  juju_versions: {
    versions: [
      { version: "4.0", active_models: 11, share: 0.03, supported: false },
      { version: "3.6", active_models: 293, share: 0.69, supported: true },
    ],
    most_used: "3.6",
    most_used_share: 0.69,
    requirement: "≥ 3.4.3 and < 3.5, or ≥ 3.5.1 and < 4",
  },
};

export const newStats: IDeploymentStats = {
  ...okStats,
  status: "new",
  first_day: "2026-11-15",
  first_day_label: "15 Nov 2026",
  summary: {
    total_deployments: 678,
    deployments_30d: 678,
    deployments_30d_change: null,
    active_models: 58,
    active_models_change: null,
  },
  timeline: null,
};
