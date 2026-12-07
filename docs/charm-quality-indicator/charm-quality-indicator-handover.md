# Handover: Charmhub integration test results (charm quality indicator)

Last updated: 7 December 2026

## About this handover

The prototype shows Solutions QA's integration test results on a charm's **Integrations** tab. It runs on mock data, because Charmhub doesn't have a Test Observer token yet.

**The design isn't final, but it's a good representation of the final product, and the backend principles behind it won't change.** This handover covers:

1. What the prototype shows, and where to find it.
2. The decisions behind it.
3. The contract between the backend and the page, and what to replace in the mock.
4. How each result should be worked out from Test Observer.
5. Known constraints and risks.
6. **An investigation task:** test environments, and how users should filter by them.
7. Open questions, and suggested first steps.

Companion documents, in the same folder:

- [integration-qa-status-decisions.md](./integration-qa-status-decisions.md): every design decision (D1–D12) and open question, in full.
- [how-charmhub-gets-integration-test-results.md](./how-charmhub-gets-integration-test-results.md): written for Shaloo (technical author). Part 2 has the technical details of the Test Observer data.

---

## 1. The prototype

| What | Where |
|---|---|
| Shared prototype (static, sign-in required) | https://bookish-doodle-68w84qm.pages.github.io/grafana-k8s/integrations/ |
| Code | `migueldivo/charmhub.io`, branch `charm-quality-indicator` |
| Page | Grafana's Integrations tab, `/grafana-k8s/integrations` |

### The user's question

> "If I run `juju integrate A B` with these versions, will it work?"

**Charm A** is the charm whose page the user is viewing. **Charm B** is each partner charm listed on its Integrations tab.

### What the page shows

- **Title:** "Integrations for Grafana 12.4/stable 206". It shows charm A's selected channel and revision. Every result on the tab is for that revision, and changes when the user picks another channel.
- **For each partner charm (charm B), one row:**
  - **Charm:** name, publisher, and a platform icon (Kubernetes or machine).
  - **Details:** the charm's summary.
  - **Version:** the version of charm B that the result applies to. This doesn't exist on Charmhub today; it comes from the test results.
  - **Integration test:** a status chip. Hovering or clicking it opens a popover with the details.
- **The "Integration test" column heading** has an (i) icon. It opens a legend of every status, and a link to "Learn how Charmhub gets these results".
- **Search and filter** has an "Integration test result" section. Sections with no matching charms are hidden.

The screenshots below are from the local prototype, on Grafana's default channel (12.4/stable). Results are mock data.

![The Integrations tab: the title with charm A's channel and revision, the search and filter, and the metrics-endpoint section with its Charm, Details, Version and Integration test columns](integration-test-screenshots/overview.png)

*The Integrations tab, with the metrics-endpoint section.*

![The legend popover on the "Integration test" column heading, listing every status with its meaning, and the "Learn how Charmhub gets these results" link](integration-test-screenshots/legend.png)

*The legend, opened from the (i) on the "Integration test" column heading.*

![The search and filter panel, with the "Integration test result" section listing the statuses](integration-test-screenshots/filter-panel.png)

*Search and filter, with the "Integration test result" section.*

### Statuses

The examples are on Grafana's Integrations tab, on its default channel, **12.4/stable**. Each one is a partner charm, listed under its section in the side navigation. These pairings are fixed in the mock for the default channel; other channels show generated results.

| Status | Meaning | Example (section: partner charm) |
|---|---|---|
| **Passed** | `test_deploy` passed for the versions shown | metrics-endpoint: Prometheus |
| **Passed**, with a note | An earlier run passed. A newer run, usually with a newer charm B, didn't pass. The note gives the newer run's result | metrics-endpoint: Grafana Agent |
| **Failed. Awaiting QA review** | `test_deploy` failed and hasn't been triaged | metrics-endpoint: opentelemetry collector k8s |
| **Failed. Known issue** | Triage linked the failure to an issue in a charm | certificates: LEGO |
| **Test interrupted** | The run ended prematurely, or triage found an infrastructure issue | certificates: Vault |
| **Pending** | A run is scheduled | catalogue: Catalogue (no earlier pass); charm-tracing: Tempo Coordinator K8s (after a pass) |
| **In progress** | A run is running | charm-tracing: opentelemetry collector k8s (no earlier pass); profiling-endpoint: Parca (after a pass) |
| **Not tested** | No run, or `test_deploy` was skipped or never reached | metrics-endpoint: opentelemetry collector (no run); certificates: Manual TLS Certificates (skipped) |
| **QA status unavailable** | Charmhub couldn't get the result | grafana-source: loki coordinator k8s; ingress: Traefik Ingress Operator for Kubernetes; logging: Loki |

Every popover's content is in **D12** of the decisions doc.

#### Popover examples

**Passed:** the description says what `test_deploy` checked. The details list both versions, the environment and the date, then the Test Observer link.

![Prometheus row with its Passed popover open, showing the description, Grafana 12.4/stable 206, Prometheus 3.11/stable 309, the environment, the tested date and the Test Observer link](integration-test-screenshots/popover-passed.png)

**Passed, with a note:** an earlier version of charm B passed, and the Version column shows that version. The orange note describes the newer run that didn't pass.

![Grafana Agent row with its Passed popover open, including a note that a newer version (0.40/stable 233) failed and is awaiting QA review](integration-test-screenshots/popover-passed-with-note.png)

**Failed. Known issue:** adds the linked issue from triage. LEGO is a machine charm, so the environment is cross-model.

![LEGO row with its Failed. Known issue popover open, showing the versions, a Kubernetes and OpenStack cross-model environment, the last run date and a linked issue](integration-test-screenshots/popover-known-issue.png)

**Pending:** only the title, description and Test Observer link, because the version to be tested isn't known yet. The description says which version the Version column shows.

![Catalogue row with its Pending popover open, showing only the description and the Test Observer link](integration-test-screenshots/popover-pending.png)

**QA status unavailable:** no chip or popover. The Version column shows charm B's current channel in grey, and the (i) has a tooltip.

![Loki row showing "QA status unavailable" with its tooltip: "The QA test service is currently unavailable. Please try again later."](integration-test-screenshots/unavailable-tooltip.png)

---

## 2. Decisions behind it

These are summaries. The decisions doc has the full reasoning.

| # | Decision | Why it matters for the backend |
|---|---|---|
| D1 | The status is based on the integration test case only (`test_deploy`), not the whole test execution | A run can fail overall while `test_deploy` passed. The backend has to read the test case result, not just the execution status |
| D2 | Wording is scoped to the integration ("Passed", "Failed. …") | None |
| D3 | Design an environment filter now; launch with a default environment (Juju 3/stable, same model) | The backend has to accept an environment. See the investigation task (section 6) |
| D4 | The Version column shows the version of charm B that the result applies to ("latest known working pairing") | The backend has to find the latest **passing** pairing, not just the latest run |
| D5 | Never hide an untested integration | Every partner charm gets a result, even if it's "Not tested" |
| D6 | Status labels and copy | The backend prepares the labels and descriptions, so the page has no logic |
| D7 | Premature endings show as "Test interrupted" | Maps `ENDED_PREMATURELY` |
| D9 | Results are only ever for the selected revision of charm A | Filter by charm A's revision, never fall back to another revision |
| D10 | Finished results show a date; Pending and In progress don't | Dates come from `job_end`, which needs one extra request per execution |
| D11 | Legend, result filter, hidden sections, "Version" heading | Frontend only |
| D12 | What each popover shows, and how the result is decided | The full decision flow. See section 4 |

D8 (an integrate command) is an idea only, and not part of the first release.

### Technical decisions from the original spec

These came from the Charmhub team's spec, and the prototype follows them:

- **Not rendered with the page.** The results aren't needed for SEO, and they take several requests to get. The page loads first, then fetches a JSON endpoint.
- **The backend does all the work.** The JSON is ready to display, so the frontend only renders it.
- **One request per page,** not one per partner charm.
- **Cache with Redis** (`canonicalwebteam.store-api`'s `stores_web_redis`), falling back to in-memory. Cache only final results, never Pending or In progress. The proposed cache time is about 3 hours, the length of a test run.

---

## 3. The backend contract

### Endpoint

```text
GET /<charm>/integrations/tests.json?channel=<channel>
```

- The frontend calls it once per page load, with the channel from the page URL. If there's no channel, it uses the default channel.
- It's defined in `webapp/store/views.py`, in `details_integration_tests_data`.

### Response

This is the shape the frontend already uses. It's defined in `static/js/src/public/details/integrations/types.ts` (`IIntegrationTestsResponse`).

```jsonc
{
  "charm": {                      // charm A's selected version
    "name": "grafana-k8s",
    "display_name": "Grafana",
    "channel": "12.4/stable",
    "revision": 206
  },
  "is_mock": true,                // remove when real
  "results": {
    // Key: "{charm A endpoint}|{interface}|{charm B name}"
    "metrics-endpoint|prometheus_scrape|prometheus-k8s": {
      "status": "tested",         // tested | pending | in_progress | not_tested |
                                  // awaiting_review | test_interrupted |
                                  // known_charm_issue | unavailable
      "lead": null,               // no longer used; always null
      "label": "Passed",          // chip text
      "appearance": "positive",   // chip colour: positive | negative | caution | information | ""
      "description": "Grafana and Prometheus integrated, settled to active/idle, and passed the interface checks.",
      "test_plan": "integration/grafana-k8s:metrics-endpoint/prometheus_scrape/prometheus-k8s:metrics-endpoint",
      "charm_b_version": { "channel": "3.11/stable", "revision": 309, "label": "3.11/stable 309" },
      "versions": [               // popover; empty for Pending and In progress
        { "charm": "Grafana", "version": "12.4/stable 206" },
        { "charm": "Prometheus", "version": "3.11/stable 309" }
      ],
      "environment": "Juju 3/stable · Ubuntu 24.04 · Kubernetes · same model",
      "date": { "label": "Tested", "value": "19 Nov 2026" },
      "newer_run": null,          // { version, label, date, text } when an older pass is shown
      "issue": null,              // { title, url } for "Failed. Known issue"
      "test_observer_url": "https://test-observer.canonical.com/#/charms/…"
    }
  }
}
```

**Errors:**

- If the whole request fails, every row shows "QA status unavailable".
- If one partner's result can't be retrieved, return that row with `"status": "unavailable"`. The other rows still show.

### What's real and what's mocked

| Part | Code | Status |
|---|---|---|
| Charm A's selected revision | `charm_summary` in `views.py` | Real (Charmhub) |
| Partner charms for each endpoint | `get_integration_partners` in `views.py`, using `publisher_gateway.find` by interface | Real (Charmhub) |
| Each partner's name, channel, revision, relations and platforms | `get_integration_partner` in `views.py` | Real (Charmhub) |
| Charm B's endpoint for the integration | `find_partner_endpoint` in `integration_tests_mock.py` | Real logic; move it out of the mock module |
| Test plan name | `test_plan_name` in `integration_tests_mock.py` | Real logic; move it out of the mock module |
| **Each result: status, version, date, environment, note, issue, link** | `build_result` and `build_response` in `integration_tests_mock.py` | **Mocked.** The result for each pairing is made up, from a hash, with fixed examples on the default channel (`SHOWCASE`). This is the part to replace |

Tests are in `tests/store/test_integration_tests_mock.py`, and the frontend tests are under `static/js/src/public/details/integrations/`.

### Running it locally

- `dotrun` serves the app on http://127.0.0.1:8045. The page is `/grafana-k8s/integrations`.
- **Optional, for faster loading:** set `FLASK_CHARM_ALLOWLIST_FILE` in `.env.local` to a file of charm names, one per line. The store then only loads those charms (see `webapp/store_api.py`). This is a local demo filter only, and the file isn't committed.

---

## 4. How each result should be worked out

### Test Observer

- **API:** `https://test-observer-api.canonical.com` ([API docs](https://test-observer-api.canonical.com/docs)).
- **Auth:** a bearer token. Ask Solutions QA (Will). Without one, requests return 403.
- Test Observer tracks **charm revisions**, not channels. If several channels point to the same revision, they share the same results.

### Identifying an integration

Each integration has a test plan, named:

```text
integration/{provider-charm}:{provider-endpoint}/{interface}/{requirer-charm}:{requirer-endpoint}
```

- Charm A isn't always the provider. If charm A's endpoint is under `provides`, charm A is the provider; otherwise charm B is.
- Charm B's endpoint is the one on the opposite side with the same interface.
- `test_plan_name` and `find_partner_endpoint` already do this.

Will's example, for Grafana revision 180 and Prometheus:

```text
https://test-observer-api.canonical.com/v1/test-executions?families=charm&artefacts=grafana-k8s&artefact_versions=180&test_plans=integration%2Fgrafana-k8s%3Ametrics-endpoint%2Fprometheus_scrape%2Fprometheus-k8s%3Ametrics-endpoint&execution_is_latest=true
```

### What Will has confirmed

- **The test case:** `test_deploy` is the one that matters. It checks that both charms relate and settle (`active/idle`), and runs interface-specific validation for almost every interface.
- **Test cases that don't run** after an earlier failure are recorded as `SKIPPED`.
- **Filters:** `/v1/test-executions` can filter by environment, test plan, execution status and artefact revision (charm A's revision).
- **Charm B's revision** is in each execution's **metadata**, and can't be filtered on yet. Filter on it in the backend.
- **When charm B's revision is chosen:** at the start of a run, usually from charm B's default track. It isn't recorded when the execution is scheduled.
- **Timestamps:**
  - `created_at` on the execution is when it was scheduled.
  - `/v1/test-executions/{id}/status_update` returns the events `job_start`, `test_start`, `test_end` and `job_end`. The search endpoint doesn't return them.
- **Special rules:** some charm pairs, such as postgresql-k8s and pgbouncer-k8s, are tested with matching versions. Generally, non-default channels aren't tested against each other.
- **Triage:** whether a failure has been triaged, its classification, and a linked issue are expected to reach Charmhub through the Data Mesh. The timing isn't known.

### The decision flow

Run this for charm A's selected revision, each integration, and the selected environment. It's Diagram B, as in the decisions doc.

1. **Test Observer can't be reached**, or this result can't be retrieved: **QA status unavailable**.
2. **No execution:** **Not tested**. Show charm B's latest version in its default channel, with no date and no link.
3. **The latest execution hasn't finished:**
   - `NOT_STARTED` or `NOT_TESTED`: **Pending**.
   - `IN_PROGRESS`: **In progress**.

   For both, show the last charm B version that passed with this charm A revision, or the latest version if none has. The popover only has the title, description and link.
4. **The latest execution has finished**, so check `test_deploy`:
   - `PASSED`: **Passed**.
   - `SKIPPED` or no result: **Not tested**, with charm B's version and date from that run.
   - `FAILED`, or the execution `ENDED_PREMATURELY`: go to step 5.
5. **Did `test_deploy` pass in an earlier execution with the same charm A revision?**
   - Yes: **Passed**, with charm B's version from that run, and a note about the newer run.
   - No, and it ended prematurely: **Test interrupted**.
   - No, and it failed: use triage. Not triaged gives **Failed. Awaiting QA review**. An issue in a charm gives **Failed. Known issue**, with a linked issue. An infrastructure issue gives **Test interrupted**.

Dates: use `job_end` for every finished result.

```mermaid
flowchart TD
    A["User views charm B on charm A's Integrations tab<br/>Charm A: revision of the selected channel<br/>Environment: Juju 3/stable, same model (default)"] --> U{"Can Charmhub get the result<br/>from Test Observer?"}

    U -- No --> QA["QA status unavailable<br/>Version: charm B's current channel<br/>No popover, tooltip only"]
    U -- Yes --> S{"Latest test execution status<br/>for this charm A revision?<br/><i>From: test execution</i>"}

    S -- "No execution" --> N2["Not tested<br/>Version: latest in charm B's default channel<br/>No date, no Test Observer link"]
    S -- "NOT_STARTED or NOT_TESTED" --> PD["Pending<br/>Version: last charm B version that passed,<br/>or the latest if none has<br/>Popover: title, description and link only"]
    S -- "IN_PROGRESS" --> IP["In progress<br/>Version: same as Pending<br/>Popover: title, description and link only"]
    S -- "PASSED or FAILED" --> TC{"test_deploy result?<br/><i>From: test case</i>"}
    S -- "ENDED_PREMATURELY" --> F

    TC -- "PASSED" --> P["Passed<br/>Version: charm B version that passed<br/>Date: Tested (job_end)"]
    TC -- "SKIPPED or no result" --> N1["Not tested<br/>Version: charm B version from that run<br/>Date: Last run (job_end)<br/>Not decided: if an earlier run passed"]
    TC -- "FAILED" --> F{"Did test_deploy pass in an earlier<br/>execution with this charm A revision?<br/><i>From: earlier executions and test cases</i>"}

    F -- Yes --> L["Passed, with a note<br/>Version: last charm B version that passed<br/>Date: Tested (job_end)<br/>Note: newer version's result and date"]
    F -- No --> E{"Did the run end prematurely?<br/><i>From: test execution</i>"}

    E -- Yes --> TI["Test interrupted<br/>Version: charm B version from that run<br/>Date: Run ended (job_end)"]
    E -- No --> T{"Triage result?<br/><i>From: Solutions QA triage</i>"}

    T -- "Not triaged yet" --> AR["Failed. Awaiting QA review<br/>Version: charm B version from that run<br/>Date: Last run (job_end)"]
    T -- "Issue in a charm" --> KI["Failed. Known issue<br/>Version: charm B version from that run<br/>Date: Last run (job_end)<br/>Linked issue"]
    T -- "Infrastructure issue" --> TI

    classDef charmhub fill:#ede9fe,stroke:#6d28d9,color:#000
    classDef execution fill:#dbeafe,stroke:#1d4ed8,color:#000
    classDef testcase fill:#dcfce7,stroke:#15803d,color:#000
    classDef triage fill:#ffedd5,stroke:#c2410c,color:#000
    classDef outcome fill:#f3f4f6,stroke:#6b7280,color:#000
    class U charmhub
    class S,E execution
    class TC,F testcase
    class T triage
    class QA,N2,PD,IP,P,N1,L,TI,AR,KI outcome
```

### Where each field comes from

| Field | Source |
|---|---|
| `charm` | Charmhub: charm A's selected channel and revision |
| `status`, `label`, `appearance`, `description` | The decision flow above. The labels and copy are in `STATUSES` in `integration_tests_mock.py` and D6 |
| `test_plan` | Built from the naming convention |
| `charm_b_version` | Charm B's revision from the execution metadata. Its channel if recorded (Q13). Charmhub's latest version when there's no run |
| `versions` | Charm A's selected version, plus `charm_b_version` |
| `environment` | The environment of the execution. See section 6 |
| `date` | `job_end` from `status_update` |
| `newer_run` | The latest execution, when an earlier pass is shown |
| `issue` | Triage data, through the Data Mesh |
| `test_observer_url` | Test Observer's page for the execution |

---

## 5. Constraints and risks

- **No token yet.** Will needs to provide one; a way to issue tokens is planned. Store it as a backend secret, never in the frontend.
- **Pagination:** responses are limited to 50 executions, with `count`, `limit` and `offset`. Getting everything may mean one request for the count, then the remaining pages in parallel.
- **Response size:** some responses are around 4 MB. Use `execution_is_latest=true` where it's enough. Finding an earlier passing run needs more than the latest execution, though.
- **Request volume (Q17):** Grafana has about 75 partner charms. For each one, the backend may need:
  - the latest execution
  - an earlier passing execution
  - the `test_deploy` result (if it isn't in the search results, Q16)
  - `status_update` for the date

  That could be several hundred requests on the first page load, before caching. Agree with Will what's acceptable, or whether a bulk endpoint or the Data Mesh is needed.
- **Caching:** cache final results only. Pending and In progress shouldn't be cached, so they update once the run finishes.
- **Data not available yet:**
  - **Triage** (Awaiting QA review versus Known issue, and the linked issue) depends on the Data Mesh. Until then, a failure can only show as "Failed. Awaiting QA review".
  - **Filtering by charm B's revision** has to happen in the backend.

---

## 6. Investigation task: test environments

### Why

Each result only applies to the environment it was tested in. Charms are tested in different numbers of environments, and users need to:

- **see which environment** the results are for, always, somewhere on the page
- **choose another environment**, from the ones Test Observer has results for

### What the environments look like

Will's examples:

**grafana-k8s** (one environment):

```text
amd64 juju:3/stable ubuntu:24.04 kubernetes
```

**prometheus-k8s** (ten environments):

```text
amd64 juju:3/stable ubuntu:26.04 ccr/kubernetes/kubernetes
amd64 juju:3/stable ubuntu:26.04 ccr/kubernetes/openstack
amd64 juju:3/stable ubuntu:26.04 cmr/kubernetes/kubernetes
amd64 juju:3/stable ubuntu:26.04 cmr/kubernetes/openstack
amd64 juju:3/stable ubuntu:26.04 kubernetes
amd64 juju:4/stable ubuntu:26.04 ccr/kubernetes/kubernetes
amd64 juju:4/stable ubuntu:26.04 ccr/kubernetes/openstack
amd64 juju:4/stable ubuntu:26.04 cmr/kubernetes/kubernetes
amd64 juju:4/stable ubuntu:26.04 cmr/kubernetes/openstack
amd64 juju:4/stable ubuntu:26.04 kubernetes
```

The pattern seems to be:

```text
{architecture} juju:{track/risk} ubuntu:{version} {relation}
```

| Relation part | What we think it means | Confirmed? |
|---|---|---|
| `kubernetes` (no prefix) | Both charms in the same model, on that substrate | No |
| `cmr/{substrate}/{substrate}` | Cross-model relation | No |
| `ccr/{substrate}/{substrate}` | **Not known.** Possibly cross-controller relation | No |

### The constraint

Users can only choose from the environments Test Observer provides. Each one is a **full environment**, so users can't build their own combination.

### The problem to solve

A Kubernetes charm's Integrations tab lists both Kubernetes and machine partners. A single full environment usually only fits one kind:

- `kubernetes` (same model) can't apply to a machine partner, because a Kubernetes charm and a machine charm can't share a model.
- `cmr/kubernetes/openstack` presumably only applies to machine partners.

So if a user picks one full environment, some rows will always show "Not tested in this environment", even though a matching environment exists for them.

### Questions to answer

**About the environments:**

1. What are all the environment types, and what does each part mean? In particular:
   - What does `ccr` mean?
   - Does `cmr` mean cross-model relation?
   - In `{relation}/{substrate}/{substrate}`, which substrate belongs to which charm? Is it charm A then charm B, provider then requirer, or something else?
   - Is "no prefix" always a same-model relation?
2. Is architecture always `amd64`, or are other architectures tested?
3. Are environments listed per charm revision, per charm, or per integration?
4. Can the API list the environments that have results for a charm revision, or does the backend need to collect them from the executions?
5. How does the API filter by environment: by the full environment string, or by each part?
6. Which environment should be the default? D3 assumes Juju 3/stable, same model, no cross-model relation. Is that right for machine charms, and for partners with only cross-model results?
7. **What does `juju:3/stable` cover?** It looks like the Juju snap channel. If so, a run uses whichever 3.x release that channel pointed to on the day, so a result covers one exact Juju version, not every version in the track. This matters because 3.0 is now very old, and most users are on 3.6 or later. Find out:
   - which exact Juju version (e.g. 3.6.x) each execution used, and whether it's recorded in the execution data
   - whether older versions still in use, such as 3.6 when the track moves to 3.7 or later, are tested at all
   - how Charmhub should word it, e.g. "Juju 3.6" rather than "Juju 3/stable", if the exact version is known

**About how users should filter:**

**Miguel's recommendation is option B.** It needs fewer interactions from the user, and still shows Kubernetes and machine partners on the same page. Confirm it's possible with what the environments mean (questions 1 and 5), or explain why another option is needed.

| Option | How it works | For | Against |
|---|---|---|---|
| **A. Full environment** | The user picks one full environment from Test Observer's list, e.g. "Juju 3/stable · Ubuntu 26.04 · Kubernetes ↔ OpenStack · cross-model" | Matches Test Observer exactly; no interpretation | Rows that don't fit the environment always show "Not tested in this environment" |
| **B. Juju version + relation type** (recommended) | The user picks the Juju version, and same model, `cmr` or `ccr`. Charmhub uses the matching full environment for each partner, e.g. Kubernetes ↔ Kubernetes for Kubernetes partners and Kubernetes ↔ OpenStack for machine partners | Kubernetes and machine partners show together; fewer options | Depends on understanding each part (questions 1 and 5); Ubuntu version may also need choosing |
| **C. Platform** | The user picks the partner platform (Kubernetes or machine), then the Juju version and relation | Matches how users think about their deployment | Hides half the partners at a time; the page already shows the platform per row |

Whichever option is chosen, the popover should still show the exact environment of each result.

### Design requirements

- The selected environment must always be visible on the page. The current idea is a line under the title, next to the selected channel.
- If a charm has only one environment, show it as text, not as a choice.
- Changing the environment reloads every result, like changing the channel. It should probably be in the URL too (`?environment=…`).
- How it's shown is still being designed. A selector in the header is the current idea, not a filter in the search and filter panel.

### Expected output

A short write-up with:

- the list of environment types and what each part means, confirmed with Will
- the answers to questions 2–7
- whether option B works, and what the backend needs for it. If it doesn't, which option to use instead, and why

---

## 7. Open questions

From the decisions doc, plus the environment questions above. The decisions doc has each question's full status and answer.

| # | Question | Owner | Why it matters |
|---|---|---|---|
| Q13 | Is charm B's channel recorded in the execution metadata, or only its revision? | Will | The Version column shows "channel revision" |
| Q15 | Is `job_end` recorded for executions that ended prematurely? | Will | "Test interrupted" shows a date |
| Q16 | Does the search endpoint return each execution's `test_deploy` result? | Will | Request count |
| Q17 | Is the request volume acceptable for Test Observer? | Will, Alvaro | Architecture and caching |
| Q18 | Is charm B always tested from the stable risk of its default track? | Will | Pending copy |
| Q19 | If `test_deploy` was skipped in the latest run but passed in an earlier one, show Not tested or Passed? | Charmhub team | Decision flow, step 4 |
| – | The environment questions in section 6, including what `juju:3/stable` covers (question 7) | Will, Alvaro | Environment filter, and how the Juju version is worded |

Will has been sent Q13 and Q15–Q18. Check with Miguel for any replies.

---

## 8. Suggested first steps

1. **Get a Test Observer token** from Will.
2. **Try one integration end to end:** Grafana and Prometheus, for Grafana's current 12.4/stable revision. Using the API directly, find:
   - the latest execution and its `test_deploy` result
   - charm B's revision (and channel, if recorded) in the metadata
   - the latest passing execution
   - `job_end`
3. **Answer Q13, Q15, Q16 and Q18** from what the API returns, and confirm with Will.
4. **Investigate environments** (section 6), with Will.
5. **Estimate the request count and response time** for a full page, such as Grafana with about 75 partners. Agree the load and caching with Will (Q17).
6. **Propose the backend design:**
   - Replace `build_result` and `build_response` in `integration_tests_mock.py` with the Test Observer logic.
   - Keep the response contract in section 3.
   - Move `test_plan_name` and `find_partner_endpoint` out of the mock module.
   - Add the environment parameter.
   - Add caching.
