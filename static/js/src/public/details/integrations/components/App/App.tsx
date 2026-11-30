import { useAtom, useAtomValue } from "jotai";
import type {
  IFilterChip,
  IInterfaceData,
  IIntegrationCharm,
} from "../../types";
import { useQuery } from "react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Row,
  Col,
  Spinner,
  SearchAndFilter,
} from "@canonical/react-components";
import { InterfaceItem } from "../InterfaceItem";
import {
  filterChipsSelector,
  filterState,
  hiddenSectionsAtom,
  sectionId,
} from "../../state";

// How far below the top of the viewport a section heading has to scroll
// before it's highlighted in the side navigation.
const ACTIVE_SECTION_OFFSET = 120;
import { SearchAndFilterChip } from "@canonical/react-components/dist/components/SearchAndFilter/types";

export const getIntegrationsResponse = async (
  charm: string
): Promise<{
  integrations: IInterfaceData[];
  charm: IIntegrationCharm | null;
}> => {
  let resp;
  const url = new URL(document.location.href);
  const selectedChannel = url.searchParams.get("channel");
  if (selectedChannel) {
    resp = await fetch(
      `/${charm}/integrations.json?channel=${selectedChannel}`
    );
  } else {
    resp = await fetch(`/${charm}/integrations.json`);
  }
  const json = await resp.json();
  if (!json.grouped_relations) {
    return { integrations: [], charm: json.charm ?? null };
  }

  const data = json.grouped_relations;
  const provides =
    data?.provides.map((item: IInterfaceData) => ({
      ...item,
      type: "provides",
    })) ?? [];
  const requires =
    data?.requires.map((item: IInterfaceData) => ({
      ...item,
      type: "requires",
    })) ?? [];

  return {
    integrations: [...provides, ...requires],
    charm: json.charm ?? null,
  };
};

export const getIntegrations = async (
  charm: string
): Promise<IInterfaceData[]> =>
  (await getIntegrationsResponse(charm)).integrations;

export const App = () => {
  const charm = window.location.pathname.split("/")[1];
  const [filterData, setFilterData] = useAtom(filterState);
  const availableFilters = useAtomValue(filterChipsSelector);
  const hiddenSections = useAtomValue(hiddenSectionsAtom);
  const [activeId, setActiveId] = useState(
    decodeURIComponent(window.location.hash.slice(1))
  );
  // The section the user jumped to. It stays highlighted and in view, while
  // charms above it load, until the user scrolls.
  const jumpedTo = useRef<string | null>(activeId || null);
  const contentRef = useRef<HTMLDivElement>(null);

  const { data: response, status } = useQuery(
    ["integrations", charm],
    () => getIntegrationsResponse(charm),
    {
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  );
  const data = response?.integrations;
  const charmSummary = response?.charm;

  const integrationCount = useMemo(() => data?.length ?? 0, [data]);

  const filterValues = useMemo(
    () =>
      filterData
        .filter((item: IFilterChip) => item.lead === "Integration")
        .map((item: IFilterChip) => item.value),
    [filterData]
  );

  const filteredData = useMemo(
    () =>
      filterValues.length === 0
        ? data
        : data?.filter((item) => {
            const key = `${item.key} | ${item.interface}`;
            return filterValues.includes(key);
          }),
    [data, filterValues]
  );

  // Sections left after filtering, in page order.
  const visibleData = useMemo(
    () => filteredData?.filter((item) => !hiddenSections[sectionId(item)]),
    [filteredData, hiddenSections]
  );
  const visibleIds = useMemo(
    () => visibleData?.map((item) => item.key) ?? [],
    [visibleData]
  );
  const visibleIdsKey = visibleIds.join(" ");
  const shownCount = visibleData?.length ?? integrationCount;

  useEffect(() => {
    if (visibleIds.length === 0) {
      return;
    }
    let frame = 0;

    const update = () => {
      frame = 0;
      if (jumpedTo.current) {
        const target = document.getElementById(jumpedTo.current);
        if (target) {
          target.scrollIntoView();
          setActiveId(jumpedTo.current);
          return;
        }
        jumpedTo.current = null;
      }
      const scrolledToBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2;
      let current = visibleIds[0];
      if (scrolledToBottom) {
        current = visibleIds[visibleIds.length - 1];
      } else {
        for (const id of visibleIds) {
          const el = document.getElementById(id);
          if (!el || el.getBoundingClientRect().top > ACTIVE_SECTION_OFFSET) {
            break;
          }
          current = id;
        }
      }
      setActiveId(current);
    };
    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };
    const stopJump = () => {
      jumpedTo.current = null;
    };
    const stopJumpOnKey = (e: KeyboardEvent) => {
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(e.key)
      ) {
        stopJump();
      }
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("wheel", stopJump, { passive: true });
    window.addEventListener("touchmove", stopJump, { passive: true });
    window.addEventListener("pointerdown", stopJump);
    window.addEventListener("keydown", stopJumpOnKey);
    // Sections grow as their charms load, which moves the ones below.
    const observer =
      typeof ResizeObserver !== "undefined" && contentRef.current
        ? new ResizeObserver(schedule)
        : null;
    if (observer && contentRef.current) {
      observer.observe(contentRef.current);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", stopJump);
      window.removeEventListener("touchmove", stopJump);
      window.removeEventListener("pointerdown", stopJump);
      window.removeEventListener("keydown", stopJumpOnKey);
      observer?.disconnect();
    };
  }, [visibleIdsKey]);

  const renderSideNav = (data: IInterfaceData[], type: string) => {
    const hasItems = data.some(
      (interfaceItem: IInterfaceData) => interfaceItem.type === type
    );
    if (!hasItems) {
      return null;
    } else {
      return (
        <>
          <h3
            className="p-side-navigation__heading"
            style={{ paddingLeft: 0, paddingTop: 10 }}
          >
            {type.toUpperCase()}
          </h3>
          {data.map((interfaceItem: IInterfaceData) => {
            if (interfaceItem.type === type) {
              return (
                <li
                  key={`${interfaceItem.key}|${interfaceItem.interface}`}
                  className="p-side-navigation__item"
                >
                  <a
                    className={`p-side-navigation__link ${
                      interfaceItem.key === activeId ? "is-active" : ""
                    }`}
                    aria-current={
                      interfaceItem.key === activeId ? "location" : undefined
                    }
                    href={`#${interfaceItem.key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpedTo.current = interfaceItem.key;
                      setActiveId(interfaceItem.key);
                      window.history.replaceState(
                        null,
                        "",
                        `#${interfaceItem.key}`
                      );
                      document
                        .getElementById(interfaceItem.key)
                        ?.scrollIntoView();
                    }}
                  >
                    {`${interfaceItem.key}`}
                  </a>
                </li>
              );
            } else {
              return null;
            }
          })}
        </>
      );
    }
  };

  return (
    <Col size={12}>
      {!data && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "10rem",
          }}
        >
          <Spinner text="Loading..." />
        </div>
      )}
      {data && integrationCount > 0 && (
        <Row className="p-details-tab__content">
          <Col size={3} className="p-details-tab__content__sidebar">
            <div
              className="p-side-navigation"
              style={{ position: "sticky", top: "0" }}
            >
              <ul className="p-side-navigation__list">
                {visibleData && renderSideNav(visibleData, "provides")}
                {visibleData && renderSideNav(visibleData, "requires")}
              </ul>
            </div>
          </Col>
          <Col size={9} className="p-details-tab__content__body">
            <div ref={contentRef}>
              {charmSummary && (
                <h2 className="p-heading--4 p-integrations__title">
                  Integrations for {charmSummary.display_name}{" "}
                  {charmSummary.channel} {charmSummary.revision}
                </h2>
              )}
              <Row className="p-details-tab__integrations-header">
                <Col size={5}>
                  <Row className="p-details-tab__integrations-header-title">
                    <div className="p-divider u-flex">
                      <div className="p-divider__block">
                        <span>
                          {shownCount} integration
                          {shownCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="p-divider__block">
                        <a href="/integrations">
                          All integration interfaces &rsaquo;
                        </a>
                      </div>
                    </div>
                  </Row>
                </Col>
                <Col size={4}>
                  <div className="p-details-tab__integrations-search">
                    <SearchAndFilter
                      filterPanelData={availableFilters.map(
                        (filter, index) => ({
                          ...filter,
                          id: index,
                        })
                      )}
                      returnSearchData={(searchData: SearchAndFilterChip[]) => {
                        setFilterData((prev) =>
                          prev !== searchData
                            ? (searchData as IFilterChip[])
                            : prev
                        );
                      }}
                    />
                  </div>
                </Col>
              </Row>
              {/* Hidden sections stay mounted so they can reappear when the
                filters change. */}
              {filteredData?.map((interfaceItem: IInterfaceData) => (
                <InterfaceItem
                  key={sectionId(interfaceItem)}
                  interfaceType={interfaceItem!.type!}
                  interfaceData={interfaceItem}
                  charmName={charm}
                />
              ))}
              {visibleData?.length === 0 && (
                <>
                  <hr />
                  <p>No integrations match your selected filters.</p>
                </>
              )}
            </div>
          </Col>
        </Row>
      )}
      {status === "success" && integrationCount === 0 && (
        <div className="p-strip u-no-padding--top">
          <div className="u-fixed-width u-equal-height">
            <div className="charm-empty-docs-icon u-vertically-center">
              <img
                src="https://assets.ubuntu.com/v1/8acd8f55-Integrations.svg"
                alt=""
                width="121"
                height="121"
              />
            </div>
            <div className="col-9 charm-empty-docs-content">
              <h4>No Integrations have been added for this charm</h4>
              <p>
                Integration is a connection an application supports by virtue of
                having a particular endpoint.
              </p>
              <p className="u-no-margin--bottom">
                <a
                  className="p-button--positive u-no-margin--bottom"
                  href="https://juju.is/docs/juju/relation"
                >
                  Learn how to manage charm integrations
                </a>
              </p>
            </div>
          </div>
        </div>
      )}
    </Col>
  );
};

export default App;
