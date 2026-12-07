# Handover: Charmhub deployment stats, backend investigation

Last updated: 7 December 2026

## About this handover

The deployment stats prototype shows how widely a charm is used:

- On the charm's **Description** tab: a sidebar summary and a "Deployment stats" section.
- On **charm cards** in the store: the all-time deployment total.

**All the numbers in it are mock data.** Charmhub can't access the Store's deployment metrics yet.

**This is an investigation task, not a build task.** Please don't build the UI from the prototype yet. The designs aren't final:

- The charts still need design approval.
- The sidebar (LHS) deployment summary isn't aligned with the design system yet.

What we need from you is to find out **whether, and how, we can get real data for each part of the page**, and how to keep it up to date. Section 7 describes the output we're looking for.

This handover covers:

1. The prototype, and where to find it.
2. What we know about the data so far.
3. What to investigate, item by item.
4. The backend contract the prototype uses, and what's mocked.
5. Constraints and risks.
6. Open questions.
7. Expected output, and suggested first steps.

### Related links

| What | Where |
|---|---|
| Jira story | [WD-39668](https://warthogs.atlassian.net/browse/WD-39668): Deployment stats and graph |
| Store epic | [SN-6503](https://warthogs.atlassian.net/browse/SN-6503): Basic publisher metrics for all package types (Store team; assigned to Sivaram Konanki) |
| Sample data shared with Bowen | [PostgreSQL deployment data example](https://docs.google.com/document/d/1Z_-YnyDgB3PkV-aTE1-4gPBRYDTHpH_ekwxt2WBEmSg/edit?tab=t.0) |
| Meeting notes | [Mexico sprint notes on charm quality indicators](https://docs.google.com/document/d/1Ibtv3i15_chZ_Zw3EYdCe69IdBcS5TVLeWGzQJ0pKv0/edit?usp=sharing) (linked from SN-6503) |
| Card design | [26.10 Stores card workshop](https://www.figma.com/design/Fi4HFPeKJd6piB5hVxXWC4/26.10-Stores-card-workshop---Store?node-id=803-24503) |
| Chart design (approved bar chart style) | [27.04 Charmhub Store](https://www.figma.com/design/BeFCJ6viAU4MiDa7RSXXpR/27.04---Charmhub---Store?node-id=531-13531) |

---

## 1. The prototype

| What | Where |
|---|---|
| Shared prototype (static, sign-in required) | https://silver-adventure-zqyyy2g.pages.github.io/grafana-k8s/ |
| Code | `migueldivo/charmhub.io`, branch `charm-quality-indicator` |
| Pages | The store page `/` (cards) and Grafana's Description tab `/grafana-k8s` |
| Demo states | `?deployment_stats=new` (too little history) and `?deployment_stats=unavailable` (request failed) on a charm page |

The shared prototype was published on 4 December, before the mock was changed so the channel bars and the Juju donut add up to the same total. Run the branch locally (section 4) to see the latest version.

The screenshots in this doc are from the local prototype at 1440px wide, on 7 December 2026. All the numbers in them are mock data.

### What the page shows

**Charm card footer:** the all-time deployment total ("↓ 231.3k"), the default channel, and a short "last updated" ("8mo ago").

**Description tab, sidebar summary:** all-time deployments, deployments in the last 30 days, active models (the same 7-day average as the headline), the most used Juju version, and a link to the full stats.

**Description tab, "Deployment stats" section:**

- "Updated daily. Data up to {date}." and a "Learn how we source this data" link (no target yet).
- Three headline figures:
  - **Deployments, all time.**
  - **Deployments in the last 30 days**, with the change from the previous 30 days ("Down 1%").
  - **Active models**, a daily average over the last 7 days (so it reflects current use), with the change from the same 7 days 30 days earlier.
- A stacked bar chart, switchable between **Deployments** and **Active models**, over **30 days** (the default, one bar per day), **12 weeks** or **12 months**. Bars are stacked by channel.
- **Active models by channel:** each channel's share of all active models, top 5 plus "Other". A daily average over the last 30 days.
- **Juju versions in use:** a donut showing which Juju versions users run the charm on, top 5 plus "Other". A daily average over the last 30 days.

Section 3 has a screenshot of each part, next to the questions about it.

### Demo states

**`?deployment_stats=new`:** a charm with less than 4 weeks of history. The page says so, and shows the figures without trends or the usage chart.

![The deployment stats section for a new charm: a "Not enough history yet" notification, the three figures without changes, and the channel and Juju version charts](./deployment-stats-screenshots/state-new.png)

**`?deployment_stats=unavailable`:** the metrics request failed. The page says the stats are temporarily unavailable, and shows no numbers.

![The deployment stats section when the data can't be loaded: "Deployment stats are temporarily unavailable. Try again later."](./deployment-stats-screenshots/state-unavailable.png)

### Two different metrics

The prototype uses two metrics, and they behave differently. Please keep this distinction in mind for everything below:

| Name on the page | What it counts | Over a period |
|---|---|---|
| **Deployments** | Each time Juju downloaded the charm to deploy or refresh it, including automated use such as CI. An event count. | **Summed** (for example, deployments in the last 30 days) |
| **Active models** | Juju models running the charm on a given day. A daily snapshot. | **Averaged** (for example, the average daily active models over a week). Never summed: summing daily snapshots counts the same models many times |

---

## 2. What we know about the data so far

### The PostgreSQL sample (the Google Doc)

The doc shared with Bowen has 29 days of data for `postgresql` (24 August to 21 September 2026), with:

- **Downloads per day:** a single total, with no channel breakdown.
- **Models refreshing per channel per day:** the number of models on each channel each day, about 350–420 models in total.

Things we noticed in it:

- Downloads spike every Tuesday (about 1,100 against a median of about 370 a day). This looks like scheduled CI or automation, so downloads overstate real use.
- Daily channel numbers are noisy (14/stable ranges from 109 to 319), so averages over several days read better than single days. This is why the headline active models figure is a 7-day average rather than the latest day.
- Channel names follow `track/risk[/branch]`. A bare `stable` means `latest/stable`.
- There's no breakdown by revision or version, and no Juju version breakdown.

### What Bowen said is available

From Bowen's comment on [SN-6503](https://warthogs.atlassian.net/browse/SN-6503), the Store has these metrics for charms:

- Daily and weekly installed (deployed) base by **channel, architecture, version and country**.
- Daily and weekly **deployment change**.
- **Downloads** by country, by version, and in total. Bowen noted that downloads can differ slightly from deploys.
- "We have more data pivots."

**This hasn't been checked.** Please confirm what really exists, at what granularity, and how Charmhub could access it.

### What the prototype assumes

The mock in `webapp/store/deployment_stats_mock.py` copies the shape of the **snap metrics API** (`POST /dev/api/snaps/metrics`):

- Each request lists metrics by name, with a start and end date.
- Each metric comes back with daily `buckets` and one `series` per channel or Juju version.

It requests three metrics: `daily_downloads`, `installed_base_by_channel` and `installed_base_by_juju_version`. **These names are our guesses based on the snap API, not a confirmed charm API.** The mock also assumes a request can cover at most one year, like the snap API.

---

## 3. What to investigate

For each item: what the page shows, how the prototype works it out, and what we need to know.

### 3.1 All-time deployments

**Shown on:** the Description tab headline, the sidebar summary and every charm card (see 3.6).

![The top of the deployment stats section: "Updated daily. Data up to 26 Nov 2026", then three figures: 231.3k deployments all time, 15.4k in the last 30 days (down 1%), and 438 active models (down 11% from 30 days ago)](./deployment-stats-screenshots/headline-figures.png)

![The sidebar summary: 231.3k deployments all time, 15.4k in the last 30 days (down 1%), 438 active models, most used on Juju 3.6, and a "See deployment stats" link](./deployment-stats-screenshots/sidebar-summary.png)

**Prototype:** sums mock daily downloads since the charm was first published (`total_deployments` in the mock).

**Questions:**

- Is there a **lifetime total** (all-time downloads or deployments) for a charm?
- If not, can we sum daily or weekly data back to the charm's first release? How far back does the Store keep history, and is there a limit on how much one request can cover?
- Are CI and other automated deployments included? Can they be filtered out, or should we just explain that they're included (the ticket's acceptance criteria accept either, as long as users are told)?

### 3.2 Deployments over time: last 30 days, 12 weeks, 12 months

**Shown on:** the "Last 30 days" headline figure (see 3.1), and the Deployments view of the bar chart.

![Deployments per day over 30 days: one bar per day, with a total above each bar and spikes of about 1.2k every Tuesday](./deployment-stats-screenshots/usage-chart-deployments-30-days.png)

![Deployments per month over 12 months: one bar per month, with the current, incomplete month drawn lighter](./deployment-stats-screenshots/usage-chart-deployments-12-months.png)

**Prototype:**

- Last 30 days: the sum of the last 30 daily values.
- Change: compared with the 30 days before ("Down 1% from the previous 30 days"). With less than 60 days of history there's no change shown.
- Chart: 30 daily bars; 12 weekly bars (each the sum of its days); 12 monthly bars (each the sum of its days). Bars are stacked by channel in the Active models view only, because the sample has no downloads per channel.

**Questions:**

- Can we get **daily** deployment counts for at least the last **60 days**, so we can compare 30 days with the previous 30?
- Can we get **weekly** and **monthly** totals directly, or do we sum daily data? Does the Store's "weekly" mean calendar weeks (which day do they start)?
- Is a **year** of history available, for the 12-month view?
- What is the latest complete day (for example, does today's data cover yesterday)? This is the "Data up to" date.

### 3.3 Active models over time: last 30 days, 12 weeks, 12 months

**Shown on:** the "Active models" headline figure (see 3.1), and the Active models view of the bar chart.

![Active models per week over 12 weeks, stacked by channel: 12.4/stable, 2/stable, 1/stable and other channels, about 450 models a week](./deployment-stats-screenshots/usage-chart-active-models-12-weeks.png)

**Prototype:**

- Headline (and sidebar): the average of the last **7** days' daily totals, so it reflects current use. The change ("Down 11% from 30 days ago") compares it with the same 7-day average 30 days earlier.
- The channel bars and the Juju version donut use the last **30** days instead, so their total (451 for Grafana) can differ from the headline (438). The two charts show the same total as each other.
- Chart: 30 daily bars; weekly and monthly bars are the **average** of each period's daily totals, stacked by channel.

**Questions:**

- Is the "installed base by channel" Bowen mentions the same as "models refreshing per channel" in the sample? What counts as an active model, and how is a model counted if it runs the charm in more than one application?
- Is it available **daily** for a year, or only weekly for older data?
- Is there a **7-day or weekly** active models figure we could use for the headline directly, rather than averaging the last 7 daily values ourselves?
- Are weekly figures an average of the days, a snapshot on one day, or unique models over the week? This changes how we label the chart.
- Do the per-channel and per-Juju-version figures add up to the same total for a day, with each model counted once? The channel bars and the donut cover the same 30 days, so they should show the same total. If a model can be counted under more than one channel or version, we need to know.

### 3.4 Active models by channel

**Shown on:** the "Active models by channel" bars.

![Active models by channel: horizontal bars for 12.4/stable (46%), 2/stable (25%), 1/stable (20%), 12.4/candidate (2%), 12.4/edge (1%) and other channels (6%)](./deployment-stats-screenshots/active-models-by-channel.png)

**Prototype:** each channel's average daily active models over the last 30 days, as a share of the total. Top 5 channels plus "Other".

**Questions:**

- Is the per-channel breakdown available for every channel, including branches (`16/edge/riscv`) and channels that are no longer released?
- Does it use full channel names (`14/stable`), or bare risks for the latest track (`stable`)?
- Can it be filtered or grouped by **architecture** or **base**? Not needed now, but useful to know.

### 3.5 Juju versions in use

**Shown on:** the "Juju versions in use" donut, and "Most used on Juju 3.6" in the sidebar (see 3.1).

![Juju versions in use: a donut with 451 active models in the centre, and a legend: Juju 3.6 63%, 4.0 10%, 3.5 8%, 3.4 7%, 3.1 5%, other versions 7%](./deployment-stats-screenshots/juju-versions.png)

**Prototype:** average daily active models per Juju version (major.minor, such as 3.6) over the last 30 days. Top 5 plus "Other". The point of this chart is to show **where users of the charm run it**, not whether a version is supported.

**Questions:**

- **Is there any Juju version data for charms?** Bowen's list doesn't mention it, and the sample doesn't have it. If it doesn't exist, this chart can't ship, and we need to know soon.
- If it exists: at what level (major.minor, or full patch version), and does it count models, controllers or downloads?

### 3.6 Charm cards: all-time deployments and "last updated"

**Shown on:** every charm card on the store, search and other listing pages.

![Three charm cards. Each footer shows the all-time deployments, the default channel and when it was last updated, for example "239.2k", "4/stable" and "8mo ago"](./deployment-stats-screenshots/cards.png)

**Prototype:**

- The deployment total is added to each package in `parse_package_for_card` (`webapp/packages/logic.py`), from the mock.
- The card is a local copy of `CharmCard` from `@canonical/store-components` (`static/js/src/shared/components/CharmCard/CharmCard.tsx`), because the published component doesn't show deployments.
- To make room, "last updated" is shortened ("8mo ago" instead of "8 months ago"; the full wording is in the tooltip and screen reader text). It's hidden when the card footer is narrower than 14rem. It still comes from the default channel's `released-at`, as before.

**Questions:**

- Cards are built from `publisher_gateway.find`, which returns many charms at once. **Can the deployment total come back in the `find` response** (as a field we request), or from a **batch endpoint** for many charms? One extra request per card isn't acceptable for a page of 12 or more cards.
- Can search results be **sorted** by deployments? Not in scope now, but worth knowing.
- What should a card show for a charm with no data? The current rule is: hide the number, never show 0.
- **For the frontend team:** the card change should eventually move into `@canonical/store-components`, so the local copy can be removed. Please note any constraint you find, but you don't need to do this now.

### 3.7 Keeping the data up to date

**Prototype:** everything is fixed to a reference date (`REFERENCE_DATE` in the mock), so the numbers never change.

**Questions:**

- **How often does the Store update the metrics** (daily, at what time UTC)? Is there a lag?
- **Should Charmhub cache it**, and for how long? For example, per charm for a few hours, or until the next daily update. Detail pages and cards could have different needs.
- **Who does the aggregation?** Either the Store returns the figures we show (totals, 30-day sums, 7-day and 30-day averages, shares), or Charmhub fetches daily series and works them out. The prototype does the second in Python (`build_response`), so the frontend only renders.
- **What's the request cost and response time** for a year of daily data across all of a charm's channels? Is that acceptable on every page load, or does it need caching or pre-computing?
- **Rolling windows:** "last 30 days" and "12 weeks" move every day. Does the latest week or month need to be marked as partial (the prototype draws incomplete periods lighter)?

---

## 4. The backend contract the prototype uses

### Endpoint

```text
GET /<charm>/deployments.json
```

- Defined in `webapp/store/views.py`, in `details_deployments_data`. Returns 404 for non-charm packages.
- The frontend calls it once per Description tab load. The sidebar summary and the stats section share the same request.
- `?state=new` or `?state=unavailable` forces a demo state. Remove these when the data is real.

### Response

The shape the frontend uses, defined in `static/js/src/public/details/overview/deployments/types.ts` (`IDeploymentStats`). Shortened here:

```jsonc
{
  "status": "ok",                     // ok | new (under 28 days of history) | no_data
  "as_of": "2026-11-26",              // latest complete day
  "as_of_label": "26 Nov 2026",
  "first_day": "2021-04-01",          // first day with data
  "first_day_label": "1 Apr 2021",
  "summary": {
    "total_deployments": 533757,      // all time
    "deployments_30d": 14004,
    "deployments_30d_change": -0.0098, // vs previous 30 days; null if unknown
    "active_models": 427,             // daily average, last 7 days
    "active_models_change": -0.0093   // vs the same 7 days, 30 days earlier; null if unknown
  },
  "timeline": {                       // null when status is "new"
    "daily":   { "buckets": [...], "deployments": [...], "active_models": [...] },
    "weekly":  { ... },
    "monthly": { ... }
    // buckets: { label, long_label, start, end, partial }
    // deployments: one number per bucket
    // active_models: one series per channel ({ name, values }), smallest grouped as "Other channels"
  },
  "breakdown": [                      // active models by channel, last 30 days
    { "name": "14/stable", "active_models": 190, "share": 0.46 }
  ],
  "juju_versions": {                  // last 30 days; adds up to the same total as breakdown
    "versions": [{ "version": "3.6", "active_models": 221, "share": 0.5351 }],
    "most_used": "3.6",
    "most_used_share": 0.5351
  }
}
```

**Errors:** if the metrics can't be loaded, the endpoint returns `503` with `{"status": "unavailable"}`. The page then says the stats are temporarily unavailable, and the rest of the page keeps working. **No zero or old value is shown.**

The contract can change if the real data needs it. Please flag what doesn't fit.

### What's real and what's mocked

| Part | Code | Status |
|---|---|---|
| The charm and its channels | `details_deployments_data` in `views.py`, using `get_package` | Real (Charmhub) |
| Daily deployments, active models per channel, active models per Juju version | `fetch_metrics` in `deployment_stats_mock.py` | **Mocked.** Made-up numbers, from a hash of the charm name. `postgresql` is shaped like the Google Doc sample. The Juju version numbers are split from each day's channel total, so the two add up the same; whether real data does is D12 |
| All-time deployments (page and cards) | `total_deployments` in `deployment_stats_mock.py`, called from `build_response` and `parse_package_for_card` | **Mocked** |
| Aggregation: sums, averages (`HEADLINE_DAYS` = 7 for the headline, `SHARE_DAYS` = 30 for the channel and Juju version shares), changes, buckets, shares, "Other" grouping | `build_response` and its helpers in `deployment_stats_mock.py` | Real logic, on mock input. Could be kept if Charmhub does the aggregation (3.7) |
| Channel name parsing | `parse_channel` in `deployment_stats_mock.py` | Real logic; move it out of the mock module |
| Card "last updated" | `released-at` of the default channel, in `parse_package_for_card` | Real (Charmhub) |

Tests: `tests/store/test_deployment_stats_mock.py` (Python), and `static/js/src/public/details/overview/deployments/__tests__/` and `static/js/src/shared/components/CharmCard/` (frontend).

### Running it locally

- `dotrun` serves the app on http://127.0.0.1:8045. Try `/grafana-k8s` and `/postgresql` (calibrated to the sample).
- **Optional, for faster loading:** set `FLASK_CHARM_ALLOWLIST_FILE` in `.env.local` to a file of charm names, one per line, so the store only loads those charms (see `webapp/store_api.py`). This is a local demo filter only.

---

## 5. Constraints and risks

| Constraint or risk | Why it matters |
|---|---|
| **Public access.** Publisher metrics endpoints usually need the publisher's credentials (a macaroon). | Charm pages and cards are public, so Charmhub needs a public endpoint or a service credential |
| **Card request volume.** A store page shows 12 or more cards, and search shows more. | The total must come with the list (`find`) or in one batch request |
| **CI and automation inflate downloads** (the Tuesday spikes in the sample). | Users could read downloads as real use. The ticket requires explaining this on the page if it can't be filtered |
| **"Deployments" isn't defined yet.** Downloads and deployments can differ. | Labels, tooltips and the "Learn how we source this data" page depend on it |
| **No Juju version data confirmed.** | The donut chart may have to be dropped |
| **History length and request limits.** | The 12-month view and all-time totals depend on them |
| **Publishers may want to hide their numbers** (an open question in the ticket). | Would need a per-charm setting and an empty state |

---

## 6. Open questions

| # | Question | Who to ask | Why it matters |
|---|---|---|---|
| D1 | Is there a lifetime deployment or download total? | Store (Bowen, Sivaram) | All-time figure and cards |
| D2 | Does "deployments" mean downloads or Bowen's deployment change? What do they each count? | Store | Every deployment number |
| D3 | How much history is kept, and how much can one request cover? | Store | 12-month view, all-time total |
| D4 | Are deployments (downloads) available per channel? | Store | Stacking the Deployments chart by channel |
| D5 | What exactly is an "active model" / "installed base", and how are weekly figures worked out? | Store | Active models figures and chart labels |
| D6 | Is there any Juju version data for charms? | Store | Juju versions donut |
| D7 | Can CI or automated use be filtered out? | Store | Accuracy, and the explanation on the page |
| D8 | How can Charmhub access the data publicly? | Store, Charmhub team | Everything |
| D9 | Can `find` return the deployment total, or is there a batch endpoint? | Store | Cards |
| D10 | How often is the data updated, and with what lag? | Store | "Data up to" date and caching |
| D11 | Should Charmhub or the Store do the aggregation? | Alvaro, Store | Backend design and request cost |
| D12 | Do per-channel and per-Juju-version active models add up to the same daily total, with each model counted once? | Store | The channel bars and the donut show the same total |

Bowen's "we have more data pivots" suggests there may be more than the sample shows. Please ask for the full list.

---

## 7. Expected output

A short write-up (this folder is a good place for it) with:

1. **For each item in section 3:** available (yes, partly or no), the source (endpoint and metric name), granularity (daily or weekly), how much history, how fresh it is, and how Charmhub would access it. Include an example response where possible.
2. **Answers to the open questions** in section 6, or who they're waiting on.
3. **Gaps to raise with the Store team**, so they can be added to SN-6503.
4. **A proposed backend approach:** where the data comes from, who aggregates it, caching, and the request cost for a charm page and a page of cards.
5. **Changes to the contract** in section 4, if the real data doesn't fit it.

### Suggested first steps

1. **Read the sample** in the Google Doc, and Bowen's comment on SN-6503.
2. **Ask Bowen and Sivaram** for the full list of charm metrics, the API (or other access) Charmhub could use, and any documentation. Start with D1, D2, D6 and D8, because they decide whether whole parts of the page can ship.
3. **Get real data for one charm**, such as `postgresql` or `grafana-k8s`, covering at least the last year if possible.
4. **Compare it with the prototype's assumptions** (section 2) and the contract (section 4).
5. **Check the card case** (D9) with the Store team.
6. **Write up the findings** (above), and share them with Miguel before any build work starts.
