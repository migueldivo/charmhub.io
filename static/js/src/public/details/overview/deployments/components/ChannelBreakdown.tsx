import { Fragment } from "react";

import { DEFINITIONS } from "../definitions";
import { formatNumber, formatShare } from "../format";
import type { IBreakdownTrack } from "../types";
import { HeadingWithInfo } from "./InfoTooltip";

type Props = {
  breakdown: IBreakdownTrack[];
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
      Active models by track and channel
    </HeadingWithInfo>
    <table className="p-deployment-stats__table">
      <thead>
        <tr>
          <th scope="col">Track and channel</th>
          <th scope="col" className="u-align--right">
            Active models
          </th>
          <th scope="col" className="u-align--right">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {breakdown.map((track) => (
          <Fragment key={track.name}>
            <tr className="p-deployment-stats__track">
              <th scope="row">Track {track.name}</th>
              <td className="u-align--right">
                {formatNumber(track.active_models)}
              </td>
              <td className="u-align--right">{formatShare(track.share)}</td>
            </tr>
            {track.channels.map((channel) => (
              <tr key={channel.name} className="p-deployment-stats__channel">
                <th scope="row">{channel.name}</th>
                <td className="u-align--right">
                  {formatNumber(channel.active_models)}
                </td>
                <td className="u-align--right">{formatShare(channel.share)}</td>
              </tr>
            ))}
          </Fragment>
        ))}
      </tbody>
    </table>
    <p className="p-text--small u-text--muted">
      Daily average over the last 7 days.
    </p>
  </>
);

export default ChannelBreakdown;
