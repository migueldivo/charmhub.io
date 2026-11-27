import { createRoot } from "react-dom/client";

import { CharmCard } from "../shared/components/CharmCard/CharmCard";

document
  .querySelectorAll<HTMLElement>("[data-solution-charm-card]")
  .forEach((container) => {
    const data = JSON.parse(container.dataset.solutionCharmCard!);
    createRoot(container).render(<CharmCard data={data} />);
  });
