# Charmhub integration QA status: design decisions

Last updated: 3 December 2026

This document records the design decisions for showing Solutions QA integration test results on a charm's **Integrations** tab. It covers what has been agreed, why, and what is still open.

## The problem

On a charm's Integrations tab, operators want to know:

> "If I run `juju integrate A B` with these versions, will it work?"

The Integrations tab should answer that question, using Solutions QA integration test results. Everything else about a test run, such as scaling and deployment, belongs in Test Observer, with Charmhub linking to it.

## Terms

| Term | Meaning |
|---|---|
| **Charm A** | The charm whose page the user is viewing. |
| **Charm B** | The partner charm listed on charm A's Integrations tab. |
| **Selected version of charm A** | The revision of the channel the user selected in the channel map on charm A's page header. Changing the channel changes the revision, and every result on the tab updates with it. |
| **Test execution** | One run of an integration test plan, for one charm A revision, one charm B revision and one environment. Each execution contains many test results, one per test case. |
| **Integration test case** | The `test_deploy` test case in each execution. It checks that both applications relate and settle (reach active/idle), and runs interface-specific validation for almost every interface. Confirmed by Solutions QA (Q1). |

## Decisions

### D1. Show only the integration test cases on the Integrations tab

- **Decision:** The status on the Integrations tab is based only on the integration test cases, not on the whole test execution. Full results, including scaling and deployment, stay in Test Observer.
- **Future state:** Linking from Charmhub to the full results in Test Observer. Solutions QA said Test Observer needs some planned changes before it's ready for this, so the link isn't part of the first release.
- **Why:** A whole execution fails if any test case fails, and many failures are unrelated to whether two charms integrate. Showing the whole execution would make working integrations look broken.
- **Status:** Agreed. Solutions QA confirmed that `test_deploy` is the test case to use (Q1). Test cases that don't run after an earlier failure are recorded as `SKIPPED`, so they can be told apart from failures.

### D2. Use wording scoped to the integration

- **Decision:** Label results **"Passed"** (green). Label failures in a **red** chip that starts with "Failed.", followed by the review status: **"Failed. Awaiting QA review"** or **"Failed. Known issue"**. "Failed." is part of the label, not a chip key. (A "FAILED:" key was tried and dropped, because chip keys are shown in capitals, which was distracting.) The column heading "Integration test" scopes the label to the integration, so it doesn't need to say "Integration" again. (Updated 27 Nov 2026: "Integration tested", "Awaiting QA review" and "Known charm issue" on their own didn't read clearly as pass or fail.)
- **Why:** The integration test cases can pass while other parts of the suite fail. The wording should only claim what was tested.
- **Status:** Agreed.

### D3. Design the environment filter now; launch with a default environment

- **Decision:** Design the environment filter from the start. When the page loads, the filter is pre-selected to the default environment:
  - **Kubernetes charms:** `juju:3/stable`, Kubernetes, same model (no cross-model relation).
  - **Machine charms:** `juju:3/stable`, OpenStack, same model (no cross-model relation).

  The environment is always shown next to the result, so users know what it applies to.
- **Phases:**
  - **Phase 1:** If the API cannot yet filter by environment, launch with the default environment only. The filter is hidden or disabled, but the layout leaves space for it.
  - **Phase 2:** Enable the filter: Juju version, same model or cross-model, and partner model type (Kubernetes or OpenStack). Options are populated from the environments that have results.
- **Why phased:**
  - The API may not support filtering by environment yet; if not, it depends on the Data Mesh work, which has no timeline.
  - Each environment has its own results, so filtering will more often lead to "Not tested", especially at first.
  - Solutions QA said a detailed, user-selectable view isn't ready yet, and they may prefer to wait until more charms pass before results are this visible.
- **Design implication:** Phase 1 is Phase 2 with the default pre-selected. Design every state with the filter present, and check that each still makes sense when the filter is hidden.
- **Status:** Agreed. The API can filter executions by environment (Q5), so the API doesn't block Phase 2. Whether we launch with Phase 1 or Phase 2 now depends on Solutions QA being ready for results to be this visible.

### D4. The "Version" column shows the tested version of charm B

This value does not exist on Charmhub today; it comes from Solutions QA test results. It is calculated for the **selected version of charm A** and the **selected environment**, so it can differ between channels of charm A and between environments.

| Situation | Version of charm B to show | Status |
|---|---|---|
| The integration test cases passed | The charm B version that passed | **Passed** |
| The latest run failed or ended prematurely, but an earlier run with the same charm A revision passed | The charm B version from the last passing run | **Passed**, with a note about the latest run (see below) |
| A test execution exists but hasn't started | The charm B version from the last passing run with the selected version of charm A, if there is one. Otherwise, the latest version in charm B's default channel | **Pending** |
| A test execution is running | Same as Pending | **In progress** |
| No test execution exists, and the charm B version to be tested is unknown | The latest version of charm B | **Not tested** |
| Tested, but the integration test cases were skipped or never reached | The charm B version from the latest run, because that pairing will be retested | **Not tested** |
| The run ended prematurely, and the integration test cases have never passed in an earlier run | The charm B version from that run | **Test interrupted** |
| Tested, but the integration test cases failed and have never passed | The most recently tested charm B version | **Failed. Awaiting QA review**, **Failed. Known issue**, or **Test interrupted** if the run ended prematurely |

**Pending and In progress (updated 3 Dec 2026):**

- Charm B's revision is only chosen when a run starts (Q11), so the version that will be tested can't be shown. The Version column shows the last version known to work instead, or the latest version if none has passed.
- Their popovers show only the **title, description and Test Observer link**: no versions, environment or date. The description says which version the Version column shows, for example:
  - "A test with Catalogue is scheduled. No version of Catalogue has passed with this version of Grafana yet, so the version shown is the latest in Catalogue's default channel."
  - "Parca is being tested with this version of Grafana now. The version shown is the latest one that passed with this version of Grafana."

**Where each result comes from:**

- **Test execution status** (`NOT_STARTED`, `NOT_TESTED`, `IN_PROGRESS`, `PASSED`, `FAILED`, `ENDED_PREMATURELY`) is checked first. It says whether the run has finished.
- **Integration test case results** (`PASSED`, `FAILED`, `SKIPPED`, or no result if never reached) are only checked once the run has finished with `PASSED` or `FAILED`. A `NOT_STARTED` execution has no test case results. An `IN_PROGRESS` execution may have some, but they aren't final, so Charmhub ignores them until the run finishes. An `ENDED_PREMATURELY` execution has no test case results, so Charmhub goes straight to checking for an earlier passing run. (Solutions QA originally said premature endings "could go either way". Worth confirming this with them.)

**How Charmhub gets this:** documented for the technical author (Shaloo) in [how-charmhub-gets-integration-test-results.md](./how-charmhub-gets-integration-test-results.md). In short: the API filters by environment, integration, execution status and charm A's revision, but not by charm B's revision, so Charmhub's backend filters on that itself. It also has to check `test_deploy` in failed executions, because a run can fail overall while `test_deploy` passed.

**The note about the latest run:** When Charmhub shows an earlier passing pairing, a newer run with the same charm A revision didn't pass. That run is usually with a newer version of charm B. The note tells the user that the newer pairing exists and gives its status, without replacing the passing result. For example:

> **Prometheus rev 300** · Passed · 10 Nov 2026
> A newer version (rev 310) was tested on 20 Nov 2026 and is awaiting QA review.

- **Why:** The aim is to show the latest version of charm B known to work with the selected version of charm A. Where nothing has passed, show the most accurate state: either the integration hasn't really been tested, or it has been tested and is under review.
- **Confirmed:** Integration test cases that weren't run are recorded as `SKIPPED`, so they can be told apart from failed ones.
- **Status:** Agreed.

### D5. Never hide an untested integration

- **Decision:** Partner charms that haven't been tested stay in the list, with the status **"Not tested"**.
- **Why:** The list of integrations comes from shared interfaces. A missing test result doesn't mean the integration doesn't work.
- **Status:** Agreed.

### D6. Status labels and copy

| Status | When | Supporting copy |
|---|---|---|
| **Passed** (green) | `test_deploy` passed for the versions shown | [Charm A] and [charm B] integrated, settled to active/idle, and passed the interface checks. |
| **Pending** | A test execution exists but hasn't started (`NOT_STARTED`, or `NOT_TESTED`, which Solutions QA says isn't currently used) | A test with [charm B] is scheduled. [Which version is shown, see D4.] |
| **In progress** | A test execution is running (`IN_PROGRESS`) | [Charm B] is being tested with this version of [charm A] now. [Which version is shown, see D4.] |
| **Not tested** | No test execution exists, or the integration test cases were skipped or never reached | These versions haven't been tested together yet. |
| **Failed. Awaiting QA review** (red) | The integration test cases failed, and the failure hasn't been triaged | The integration tests failed in the latest QA run, and the QA team hasn't confirmed the cause yet. |
| **Test interrupted** (amber) | The execution ended prematurely, or triage found a test infrastructure issue | The QA run was interrupted by a test infrastructure issue. This result doesn't reflect the charms. |
| **Failed. Known issue** (red) | Triage linked the failure to an issue in a charm | The integration tests failed in the latest QA run because of an issue in [charm]. See the linked issue for details. |

The popover lists **charm A's selected version and charm B's version** for every status except Pending and In progress, which only show a title, description and link (D4). It shows the **environment** only for pairings that have been tested; it's left out for **Not tested**, because there's no tested environment to describe. When one charm is a Kubernetes charm and the other a machine charm, the environment is "Kubernetes and OpenStack · cross-model", because they can't share a model.

Where a last known working pairing exists, Charmhub leads with it, and the other statuses only describe the latest run.

- **Status:** Agreed, except:
  - The copy for "Test interrupted" and "Failed. Known issue" still needs review.
- **Copy changes (3 Dec 2026), after Solutions QA confirmed what `test_deploy` checks:**
  - "Passed" now says what was checked: integrating, settling to active/idle, and the interface checks.
  - "Pending" and "In progress" now say which version the Version column shows.
  - The legend's intro now says the tests check that the two charms integrate, settle to active/idle, and pass interface-specific checks.
  - "Failed. Known issue" depends on Solutions QA's triage data reaching Charmhub, likely through the Data Mesh.

### D10. Show a date with every finished status

- **Decision:** Every finished status shows a date, so users know how current it is. Pending and In progress don't show a date (updated 3 Dec 2026, see D4).

| Status | Date to show |
|---|---|
| **Passed** | When the passing run finished |
| **Passed**, with a note | When the passing run finished; the note shows when the latest run finished |
| **Failed. Awaiting QA review**, **Failed. Known issue** | When the failed run finished |
| **Test interrupted** | When the run ended |
| **Not tested** (skipped or never reached) | When that run finished |
| **In progress** | None |
| **Pending** | None |
| **Not tested** (no execution) | No test date exists. Show nothing, or when Charmhub last checked for results |

**Where the dates come from (Q12):**

- `job_end`, from `/v1/test-executions/{id}/status_update`, is when the run finished. Use it for every finished status.
- `created_at` (scheduled) and `job_start` (started) also exist, but aren't used now that Pending and In progress don't show a date.
- There are also `test_start` and `test_end` events, but they are usually only seconds to minutes from the `job_*` events.
- The search endpoint doesn't return these events, so each date needs one extra request per execution.

- **Status:** Agreed. Still to confirm whether `job_end` is recorded for executions that ended prematurely (Q15). The date for "Not tested" with no execution is still to be decided.

### D11. Explain the statuses in the column heading, and let users filter by them

- **Decision:**
  - The "Integration test" column heading has a grey (i) icon. Hovering or clicking it opens a popover that explains the column and lists every status with its meaning, as in D6.
  - The search and filter panel has an **"Integration test result"** section, after "Integration". It always lists every status, in the same order as the legend, including "QA status unavailable". Selecting several statuses shows charms with **any** of them; other filter sections still narrow the results as before.
  - When a filter leaves a section with no charms, the section is hidden, along with its link in the side navigation, and the integration count updates. Clearing the filter brings it back.
  - The side navigation highlights the section the user has scrolled to.
  - The legend popover ends with a link, **"Learn how Charmhub gets these results"**, to a documentation page explaining where the results come from. The page is to be written by Shaloo, from [how-charmhub-gets-integration-test-results.md](./how-charmhub-gets-integration-test-results.md). The link is a placeholder until it's published.
  - The version column heading is **"Version"**. ("Compatible version" was dropped on 30 Nov 2026, because it suggested a guarantee of compatibility.)
- **Why:** The statuses are new to users and need explaining in place. Filtering lets users find the failures, or the integrations that passed, quickly.
- **Status:** Prototyped (27 Nov 2026). Legend copy still needs review.

### D12. What each result's popover shows

Each partner charm's result opens a popover on hover or click. What it shows depends on the result. This table reflects the prototype as of 3 December 2026.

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

**Where to see each one in the prototype:** open the Grafana Integrations tab ([shared prototype](https://bookish-doodle-68w84qm.pages.github.io/grafana-k8s/integrations/), or `http://127.0.0.1:8045/grafana-k8s/integrations` locally) on its default channel, **12.4/stable**. These examples are fixed in the mock for the default channel, so they don't change between page loads. Other channels show different, generated results.

| Result | Section (side navigation) | Partner charm | Version column |
|---|---|---|---|
| **Passed** | metrics-endpoint | Prometheus | 3.11/stable 309 |
| **Passed**, after a newer run didn't pass | metrics-endpoint | Grafana Agent | 0.40/stable 229 |
| **Failed. Awaiting QA review** | metrics-endpoint | opentelemetry collector k8s | 0.130/stable 272 |
| **Failed. Known issue** | certificates | LEGO | 4/stable 566 |
| **Test interrupted** | certificates | Vault | 2.0/stable 630 |
| **Pending**, no version has passed yet | catalogue | Catalogue | 3.0/stable 148 |
| **Pending**, after a pass | charm-tracing | Tempo Coordinator K8s | 2.10/stable 159 |
| **In progress**, no version has passed yet | charm-tracing | opentelemetry collector k8s | 0.130/stable 272 |
| **In progress**, after a pass | profiling-endpoint | Parca | 0.27/stable 388 |
| **Not tested**, after a run | certificates | Manual TLS Certificates | 1/stable 478 |
| **Not tested**, with no run | metrics-endpoint | opentelemetry collector | 0.130/stable 567 |
| **QA status unavailable** | grafana-source, ingress and logging | loki coordinator k8s, Traefik Ingress Operator for Kubernetes, and Loki | The partner's current channel, in grey |

The version numbers come from Charmhub's live data, so they can change when a partner charm releases a new revision. In the shared prototype, they're fixed at the time it was published.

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

The original Diagram B, sent to Will Taylor on 26 November 2026, is in `will-message/diagram-b.mmd`. This version uses the current status names, `test_deploy`, the triage step, the Pending and In progress version rules, and the QA status unavailable case. Source: `will-message/diagram-b-updated.mmd`, rendered as `will-message/diagram-b-updated.png`.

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

- **Status:** Prototyped. The open case above is question Q19.

### D7. Show premature endings as "Test interrupted"

- **Decision:** Show executions that ended prematurely as **Test interrupted**, with copy explaining it was caused by a test infrastructure issue. (Originally labelled "Infrastructure failure"; renamed 27 Nov 2026 so the label describes what happened to the test, not a failure.)
- **Why:** Solutions QA confirmed that a premature ending generally indicates an infrastructure issue.
- **Status:** Agreed with Solutions QA.

### D8. Consider showing the integrate command (proposed)

- **Proposal:** Show a copyable command for the tested pairing, using the tested version of charm B, not the latest. For example:

  ```text
  juju integrate grafana-k8s:metrics-endpoint prometheus-k8s:metrics-endpoint
  ```

  This could sit alongside a deploy command for the tested version of charm B.
- **Status:** Idea only. Miguel to confirm the correct command with the Juju team. See Q9 and Q10.

### D9. Only show results for the selected version of charm A

- **Decision:** Every result on the Integrations tab is for the revision of the channel the user selected. Charmhub never suggests switching to a different version of charm A, even if an older revision passed.
- **Why:** The channel map already lets the user choose charm A's version, and the rest of the page updates to match. The Integrations tab should show the truth about that version's integrations.
- **Status:** Agreed.

## Open questions

Each question is followed by its status and answer.

### For the Charmhub team

**Q9. Deploy command format:** Should a deploy command pin the tested **revision** of charm B, or its **channel**? A revision is exact, but channels are what most users deploy from.

- **Status:** Open.

**Q19. If `test_deploy` was skipped in the latest run but passed in an earlier one, what should Charmhub show?**

- **Status:** Open.
- **Options:** **Not tested**, the current rule, which describes the latest run. Or **Passed** with a note, like when the latest run failed, which keeps the latest known working pairing.

### For Solutions QA

**Q1. Which test cases check the integration itself, and can we get a result for just those?**

- **Status:** Answered (30 Nov 2026).
- **Answer:** `test_deploy`. It checks that both applications relate and settle (`active/idle`), and runs interface-specific validation for almost every interface.

**Q2. Are integration test cases that don't run after an earlier failure recorded?**

- **Status:** Answered.
- **Answer:** Yes, as `SKIPPED`, so they can be told apart from failures.

**Q3. Can we query the most recent execution where the integration test cases passed, for a given integration and environment, including the revision (and channel, if recorded) of each charm?**

- **Status:** Partly answered (30 Nov 2026).
- **Answer:** Mostly. `/v1/test-executions` filters by environment, test plan, execution status and charm A's revision. Charm B's revision is in the execution metadata and can't be filtered on yet, so Charmhub has to filter it itself. Some of this may need the Data Mesh processing.
- **Still open:** Whether charm B's channel is recorded (Q13), and whether `test_deploy` results come back in the search (Q16).

**Q4. Which version of charm B is it tested with?**

- **Status:** Answered.
- **Answer:** Usually charm B's default channel at the time, but this can differ depending on the charm. Charmhub should take charm B's version from the execution data, not assume the default channel.

**Q5. Can executions be filtered by environment through the API?**

- **Status:** Answered (30 Nov 2026).
- **Answer:** Yes, through `/v1/test-executions`.

**Q6. What does "genuine issues" mean in the draft issue classification?**

- **Status:** Not being asked for now. Option B doesn't depend on it.

**Q11. When an execution hasn't started yet, is charm B's revision already recorded?**

- **Status:** Answered (30 Nov 2026).
- **Answer:** No. It's chosen when the run starts, from charm B's default track. Recording it earlier may come with a future data model upgrade (possibly a v2 API), which is a long-term plan.
- **Design impact:** Pending and In progress show the last passing version, or the latest version, instead (D4).

**Q12. Which timestamps are recorded for an execution?**

- **Status:** Answered (30 Nov 2026).
- **Answer:** `created_at` on the execution (when it was scheduled), and `job_start`, `test_start`, `test_end` and `job_end` events from `/v1/test-executions/{id}/status_update`. The `job_*` and `test_*` events are usually seconds to minutes apart.
- **Design impact:** Finished statuses use `job_end` (D10).

**Q13. Is charm B's channel recorded in the execution metadata, or only its revision?**

- **Status:** Open.
- **Why we're asking:** The Version column shows a channel and revision, e.g. "3.11/stable 309". If only the revision is recorded, it would show "rev 309".

**Q15. For executions that ended prematurely, is `job_end` still recorded?**

- **Status:** Open.
- **Why we're asking:** "Test interrupted" shows the date the run ended.

**Q16. Does the search endpoint return each execution's test case results, or does checking `test_deploy` need a separate request per execution?**

- **Status:** Open.
- **Why we're asking:** It decides how many requests Charmhub needs per partner charm (see Q17).

**Q17. Is the number of requests Charmhub would make an acceptable load for Test Observer?**

- **Status:** Open.
- **Why we're asking:** A page can list around 75 partner charms. For each one, Charmhub may need the latest execution, an earlier passing execution, the `test_deploy` result (Q16) and the date. That could be several hundred requests the first time a page is loaded, before caching (about 3 hours for final results). The technical spec already flags this as a risk.

**Q18. Is charm B always tested from the stable risk of its default track?**

- **Status:** Open.
- **Why we're asking:** The Pending copy says the version shown is "the latest in [charm B]'s default channel".

**Q20. What does `juju:3/stable` in an environment cover?**

- **Status:** Open. Part of Alvaro's environment investigation (see the handover).
- **Why we're asking:** It looks like the Juju snap channel, so a result may cover only the one 3.x release that channel pointed to on the day, not every version in the track. Most users are on Juju 3.6 or later. We need to know which exact version was tested, whether it's recorded, and how to word it on the page (e.g. "Juju 3.6" rather than "Juju 3/stable").

### For the Juju team

**Q10. What is the correct command for deploying and integrating the tested version of charm B?**

- **Status:** Open. Miguel to follow up.
- **Context:** Charmhub now supports releasing a charm revision together with its resource revisions, but Juju hasn't yet implemented its side. Pinning a charm revision may therefore fetch the wrong resources. The Juju team is aware of the issue.

## Sources

- Conversations with Will Taylor (Solutions QA) on Mattermost.
- Meeting with Lukas Serelis, 26 November 2026.
- Will Taylor's answers to Q1, Q3, Q5, Q11 and Q12, 30 November 2026.
