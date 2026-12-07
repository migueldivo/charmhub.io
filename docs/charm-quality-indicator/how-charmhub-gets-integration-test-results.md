# How Charmhub gets integration test results

Last updated: 3 December 2026

**For:** Shaloo (technical author)
**From:** Miguel Divo (UX), with input from Will Taylor (Solutions QA)

## About this document

The "Integration test" column on a charm's **Integrations** tab will end with a link: **"Learn how Charmhub gets these results"**. This document is the source material for the page that link opens.

- **Part 1** is a draft of the page itself, written for Charmhub users.
- **Part 2** has the technical details behind it, for reference. It isn't meant to be published as is.
- **Part 3** lists what still needs to be confirmed before publishing.

Anything not yet confirmed by Solutions QA is marked **(to confirm)**.

---

## Part 1: Draft page for Charmhub users

### Integration test results

A charm's **Integrations** tab lists the charms it can be integrated with. For each one, the **Integration test** column shows whether the two charms have been tested together, and the result.

The results come from automated tests run by Canonical's Solutions QA team. Charmhub only shows them; it doesn't run the tests.

### What is tested

For each integration, the test:

1. Deploys both charms.
2. Integrates them, using the endpoints and interface shown on the Integrations tab.
3. Checks that both applications settle, reaching `active/idle`.
4. Runs checks for that interface, to confirm the charms exchange the data they should. These checks exist for almost every interface.

The result only covers the integration. It doesn't cover other things, such as scaling or upgrades.

### Which versions are tested

- **The charm you're viewing:** results are for the revision currently published to the channel selected in the channel menu at the top of the page. If you select a different channel, the results update to match.
- **The partner charm:** the version is chosen when the test runs. It's usually the latest revision in the partner charm's default channel, but some charms are tested with specific versions.

The **Version** column shows which version of the partner charm the result applies to:

| Result | Version shown |
|---|---|
| Passed | The version that passed |
| Passed, after a newer version failed | The latest version that passed. A note in the details mentions the newer version and its result |
| Failed, Test interrupted, or Not tested after a test run | The version from the latest test run |
| Pending or In progress | The latest version that passed with the selected version, or, if none has, the latest version in the partner charm's default channel. The version that will be tested isn't known until the test starts |
| Not tested, with no test run | The latest version in the partner charm's default channel |

### Where the tests run

Unless stated otherwise, tests run in this environment:

- Juju 3, stable channel
- Ubuntu 24.04
- Kubernetes for Kubernetes charms, and OpenStack for machine charms
- Both charms in the same model

A Kubernetes charm and a machine charm can't share a model, so they're integrated across models.

A result applies only to the versions and environment that were tested. It isn't a guarantee for other versions or environments.

### What each result means

| Result | Meaning |
|---|---|
| **Passed** | The charms integrated, settled to `active/idle`, and passed the interface checks for the versions shown. |
| **Failed. Awaiting QA review** | The test failed, and the QA team hasn't confirmed the cause yet. |
| **Failed. Known issue** | The test failed because of a known issue in one of the charms. The details link to the issue. |
| **Test interrupted** | A problem with the test infrastructure stopped the test, so the result doesn't reflect the charms. |
| **Pending** | A test is scheduled. |
| **In progress** | A test is running now. |
| **Not tested** | These versions haven't been tested together yet. |
| **QA status unavailable** | Charmhub couldn't get the results. Try again later. |

To see a result's details, hover over or select it. For a finished test, the details include the versions tested, the environment, the date, and a link to the full results in Test Observer, Solutions QA's test results dashboard. For a scheduled or running test, they only explain the result and link to Test Observer, because the versions and date aren't known yet.

### How often results are updated

Solutions QA tests a charm when a new revision is released. Each charm sets its own release schedule. A test run takes about 3 hours.

Charmhub checks for new results regularly. A new result may take up to a few hours to appear **(to confirm: refresh interval)**.

---

## Part 2: Technical details (for reference)

### Source

- Results come from the **Test Observer** API, owned by Solutions QA: `https://test-observer-api.canonical.com` ([API docs](https://test-observer-api.canonical.com/docs)).
- Test Observer tracks **charm revisions**, not channels. If several channels point to the same revision, they share the same results.
- Charmhub's backend gets the results and prepares them. The page only displays them.

### Identifying an integration

Each integration has its own test plan, named after the charms, endpoints and interface:

```text
integration/{provider-charm}:{provider-endpoint}/{interface}/{requirer-charm}:{requirer-endpoint}
```

For example, Grafana's `metrics-endpoint` integration with Prometheus:

```text
integration/grafana-k8s:metrics-endpoint/prometheus_scrape/prometheus-k8s:metrics-endpoint
```

The charm being viewed isn't always the provider. The roles depend on the integration.

### What decides the result

- **The test case:** `test_deploy`, in each test execution. It checks that both charms relate and settle (`active/idle`), and runs interface-specific validation.
- **Two levels of status:**
  - The **test execution** status says whether the run has finished: `NOT_STARTED`, `NOT_TESTED` (not currently used), `IN_PROGRESS`, `PASSED`, `FAILED` or `ENDED_PREMATURELY`. It covers the whole suite, not just the integration.
  - The **`test_deploy` result** says whether the integration worked: `PASSED`, `FAILED` or `SKIPPED`. It's only used once the run has finished.
- **An execution can fail overall while `test_deploy` passed.** Charmhub shows the `test_deploy` result, not the execution's overall status.
- **Test cases that don't run** after an earlier failure are recorded as `SKIPPED`. Charmhub shows these as **Not tested**.
- **Premature endings** (`ENDED_PREMATURELY`) generally mean a test infrastructure issue. Charmhub shows them as **Test interrupted**.
- **Triage:** Solutions QA reviews failures and classifies them. "Failed. Awaiting QA review" means not yet triaged. "Failed. Known issue" means triage linked it to an issue in a charm. This data is expected to reach Charmhub through the Data Mesh.

### What the details popover shows for each result

| Result | Version column | Description (example for Grafana and Prometheus) | Note | Versions | Environment | Date | Linked issue | Test Observer link |
|---|---|---|---|---|---|---|---|---|
| **Passed** | The charm B version that passed | "Grafana and Prometheus integrated, settled to active/idle, and passed the interface checks." | No | Yes | Yes | "Tested": when the passing run finished | No | Yes |
| **Passed**, after a newer run didn't pass | The last charm B version that passed | Same as Passed | Yes, e.g. "A newer version (1/stable 310) was tested on 25 Nov 2026. It failed and is awaiting QA review." | Yes | Yes | "Tested": when the passing run finished. The note has the newer run's date | No | Yes |
| **Failed. Awaiting QA review** | The charm B version from the latest run | "The integration tests failed in the latest QA run, and the QA team hasn't confirmed the cause yet." | No | Yes | Yes | "Last run": when it finished | No | Yes |
| **Failed. Known issue** | The charm B version from the latest run | "The integration tests failed in the latest QA run because of an issue in Prometheus. See the linked issue for details." | No | Yes | Yes | "Last run": when it finished | Yes | Yes |
| **Test interrupted** | The charm B version from the latest run | "The QA run was interrupted by a test infrastructure issue. This result doesn't reflect the charms." | No | Yes | Yes | "Run ended": when it ended | No | Yes |
| **Pending** | The last charm B version that passed, or the latest in charm B's default channel if none has | "A test with Prometheus is scheduled." followed by which version is shown (see below) | No | No | No | No | No | Yes |
| **In progress** | Same as Pending | "Prometheus is being tested with this version of Grafana now." followed by which version is shown | No | No | No | No | No | Yes |
| **Not tested**, after a run where `test_deploy` didn't run | The charm B version from that run | "These versions haven't been tested together yet." | No | Yes | No | "Last run": when it finished | No | Yes |
| **Not tested**, with no run | The latest version in charm B's default channel | Same as above | No | Yes | No | No | No | No |
| **QA status unavailable** | Charm B's current channel, in grey, with no revision | No popover. A grey (i) icon has a tooltip: "The QA test service is currently unavailable. Please try again later." | – | – | – | – | – | – |

**Which version the Pending and In progress description mentions:**

- If a version of charm B has passed with the selected version of charm A: "The version shown is the latest one that passed with this version of Grafana."
- If not: "No version of Prometheus has passed with this version of Grafana yet, so the version shown is the latest in Prometheus's default channel."

**Parts of a popover, in order:**

1. **Title:** the result, the same as the chip.
2. **Description:** what the result means for these two charms.
3. **Note:** only when an earlier passing pairing is shown, describing the newer run.
4. **Details:**
   - **Versions:** the selected version of charm A, then the version of charm B.
   - **Environment**, e.g. "Juju 3/stable · Ubuntu 24.04 · Kubernetes · same model". A Kubernetes charm and a machine charm show "Kubernetes and OpenStack · cross-model".
   - **Date.**
   - **Linked issue.**
5. **Link:** "View results in Test Observer".

**How the result is decided**, checked in this order for the selected revision of charm A, each integration and the default environment:

1. **Test Observer can't be reached**, or the result can't be retrieved: **QA status unavailable**.
2. **No test execution:** **Not tested**, with no run.
3. **The latest execution hasn't finished:**
   - `NOT_STARTED` or `NOT_TESTED`: **Pending**.
   - `IN_PROGRESS`: **In progress**.
4. **The latest execution has finished**, so check its `test_deploy` result:
   - `PASSED`: **Passed**.
   - `SKIPPED` or no result: **Not tested**, after a run.
   - `FAILED`, or the execution `ENDED_PREMATURELY`: go to step 5.
5. **Did `test_deploy` pass in an earlier execution with the same charm A revision?**
   - Yes: **Passed**, after a newer run didn't pass. The note gives the newer run's version, result and date.
   - No, and the execution `ENDED_PREMATURELY`: **Test interrupted**.
   - No, and it failed: use Solutions QA's triage.
     - Not triaged yet: **Failed. Awaiting QA review**.
     - Linked to an issue in a charm: **Failed. Known issue**.
     - A test infrastructure issue: **Test interrupted**.

**Not decided yet:**

- If `test_deploy` was skipped in the latest run but passed in an earlier one, should the result be **Not tested**, as above, or **Passed**, with a note like the failed case?

**Diagram B: how the result is decided** (updated 4 December 2026)

The same steps as a flowchart.

Key:

- **Purple:** Charmhub's request to Test Observer.
- **Blue:** test execution status.
- **Green:** the `test_deploy` test case result.
- **Orange:** Solutions QA's triage.
- **Grey boxes:** the result shown, with its Version column and date.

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

### Finding the latest passing pairing

- `/v1/test-executions` can filter by:
  - environment
  - test plan (the integration)
  - test execution status
  - artefact revision (the revision of the charm being viewed)
- It **can't filter by the partner charm's revision**. That's in each execution's metadata, so Charmhub's backend filters on it after fetching the results.
- Filtering by execution status `PASSED` isn't enough, because an execution can be `FAILED` while `test_deploy` passed. The backend also has to check `test_deploy` in failed executions.
- `execution_is_latest=true` returns only the latest execution. That's enough to know the latest result, but not to find an earlier passing one.
- Some of this filtering may move to Data Mesh processing later.

### Partner charm version

- The partner charm's revision is chosen when the run starts, usually from its default track. It isn't recorded when the execution is scheduled, so a **Pending** test can't show which version will be tested. Recording it earlier may come with a future data model upgrade (possibly a v2 API).
- Some pairs of charms have special rules, for example versions that are expected to be tested together.

### Dates

- `created_at` on an execution is when it was scheduled. It says nothing about when the run will happen.
- `/v1/test-executions/{id}/status_update` returns timestamped events, in this order:
  1. `job_start`
  2. setup happens
  3. `test_start`
  4. the test suite runs
  5. `test_end`
  6. teardown and cleanup happen
  7. `job_end`

  The `job_*` and `test_*` events are usually only seconds to minutes apart.
- Charmhub shows the date from `job_end` for finished results. Pending and In progress results don't show a date.
- The search endpoint doesn't return these events, so each date needs one extra request per execution.

### Environments

- Executions can be filtered by environment through `/v1/test-executions`.
- At launch, Charmhub shows the default environment only: Juju 3/stable, without cross-model relations. An environment filter on the Integrations tab is planned for later.

### Access, load and caching

- The API uses bearer authentication. Solutions QA provides the token.
- A charm can have many partner charms; Grafana has about 75. Each partner may need several requests: the latest execution, an earlier passing one, and the dates.
- Results are cached. Temporary states (Pending, In progress) aren't cached, so the final result appears as soon as it's available. The proposed cache time for final results is about 3 hours, the length of a test run **(to confirm)**.

---

## Part 3: To confirm before publishing

| # | Question | Owner |
|---|---|---|
| 1 | Is the partner charm's channel recorded in the execution metadata, or only its revision? (Affects how the Version column reads.) | Solutions QA |
| 2 | Is `job_end` recorded for executions that ended prematurely? (Affects the date for Test interrupted.) | Solutions QA |
| 3 | Does the search endpoint return each execution's `test_deploy` result, or is a separate request needed? | Solutions QA |
| 4 | Is the request load acceptable for Test Observer, and what cache time should Charmhub use? | Solutions QA, Charmhub backend |
| 5 | Is the partner charm always tested from the stable risk of its default track? | Solutions QA |
| 6 | The URL of the published page, for the link in the Integrations tab. | Shaloo |
| 7 | If `test_deploy` was skipped in the latest run but passed in an earlier one, should the result be Not tested or Passed? | Charmhub team |
