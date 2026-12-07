"""
Mock deployment metrics for the charm quality indicator prototype.

Stands in for the Store's charm metrics API (SN-6503) until Charmhub can
use it. fetch_metrics() returns the shape of the snap metrics API
(POST /dev/api/snaps/metrics): one entry per requested metric, with daily
"buckets" and one "series" per channel or Juju version. build_response()
prepares everything the page shows, so the frontend only renders it.

Names used on the page:
- Deployments: how many times Juju downloaded the charm to deploy or refresh
  it, including automated testing (CI). A count, so it's summed over time.
- Active models: Juju models that refreshed the charm on a given day. A
  daily snapshot, so it's averaged over time and never summed.

postgresql follows the sample metrics shared by the Store team for
24 Aug to 21 Sep 2026. Every other charm gets stable, made-up numbers.
"""

import hashlib
import re
from datetime import date, timedelta

# Fixed so the mock is stable between page loads. Matches
# integration_tests_mock.REFERENCE_DATE.
REFERENCE_DATE = date(2026, 11, 27)
# The latest complete day of data.
AS_OF = REFERENCE_DATE - timedelta(days=1)

# The metrics API accepts intervals of up to a year.
HISTORY_DAYS = 365
# With less history than this, trends would be misleading.
MIN_TREND_DAYS = 28
DAYS_SHOWN = 30
WEEKS_SHOWN = 12
MONTHS_SHOWN = 12

RISKS = ["stable", "candidate", "beta", "edge"]
RISK_WEIGHTS = {"stable": 1.0, "candidate": 0.04, "beta": 0.025, "edge": 0.03}
BRANCH_WEIGHT = 0.005

# The headline active models figure is a daily average over this many
# days, so it reflects current use.
HEADLINE_DAYS = 7
# The channel and Juju version shares are daily averages over this many days.
SHARE_DAYS = 30

# Channels below this share of active models are grouped as "Other channels"
# in the chart, so the legend stays readable. The breakdown table lists them
# all.
MIN_CHANNEL_SHARE = 0.02

JUJU_VERSIONS = ["4.0", "3.6", "3.5", "3.4", "3.3", "3.1", "2.9"]
JUJU_WEIGHTS = {
    "4.0": 12,
    "3.6": 58,
    "3.5": 9,
    "3.4": 8,
    "3.3": 3,
    "3.1": 4,
    "2.9": 6,
}

CALIBRATION = {
    # From the Store team's sample: about 400 active models, mostly on
    # 14/stable, with 16 being adopted.
    "postgresql": {
        "first_seen": date(2021, 4, 1),
        "active_models": 420,
        # Share of active models per track: a year ago, now.
        "tracks": {
            "14": (0.58, 0.49),
            "16": (0.10, 0.25),
            "latest": (0.32, 0.26),
        },
    },
}

STATES = ("new", "unavailable")


class MetricsUnavailable(Exception):
    """The metrics API failed or didn't respond."""


def _stable_number(*parts):
    digest = hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()
    return int(digest[:8], 16)


def _jitter(low, high, *parts):
    return low + (high - low) * (_stable_number(*parts) % 1000) / 999


def _days(start, end):
    return [start + timedelta(days=i) for i in range((end - start).days + 1)]


def _format_day(value):
    return f"{value.day} {value:%b %Y}"


def first_seen(name):
    calibration = CALIBRATION.get(name)
    if calibration:
        return calibration["first_seen"]
    return AS_OF - timedelta(days=420 + _stable_number(name, "age") % 1500)


def _active_models_scale(name):
    calibration = CALIBRATION.get(name)
    if calibration:
        return calibration["active_models"]
    # Spread charms between about 15 and 2,500 active models.
    return round(
        10 ** (1.2 + 2.2 * (_stable_number(name, "scale") % 1000) / 999)
    )


def _year_progress(day):
    """0 a year before AS_OF, 1 on AS_OF."""
    return max(0.0, min(1.0, 1 - (AS_OF - day).days / (HISTORY_DAYS - 1)))


def _total_models(name, day, first):
    """Expected active models across every channel on a day."""
    if day < first:
        return 0.0
    scale = _active_models_scale(name)
    # Adoption builds up over the first 90 days after publishing.
    scale *= min(1.0, 0.05 + 0.95 * (day - first).days / 90)
    year_start = AS_OF - timedelta(days=HISTORY_DAYS - 1)
    if day >= year_start:
        return scale * (0.8 + 0.2 * _year_progress(day))
    progress = (day - first).days / max(1, (year_start - first).days)
    return scale * (0.15 + 0.65 * progress)


def _downloads(name, day, first):
    models = _total_models(name, day, first)
    if not models:
        return 0
    value = models * 0.85 * _jitter(0.7, 1.3, name, "downloads", day)
    # Scheduled CI runs every Tuesday, like the spikes in the sample.
    if day.weekday() == 1:
        value += models * 1.9 * _jitter(0.8, 1.2, name, "ci", day)
    return round(value)


def total_deployments(name, first=None):
    """All-time deployments, as shown on charm cards."""
    first = first or first_seen(name)
    return sum(_downloads(name, day, first) for day in _days(first, AS_OF))


def parse_channel(name):
    """
    Split a channel into track, risk and branch. A channel without a track,
    such as "stable", is on the "latest" track.
    """
    parts = name.split("/")
    if parts[0] in RISKS:
        parts = ["latest"] + parts
    track = parts[0]
    risk = parts[1] if len(parts) > 1 else "stable"
    branch = "/".join(parts[2:]) or None
    full_name = f"{track}/{risk}" + (f"/{branch}" if branch else "")
    return {"name": full_name, "track": track, "risk": risk, "branch": branch}


def _version_tuple(value):
    numbers = []
    for part in str(value).split("."):
        if not part.isdigit():
            break
        numbers.append(int(part))
    return tuple(numbers)


def _numeric_track(track):
    return bool(re.fullmatch(r"\d+(\.\d+)*", track))


def _track_shares(name, tracks, progress):
    """Share of active models per track on a day, adding up to 1."""
    calibration = CALIBRATION.get(name, {}).get("tracks", {})
    numeric = sorted(
        (track for track in tracks if _numeric_track(track)),
        key=_version_tuple,
    )
    newest = numeric[-1] if len(numeric) > 1 else None
    weights = {}
    for track in tracks:
        if track in calibration:
            start, end = calibration[track]
        elif track == newest:
            # The newest track is being adopted.
            start, end = 0.3, 1.6
        elif _numeric_track(track):
            start, end = 1.0, 0.8
        elif track == "latest":
            start, end = 0.8, 0.6
        else:
            start, end = 0.2, 0.2
        jitter = _jitter(0.8, 1.2, name, "track", track)
        weights[track] = (start + (end - start) * progress) * jitter
    total = sum(weights.values()) or 1
    return {track: weight / total for track, weight in weights.items()}


def _channel_weights(channels):
    """Relative weight of each channel within its track."""
    weights = {}
    for channel in channels:
        parsed = parse_channel(channel)
        weight = RISK_WEIGHTS.get(parsed["risk"], 0.02)
        if parsed["branch"]:
            weight *= BRANCH_WEIGHT
        weights[parsed["name"]] = (parsed["track"], weight)
    return weights


def _channel_series(name, channels, first, days):
    weights = _channel_weights(channels)
    tracks = {track for track, _ in weights.values()}
    # A track with only edge or beta channels has far fewer models.
    track_strength = {
        track: max(w for t, w in weights.values() if t == track)
        for track in tracks
    }
    series = {channel: [] for channel in weights}
    for day in days:
        total = _total_models(name, day, first)
        shares = _track_shares(name, tracks, _year_progress(day))
        strength_total = sum(
            shares[track] * track_strength[track] for track in tracks
        )
        for channel, (track, weight) in weights.items():
            track_total = sum(w for t, w in weights.values() if t == track)
            value = (
                total
                * shares[track]
                * track_strength[track]
                / (strength_total or 1)
                * weight
                / track_total
            )
            jitter = _jitter(0.75, 1.25, name, channel, day)
            series[channel].append(round(value * jitter))
    return series


def _juju_shares(name):
    weights = {
        version: JUJU_WEIGHTS[version] * _jitter(0.7, 1.3, name, version)
        for version in JUJU_VERSIONS
    }
    total = sum(weights.values())
    return {version: weight / total for version, weight in weights.items()}


def _round_to_total(values, total):
    """
    Round each value so that they add up to total, giving the leftover units
    to the largest remainders.
    """
    rounded = {key: int(value) for key, value in values.items()}
    leftover = total - sum(rounded.values())
    by_remainder = sorted(
        values, key=lambda key: values[key] - rounded[key], reverse=True
    )
    for key in by_remainder[:leftover]:
        rounded[key] += 1
    return rounded


def _juju_series(name, channels, first, days):
    """
    Each day's active models split by Juju version. They add up to the same
    daily totals as the channel series, as each model is counted once.
    """
    shares = _juju_shares(name)
    channel_series = _channel_series(name, channels, first, days)
    daily_totals = [sum(day) for day in zip(*channel_series.values())]
    series = {version: [] for version in shares}
    for day, total in zip(days, daily_totals):
        weights = {
            version: share * _jitter(0.85, 1.15, name, version, day)
            for version, share in shares.items()
        }
        weight_total = sum(weights.values())
        values = _round_to_total(
            {
                version: total * weight / weight_total
                for version, weight in weights.items()
            },
            total,
        )
        for version, value in values.items():
            series[version].append(value)
    return series


def fetch_metrics(name, channels, filters, first=None):
    """
    Answer a metrics request like the snap metrics API does. Each filter
    has a metric_name, start and end (ISO dates). Supported metrics:
    daily_downloads, installed_base_by_channel and
    installed_base_by_juju_version.
    """
    first = first or first_seen(name)
    metrics = []
    for metric_filter in filters:
        metric_name = metric_filter["metric_name"]
        start = max(date.fromisoformat(metric_filter["start"]), first)
        end = min(date.fromisoformat(metric_filter["end"]), AS_OF)
        days = _days(start, end) if start <= end else []
        entry = {
            "status": "OK" if days else "NO_DATA",
            "metric_name": metric_name,
            "buckets": [day.isoformat() for day in days],
            "series": [],
        }
        if days and metric_name == "daily_downloads":
            entry["series"] = [
                {
                    "name": "downloads",
                    "values": [_downloads(name, day, first) for day in days],
                }
            ]
        elif days and metric_name == "installed_base_by_channel":
            entry["series"] = [
                {"name": channel, "values": values, "currently_released": True}
                for channel, values in _channel_series(
                    name, channels, first, days
                ).items()
            ]
        elif days and metric_name == "installed_base_by_juju_version":
            entry["series"] = [
                {"name": version, "values": values}
                for version, values in _juju_series(
                    name, channels, first, days
                ).items()
            ]
        metrics.append(entry)
    return {"metrics": metrics}


def _mean(values):
    return sum(values) / len(values) if values else 0


def _change(current, previous):
    if not previous:
        return None
    return round((current - previous) / previous, 4)


def _day_buckets(first):
    buckets = []
    for index in range(DAYS_SHOWN - 1, -1, -1):
        day = AS_OF - timedelta(days=index)
        if day < first:
            continue
        buckets.append(
            {
                "label": f"{day.day} {day:%b}",
                "long_label": _format_day(day),
                "start": day,
                "end": day,
                "partial": False,
            }
        )
    return buckets


def _week_buckets(first):
    buckets = []
    for index in range(WEEKS_SHOWN - 1, -1, -1):
        end = AS_OF - timedelta(days=7 * index)
        start = end - timedelta(days=6)
        if end < first:
            continue
        buckets.append(
            {
                "label": f"{start.day} {start:%b}",
                "long_label": f"{_format_day(start)} to {_format_day(end)}",
                "start": start,
                "end": end,
                "partial": start < first,
            }
        )
    return buckets


def _month_buckets(first):
    buckets = []
    year, month = AS_OF.year, AS_OF.month
    months = []
    for _ in range(MONTHS_SHOWN):
        months.append((year, month))
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)
    for year, month in reversed(months):
        start = date(year, month, 1)
        next_month = date(year + month // 12, month % 12 + 1, 1)
        end = min(next_month - timedelta(days=1), AS_OF)
        if end < first:
            continue
        partial = start < first or end < next_month - timedelta(days=1)
        long_label = f"{start:%B %Y}"
        if end < next_month - timedelta(days=1):
            long_label += f" (to {_format_day(end)})"
        buckets.append(
            {
                "label": f"{start:%b}",
                "long_label": long_label,
                "start": start,
                "end": end,
                "partial": partial,
            }
        )
    return buckets


def _group_channels(channel_series):
    """
    Order channels by recent active models and fold the smallest into
    "Other channels", so the chart legend stays readable.
    """
    recent = {
        name: _mean(values[-SHARE_DAYS:])
        for name, values in channel_series.items()
    }
    total = sum(recent.values()) or 1
    ordered = sorted(channel_series, key=lambda name: (-recent[name], name))
    kept = [
        name for name in ordered if recent[name] / total >= MIN_CHANNEL_SHARE
    ]
    folded = [name for name in ordered if name not in kept]

    result = [(name, channel_series[name]) for name in kept]
    if len(folded) == 1:
        result.append((folded[0], channel_series[folded[0]]))
    elif folded:
        other = [
            sum(values)
            for values in zip(*(channel_series[name] for name in folded))
        ]
        result.append(("Other channels", other))
    return result


def _bucket_values(days, values, buckets, aggregate):
    by_day = dict(zip(days, values))
    result = []
    for bucket in buckets:
        in_bucket = [
            by_day[day]
            for day in _days(bucket["start"], bucket["end"])
            if day in by_day
        ]
        result.append(round(aggregate(in_bucket)) if in_bucket else 0)
    return result


def _timeline(days, downloads, channel_series, buckets):
    return {
        "buckets": [
            {
                "label": bucket["label"],
                "long_label": bucket["long_label"],
                "start": bucket["start"].isoformat(),
                "end": bucket["end"].isoformat(),
                "partial": bucket["partial"],
            }
            for bucket in buckets
        ],
        "deployments": _bucket_values(days, downloads, buckets, sum),
        # One series per channel, averaged over each period.
        "active_models": [
            {
                "name": name,
                "values": _bucket_values(days, values, buckets, _mean),
            }
            for name, values in _group_channels(channel_series)
        ],
    }


def _recent_averages(series):
    """
    Each series' daily average over the last SHARE_DAYS days, rounded so
    they add up to the rounded average of the daily totals. The channel bars
    and the Juju version donut then show the same total.
    """
    averages = {
        name: _mean(values[-SHARE_DAYS:]) for name, values in series.items()
    }
    return _round_to_total(averages, round(sum(averages.values())))


def _breakdown(channel_series):
    """
    Every channel with active models, as a daily average over the last
    SHARE_DAYS days, from most to fewest.
    """
    recent = _recent_averages(channel_series)
    total = sum(recent.values()) or 1
    channels = [
        {
            "name": parse_channel(channel)["name"],
            "active_models": value,
            "share": round(value / total, 4),
        }
        for channel, value in recent.items()
        if value
    ]
    channels.sort(key=lambda c: (-c["active_models"], c["name"]))
    return channels


def _juju_versions(juju_metric):
    series = juju_metric["series"] if juju_metric["status"] == "OK" else []
    recent = _recent_averages({s["name"]: s["values"] for s in series})
    total = sum(recent.values())
    if not total:
        return None
    versions = [
        {
            "version": version,
            "active_models": value,
            "share": round(value / total, 4),
        }
        for version, value in sorted(
            recent.items(),
            key=lambda item: _version_tuple(item[0]),
            reverse=True,
        )
        if value
    ]
    most_used = max(versions, key=lambda v: v["active_models"])
    return {
        "versions": versions,
        "most_used": most_used["version"],
        "most_used_share": most_used["share"],
    }


def _metric(response, metric_name):
    for entry in response["metrics"]:
        if entry["metric_name"] == metric_name:
            if entry["status"] == "FAIL":
                raise MetricsUnavailable(metric_name)
            return entry
    raise MetricsUnavailable(metric_name)


def build_response(name, channels, state=None):
    """
    Everything the deployment stats on the charm page show. state forces
    "new" (published 11 days ago) or "unavailable" to demo those states.
    """
    if state == "unavailable":
        raise MetricsUnavailable("Forced by the demo state")

    first = first_seen(name)
    if state == "new":
        first = AS_OF - timedelta(days=11)

    start = (AS_OF - timedelta(days=HISTORY_DAYS - 1)).isoformat()
    shares_start = (AS_OF - timedelta(days=SHARE_DAYS - 1)).isoformat()
    end = AS_OF.isoformat()
    response = fetch_metrics(
        name,
        channels,
        [
            {"metric_name": "daily_downloads", "start": start, "end": end},
            {
                "metric_name": "installed_base_by_channel",
                "start": start,
                "end": end,
            },
            {
                "metric_name": "installed_base_by_juju_version",
                "start": shares_start,
                "end": end,
            },
        ],
        first=first,
    )
    downloads_metric = _metric(response, "daily_downloads")
    channels_metric = _metric(response, "installed_base_by_channel")
    juju_metric = _metric(response, "installed_base_by_juju_version")

    base = {
        "as_of": end,
        "as_of_label": _format_day(AS_OF),
        "first_day": first.isoformat(),
        "first_day_label": _format_day(first),
    }
    if downloads_metric["status"] == "NO_DATA":
        return {**base, "status": "no_data"}

    days = [date.fromisoformat(day) for day in downloads_metric["buckets"]]
    downloads = downloads_metric["series"][0]["values"]
    channel_series = {
        s["name"]: s["values"] for s in channels_metric["series"]
    }
    totals = [sum(day) for day in zip(*channel_series.values())] or [0]
    has_trend = len(days) >= MIN_TREND_DAYS

    deployments_30d = sum(downloads[-30:])
    previous_30d = sum(downloads[-60:-30]) if len(days) >= 60 else None
    # Compared with the same number of days, 30 days earlier.
    active_models = round(_mean(totals[-HEADLINE_DAYS:]))
    active_models_before = (
        round(_mean(totals[-HEADLINE_DAYS - 30 : -30]))
        if len(totals) >= HEADLINE_DAYS + 30
        else None
    )

    summary = {
        "total_deployments": total_deployments(name, first),
        "deployments_30d": deployments_30d,
        "deployments_30d_change": _change(deployments_30d, previous_30d),
        "active_models": active_models,
        "active_models_change": _change(active_models, active_models_before),
    }

    timeline = None
    if has_trend:
        timeline = {
            "daily": _timeline(
                days, downloads, channel_series, _day_buckets(first)
            ),
            "weekly": _timeline(
                days, downloads, channel_series, _week_buckets(first)
            ),
            "monthly": _timeline(
                days, downloads, channel_series, _month_buckets(first)
            ),
        }

    return {
        **base,
        "status": "ok" if has_trend else "new",
        "summary": summary,
        "timeline": timeline,
        "breakdown": _breakdown(channel_series),
        "juju_versions": _juju_versions(juju_metric),
    }
