/*
 * Local copy of CharmCard from @canonical/store-components 0.57.1, with the
 * deployments quality from the 26.10 store card designs. Remove it once
 * store-components renders deployments.
 */
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { Card } from "@canonical/react-components";
import type { CharmCard as StoreCharmCard } from "@canonical/store-components";
import "@canonical/store-components/dist/components/CharmCard/CharmCard.scss";

import { formatCompact, formatNumber } from "../../formatNumber";

type StoreCardData = ComponentProps<typeof StoreCharmCard>["data"];

export type CharmCardData = StoreCardData & {
  package: StoreCardData["package"] & {
    // All-time deployments. Hidden when missing, so a failed lookup never
    // shows as 0.
    deployments?: number | null;
  };
};

type Props = {
  data: CharmCardData;
  platformIcons?: Record<string, ReactNode>;
};

const FALLBACK_ICON =
  "https://assets.ubuntu.com/v1/be6eb412-snapcraft-missing-icon.svg";

const relativeTimeFormatter = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

type LastUpdated = { full: string; short: string };

// The full relative time, such as "8 months ago", and a short form that fits
// beside deployments and the channel in the card footer, such as "8mo ago".
export const formatLastUpdated = (lastUpdated: string): LastUpdated => {
  const date = new Date(lastUpdated);
  if (Number.isNaN(date.getTime())) {
    return { full: lastUpdated, short: lastUpdated };
  }
  const elapsedDays = Math.round(
    (date.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  const days = Math.abs(elapsedDays);
  if (days < 30) {
    return {
      full: relativeTimeFormatter.format(elapsedDays, "day"),
      short: days === 0 ? "today" : `${days}d ago`,
    };
  }
  const elapsedMonths = Math.round(elapsedDays / 30.4375);
  if (Math.abs(elapsedMonths) < 12) {
    return {
      full: relativeTimeFormatter.format(elapsedMonths, "month"),
      short: `${Math.abs(elapsedMonths)}mo ago`,
    };
  }
  const elapsedYears = Math.round(elapsedMonths / 12);
  return {
    full: relativeTimeFormatter.format(elapsedYears, "year"),
    short: `${Math.abs(elapsedYears)}y ago`,
  };
};

const platformDetails: Record<string, { alt: string; src: string }> = {
  kubernetes: {
    alt: "Kubernetes",
    src: "https://assets.ubuntu.com/v1/f1852c07-Kubernetes.svg",
  },
  vm: {
    alt: "Machine",
    src: "https://assets.ubuntu.com/v1/99dc6866-machine.svg",
  },
};

export const CharmCard = ({ data, platformIcons }: Props) => {
  const { package: charm } = data;
  const displayName = charm.display_name || charm.name.replace(/-/g, " ");
  const href = `/${charm.name}`;
  const deployments = charm.deployments || null;
  const lastUpdated = charm.last_updated
    ? formatLastUpdated(charm.last_updated)
    : null;
  const showFooter = Boolean(
    deployments || charm.channel?.name || charm.last_updated
  );

  const handleClick = (event: MouseEvent) => {
    if (!(event.target instanceof HTMLAnchorElement)) {
      window.location.href = href;
    }
  };

  return (
    <Card className="sc-charm-card u-no-margin--bottom" onClick={handleClick}>
      <div className="sc-charm-card__body">
        <div className="p-media-object u-no-margin--bottom">
          <img
            alt=""
            className="p-media-object__image"
            data-testid="package-icon"
            height={44}
            src={charm.icon_url || FALLBACK_ICON}
            width={44}
          />
          <div className="p-media-object__details">
            <h6 className="sc-charm-card__title p-heading--5 u-no-margin--bottom">
              <a className="p-link--soft" href={href}>
                {displayName}
              </a>
            </h6>
            {data.publisher && (
              <p className="sc-charm-card__publisher u-text--muted">
                <span className="sc-charm-card__publisher-name">
                  {data.publisher.display_name || data.publisher.name}
                </span>
                {data.publisher.validation === "verified" && (
                  <img
                    alt="Verified account"
                    className="sc-charm-card__verified u-vertical-align--middle"
                    height={14}
                    src="https://assets.ubuntu.com/v1/ba8a4b7b-Verified.svg"
                    title="Verified account"
                    width={14}
                  />
                )}
                {(data.publisher.validation === "star" ||
                  data.publisher.validation === "starred") && (
                  <img
                    alt="Star developer"
                    className="sc-charm-card__verified u-vertical-align--middle"
                    height={14}
                    src="https://assets.ubuntu.com/v1/d810dee9-Orange+Star.svg"
                    title="Star developer"
                    width={14}
                  />
                )}
              </p>
            )}
          </div>
        </div>
        <p className="sc-charm-card__summary">
          {charm.summary || charm.description}
        </p>
        <div className="sc-charm-card__qualities u-align--bottom">
          <div className="sc-charm-card__categories">
            {data.categories?.[0] && (
              <span
                className="p-chip is-readonly u-no-margin--right u-no-margin--bottom"
                data-testid="primary-category"
              >
                <span className="p-chip__value">
                  {data.categories[0].display_name}
                </span>
              </span>
            )}
            {data.categories && data.categories.length > 1 && (
              <span
                className="p-chip is-readonly u-no-margin--right u-no-margin--bottom"
                title={data.categories
                  .slice(1)
                  .map((category) => category.display_name)
                  .join(", ")}
              >
                <span className="p-chip__value">
                  +{data.categories.length - 1}
                </span>
              </span>
            )}
          </div>
          {charm.platforms && charm.platforms.length > 0 && (
            <div
              className={`sc-charm-card__platforms ${
                data.categories?.length
                  ? "sc-charm-card__platforms--divided"
                  : ""
              }`}
              data-testid="charm-platforms"
            >
              {charm.platforms.map((platform) => {
                const platformIcon = platformIcons?.[platform];
                const details = platformDetails[platform];
                if (platformIcon) {
                  return (
                    <span key={platform} title={`Deployable on ${platform}`}>
                      {platformIcon}
                    </span>
                  );
                }
                if (details) {
                  return (
                    <img
                      alt={details.alt}
                      height={24}
                      key={platform}
                      src={details.src}
                      title={`Deployable on ${details.alt}`}
                      width={24}
                    />
                  );
                }
                return (
                  <span className="sc-charm-card__platform-name" key={platform}>
                    {platform}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {showFooter && (
        <footer className="sc-charm-card__footer">
          {deployments && (
            <span
              className="p-charm-card__deployments"
              data-testid="charm-deployments"
              title={`${formatNumber(deployments)} deployments, all time`}
            >
              <i className="p-icon--begin-downloading" aria-hidden="true" />
              <span aria-hidden="true">{formatCompact(deployments)}</span>
              <span className="u-off-screen">
                {formatNumber(deployments)} deployments
              </span>
            </span>
          )}
          {charm.channel?.name && (
            <span
              className="p-charm-card__channel"
              title={`Default channel ${charm.channel.name}`}
            >
              <span>{charm.channel.name}</span>
            </span>
          )}
          {lastUpdated && (
            <span
              className="p-charm-card__updated"
              title={`Updated ${lastUpdated.full}`}
            >
              <i
                aria-hidden="true"
                className="p-icon--revisions"
                data-testid="revisions-icon"
              />
              <time dateTime={charm.last_updated}>
                <span aria-hidden="true">{lastUpdated.short}</span>
                <span className="u-off-screen">Updated {lastUpdated.full}</span>
              </time>
            </span>
          )}
        </footer>
      )}
    </Card>
  );
};

export default CharmCard;
