import type { IInterfaceData, ISearchAndFilter, IFilterChip } from "../types";
import type { ICharm } from "../../../../shared/types";

import { useAtomValue, useSetAtom } from "jotai";
import React, { useEffect, useMemo } from "react";
import { useQuery } from "react-query";

import { Row, Col, Spinner, Chip } from "@canonical/react-components";

import {
  filterChipsSelector,
  filterState,
  hiddenSectionsAtom,
  sectionId,
} from "../state";
import { integrationResultKey, useIntegrationTests } from "../integrationTests";
import {
  INTEGRATION_TEST_STATUSES,
  UNAVAILABLE_LABEL,
} from "../integrationTestStatuses";
import { InterfaceRow } from "./InterfaceRow";
import { IntegrationTestLegend } from "./IntegrationTestLegend";

const TEST_RESULT_FILTER = "Integration test result";

interface InterfaceItemProps {
  interfaceType: string;
  interfaceData: IInterfaceData;
  charmName: string;
}

const getCharms = async (
  interfaceType: string,
  interfaceName: string,
  charmName: string
): Promise<ICharm[]> => {
  const resp = await fetch(
    `/store.json?extra_fields=default-release.channel.track,default-release.channel.risk&${
      interfaceType === "provides" ? "requires" : "provides"
    }=${interfaceName}`
  );
  const json = await resp.json();
  return (json.packages as ICharm[]).filter(
    (pkg: ICharm) => pkg.package.name !== charmName
  );
};

const filterMap = (charm: ICharm, heading: string) => {
  switch (heading) {
    case "Platform":
      return charm.package["platforms"][0] === "vm" ? "Linux" : "Kubernetes";
    case "Stability":
      return charm.package["channel"]["risk"];
    case "Author":
      return charm.publisher["display_name"];
    case "Charm":
      return charm.package["display_name"];
    default:
      return "";
  }
};

export const InterfaceItem = ({
  interfaceType,
  interfaceData,
  charmName,
}: InterfaceItemProps) => {
  const setAvailableFilters = useSetAtom(filterChipsSelector);
  const filterData = useAtomValue(filterState);

  const { data } = useQuery(
    ["charms", interfaceType, interfaceData.interface],
    () => getCharms(interfaceType, interfaceData.interface, charmName),
    {
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  );

  const title = `${interfaceData.key} | ${interfaceData.interface}`;

  const { data: tests, status: testsStatus } = useIntegrationTests(charmName);

  // The status shown in the charm's "Integration test" column.
  const testResultLabel = (charm: ICharm): string | undefined => {
    if (testsStatus === "error") {
      return UNAVAILABLE_LABEL;
    }
    return tests?.results?.[
      integrationResultKey(
        interfaceData.key,
        interfaceData.interface,
        charm.package.name
      )
    ]?.label;
  };

  // Filters on the charms themselves, rather than on which sections to show.
  const hasCharmFilters = filterData.some(
    (filter: IFilterChip) => filter.lead !== "Integration"
  );

  const charms = useMemo(() => {
    if (filterData.length === 0 || data?.length === 0) {
      return data;
    }
    // A charm matches any of the selected test results.
    const selectedResults = filterData
      .filter((filter: IFilterChip) => filter.lead === TEST_RESULT_FILTER)
      .map((filter: IFilterChip) => filter.value);
    // Wait for the results rather than briefly showing no matches.
    if (
      selectedResults.length > 0 &&
      testsStatus !== "success" &&
      testsStatus !== "error"
    ) {
      return undefined;
    }
    return data?.filter((charm: ICharm) => {
      if (
        selectedResults.length > 0 &&
        !selectedResults.includes(testResultLabel(charm) ?? "")
      ) {
        return false;
      }
      return filterData.every((filter: IFilterChip) => {
        if (
          filter.lead === "Integration" ||
          filter.lead === TEST_RESULT_FILTER
        ) {
          return true;
        }
        const value = filterMap(charm, filter.lead);
        return value === filter.value;
      });
    });
  }, [data, filterData, tests, testsStatus]);

  const isHidden = hasCharmFilters && charms?.length === 0;
  const setHiddenSections = useSetAtom(hiddenSectionsAtom);
  const id = sectionId(interfaceData);
  useEffect(() => {
    setHiddenSections((prev) =>
      Boolean(prev[id]) === isHidden ? prev : { ...prev, [id]: isHidden }
    );
  }, [id, isHidden]);

  useEffect(() => {
    if (!charms) {
      return;
    }
    const headings = ["Platform", "Stability", "Author", "Charm"];
    // Add charms
    const filters = charms.reduce<ISearchAndFilter[]>(
      (acc: ISearchAndFilter[], charm: ICharm) => {
        headings.forEach((heading) => {
          const chip: IFilterChip = { lead: heading, value: "" };
          chip.value = filterMap(charm, heading);
          const currentObj = {
            id: heading,
            heading,
            chips: [chip],
          };
          acc.push(currentObj);
        });

        return acc;
      },
      [] as ISearchAndFilter[]
    );

    // Integrations
    let integrations = filters.find((item) => item.heading === title);
    if (!integrations) {
      integrations = {
        id: "Integration",
        heading: "Integration",
        chips: [],
      };
      filters.unshift(integrations);
    }
    if (!integrations.chips.find((item) => item.value === title)) {
      integrations.chips.push({
        lead: "Integration",
        value: title,
      });
    }
    // Every test result status is offered, in the order of the legend.
    filters.splice(1, 0, {
      id: TEST_RESULT_FILTER,
      heading: TEST_RESULT_FILTER,
      chips: INTEGRATION_TEST_STATUSES.map(({ label }) => ({
        lead: TEST_RESULT_FILTER,
        value: label,
      })),
    });
    setAvailableFilters(filters);
  }, [charms]);

  if (isHidden) {
    return null;
  }

  return (
    <>
      <hr />
      <Row>
        <Col size={5}>
          <h3
            className="p-heading--4 u-no-margin--bottom"
            id={interfaceData.key}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              {interfaceData.key}
              <span className="u-text--muted">&nbsp;endpoint</span>
              {interfaceData.required === true && (
                <Chip
                  isReadOnly
                  value="Required"
                  appearance="negative"
                  className="u-no-margin--bottom"
                  style={{ marginLeft: "10px" }}
                />
              )}
            </div>
          </h3>
        </Col>
        <Col size={4}>
          <p className="u-fixed-width u-no-margin--bottom">
            This charm{" "}
            <b>{interfaceType === "requires" ? "requires" : "provides"}</b> the{" "}
            <a href={`/integrations/${interfaceData.interface}`}>
              {interfaceData.interface}
            </a>{" "}
            interface.
          </p>
          {charms && charms.length > 0 && <p>It can integrate with:</p>}
          {charms && charms.length === 0 && (
            <p>
              No publicly listed charms{" "}
              <b>{interfaceType === "requires" ? "provide" : "require"}</b> this
              interface.
            </p>
          )}
        </Col>
      </Row>

      <Row>
        <Col emptyLarge={2} size={9}>
          {charms && charms?.length > 0 && (
            <>
              <Row className="p-integration-row__headings u-hide--small">
                <Col size={2}>
                  <p className="p-text--small-caps u-text--muted">Charm</p>
                </Col>
                {/* The platform column continues the charm column. */}
                <Col size={1} />
                <Col size={2}>
                  <p className="p-text--small-caps u-text--muted">Details</p>
                </Col>
                <Col size={2}>
                  <p className="p-text--small-caps u-text--muted">Version</p>
                </Col>
                <Col size={2}>
                  <IntegrationTestLegend />
                </Col>
              </Row>
              <ul className="p-list--divided">
                {charms.map((charm: ICharm, idx) => (
                  <li key={charm.package.name} className="p-list__item">
                    {idx === 0 && <hr />}
                    <InterfaceRow
                      charm={charm}
                      charmName={charmName}
                      endpoint={interfaceData.key}
                      interfaceName={interfaceData.interface}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Col>
      </Row>
      {!charms && (
        <div className="u-fixed-width">
          <Spinner text={`Loading charms for ${interfaceData.interface}`} />
        </div>
      )}
    </>
  );
};
