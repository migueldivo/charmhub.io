import { useQuery } from "react-query";

import type { IDeploymentStats } from "./types";

// Lets demos force a state: ?deployment_stats=new or
// ?deployment_stats=unavailable on the charm page.
export const getDemoState = (): string | null =>
  new URL(document.location.href).searchParams.get("deployment_stats");

export const getDeploymentStats = async (
  charm: string
): Promise<IDeploymentStats> => {
  const state = getDemoState();
  const query = state ? `?state=${encodeURIComponent(state)}` : "";
  const resp = await fetch(`/${charm}/deployments.json${query}`);
  if (!resp.ok) {
    throw new Error(`Deployment stats request failed: ${resp.status}`);
  }
  return resp.json();
};

// The sidebar summary and the stats section share one request.
export const useDeploymentStats = (charm: string) =>
  useQuery(["deploymentStats", charm], () => getDeploymentStats(charm), {
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
    enabled: Boolean(charm),
  });
