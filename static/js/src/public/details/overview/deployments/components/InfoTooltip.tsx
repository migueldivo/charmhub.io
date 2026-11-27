import { Tooltip } from "@canonical/react-components";
import type { ReactNode } from "react";

type Props = {
  label: string;
  message: string;
};

export const InfoTooltip = ({ label, message }: Props) => (
  <Tooltip
    message={message}
    position="top-center"
    tooltipClassName="p-deployment-stats__tooltip"
  >
    <button
      type="button"
      className="p-deployment-stats__info"
      aria-label={label}
    >
      <i className="p-icon--information" aria-hidden="true" />
    </button>
  </Tooltip>
);

type HeadingProps = {
  level: 3 | 4;
  children: ReactNode;
  info: Props;
  className?: string;
};

// Keeps the info button out of the heading, so screen readers announce just
// the heading text as its name.
export const HeadingWithInfo = ({
  level,
  children,
  info,
  className,
}: HeadingProps) => {
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <div className={`p-deployment-stats__title ${className ?? ""}`.trim()}>
      <Heading className="p-heading--5">{children}</Heading>
      <InfoTooltip label={info.label} message={info.message} />
    </div>
  );
};

export default InfoTooltip;
