import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "react-query";

import DeploymentStats from "./components/DeploymentStats";
import DeploymentSummary from "./components/DeploymentSummary";

// Both islands share one client, so the stats are fetched once.
const queryClient = new QueryClient();
const charm = window.location.pathname.split("/")[1];

const mount = (id: string, node: ReactNode) => {
  const container = document.getElementById(id);
  if (container) {
    createRoot(container).render(
      <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>
    );
  }
};

mount("deployment-summary", <DeploymentSummary charm={charm} />);
mount("deployment-stats", <DeploymentStats charm={charm} />);
