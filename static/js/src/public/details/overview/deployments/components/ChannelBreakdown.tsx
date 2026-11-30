import { DEFINITIONS } from "../definitions";
import { formatNumber, formatShare } from "../format";
import type { IChannelActiveModels } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  breakdown: IChannelActiveModels[];
};

export const ChannelBreakdown = ({ breakdown }: Props) => (
  <>
    <HeadingWithInfo
      level={3}
      info={{
        label: "About active models",
        message: DEFINITIONS.activeModels,
      }}
    >
      Active models by channel
    </HeadingWithInfo>
    <table className="p-deployment-stats__table">
      <thead>
        <tr>
          <th scope="col">Channel</th>
          <th scope="col" className="u-align--right">
            Active models
          </th>
          <th scope="col" className="u-align--right">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {breakdown.map((channel) => (
          <tr key={channel.name}>
            <th scope="row">{channel.name}</th>
            <td className="u-align--right">
              {formatNumber(channel.active_models)}
            </td>
            <td className="u-align--right">{formatShare(channel.share)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="p-text--small u-text--muted">
      Daily average over the last 7 days.
    </p>
  </>
);

export default ChannelBreakdown;
