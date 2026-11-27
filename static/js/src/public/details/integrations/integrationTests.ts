import { useQuery } from "react-query";

import type { IIntegrationTestsResponse } from "./types";

export const getSelectedChannel = (): string | null =>
  new URL(document.location.href).searchParams.get("channel");

export const getIntegrationTests = async (
  charm: string
): Promise<IIntegrationTestsResponse> => {
  const channel = getSelectedChannel();
  const query = channel ? `?channel=${encodeURIComponent(channel)}` : "";
  const resp = await fetch(`/${charm}/integrations/tests.json${query}`);
  if (!resp.ok) {
    throw new Error(`Integration tests request failed: ${resp.status}`);
  }
  return resp.json();
};

export const integrationResultKey = (
  endpoint: string,
  interfaceName: string,
  partner: string
): string => `${endpoint}|${interfaceName}|${partner}`;

// Every partner row reads from the same query, so the results are fetched
// once per page load.
export const useIntegrationTests = (charm: string) =>
  useQuery(
    ["integrationTests", charm, getSelectedChannel()],
    () => getIntegrationTests(charm),
    {
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
      enabled: Boolean(charm),
    }
  );
