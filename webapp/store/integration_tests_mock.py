"""
Mock integration QA results for the charm quality indicator prototype.

Stands in for the Test Observer API (owned by Solutions QA) until Charmhub
has an access token. The response shape is the one the frontend will consume
from the real backend: everything is prepared here, so the frontend only
renders it.

Rules follow the "latest known working pairing" flow agreed with Solutions
QA (Option B): results only cover the integration test cases, are always for
the revision of the channel selected for charm A, and show the version of
charm B that the result applies to.
"""

import hashlib
from datetime import date, timedelta

# Fixed so the mock is stable between page loads.
REFERENCE_DATE = date(2026, 11, 27)

TEST_OBSERVER_URL = "https://test-observer.canonical.com"

STATUSES = {
    "tested": {
        "lead": None,
        "label": "Passed",
        "appearance": "positive",
        "description": (
            "{charm_a} and {charm_b} integrated, settled to active/idle, and "
            "passed the interface checks."
        ),
        "date_label": "Tested",
    },
    "pending": {
        "lead": None,
        "label": "Pending",
        "appearance": "information",
        "description": "A test with {charm_b} is scheduled. {version_note}",
        "date_label": None,
    },
    "in_progress": {
        "lead": None,
        "label": "In progress",
        "appearance": "information",
        "description": (
            "{charm_b} is being tested with this version of {charm_a} now. "
            "{version_note}"
        ),
        "date_label": None,
    },
    "not_tested": {
        "lead": None,
        "label": "Not tested",
        "appearance": "",
        "description": "These versions haven't been tested together yet.",
        "date_label": "Last run",
    },
    # Failure labels start with "Failed." so it's clear the integration tests
    # didn't pass, followed by the review status.
    "awaiting_review": {
        "lead": None,
        "label": "Failed. Awaiting QA review",
        "appearance": "negative",
        "description": (
            "The integration tests failed in the latest QA run, and the QA "
            "team hasn't confirmed the cause yet."
        ),
        "date_label": "Last run",
    },
    "test_interrupted": {
        "lead": None,
        "label": "Test interrupted",
        "appearance": "caution",
        "description": (
            "The QA run was interrupted by a test infrastructure issue. This "
            "result doesn't reflect the charms."
        ),
        "date_label": "Run ended",
    },
    "known_charm_issue": {
        "lead": None,
        "label": "Failed. Known issue",
        "appearance": "negative",
        "description": (
            "The integration tests failed in the latest QA run because of an "
            "issue in {issue_charm}. See the linked issue for details."
        ),
        "date_label": "Last run",
    },
}

# Every outcome of the agreed flow. Several end in the same status but show a
# different version of charm B, or a note about a newer run.
SCENARIOS = [
    "passed",
    "passed_with_newer_failure",
    "pending",
    "pending_after_pass",
    "in_progress",
    "in_progress_after_pass",
    "no_execution",
    "skipped",
    "awaiting_review",
    "ended_prematurely",
    "known_charm_issue",
    "unavailable",
]

# A scheduled or running test doesn't say which version of charm B will be
# tested: it's chosen when the run starts. Until then, the Version column shows
# the last version that passed with charm A, or charm B's latest version.
PENDING_SCENARIOS = {
    "pending": ("pending", False),
    "pending_after_pass": ("pending", True),
    "in_progress": ("in_progress", False),
    "in_progress_after_pass": ("in_progress", True),
}

# On the default channel, pin one scenario to a specific partner so every
# state is visible near the top of the grafana-k8s Integrations tab.
# Keyed by (charm A endpoint, charm B name).
SHOWCASE = {
    ("metrics-endpoint", "prometheus-k8s"): "passed",
    ("metrics-endpoint", "grafana-agent-k8s"): "passed_with_newer_failure",
    ("metrics-endpoint", "opentelemetry-collector-k8s"): "awaiting_review",
    ("metrics-endpoint", "opentelemetry-collector"): "no_execution",
    ("profiling-endpoint", "parca-k8s"): "in_progress_after_pass",
    ("catalogue", "catalogue-k8s"): "pending",
    ("charm-tracing", "tempo-coordinator-k8s"): "pending_after_pass",
    ("charm-tracing", "opentelemetry-collector-k8s"): "in_progress",
    ("certificates", "self-signed-certificates"): "passed",
    ("certificates", "lego"): "known_charm_issue",
    ("certificates", "vault-k8s"): "ended_prematurely",
    ("certificates", "manual-tls-certificates"): "skipped",
    # Results that couldn't be retrieved, e.g. Test Observer didn't respond.
    ("logging", "loki-k8s"): "unavailable",
    ("ingress", "traefik-k8s"): "unavailable",
    ("grafana-source", "loki-coordinator-k8s"): "unavailable",
}

# For every other pairing, mostly passes and untested pairings, like the
# real data is expected to look.
WEIGHTED_SCENARIOS = (
    ["passed"] * 6
    + ["no_execution"] * 3
    + [
        "passed_with_newer_failure",
        "pending",
        "in_progress",
        "skipped",
        "awaiting_review",
        "ended_prematurely",
        "known_charm_issue",
    ]
)


def _stable_number(*parts):
    digest = hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()
    return int(digest[:8], 16)


def _days_ago(seed, low, high):
    return REFERENCE_DATE - timedelta(days=low + seed % (high - low + 1))


def _format_date(value):
    return f"{value.day} {value:%b %Y}"


def pick_scenario(endpoint, partner, revision, is_default_channel):
    if is_default_channel and (endpoint, partner) in SHOWCASE:
        return SHOWCASE[(endpoint, partner)]
    seed = _stable_number(endpoint, partner, revision)
    scenario = WEIGHTED_SCENARIOS[seed % len(WEIGHTED_SCENARIOS)]
    # Half of scheduled and running tests follow an earlier pass.
    if scenario in ("pending", "in_progress") and (seed >> 8) % 2:
        scenario += "_after_pass"
    return scenario


def result_key(endpoint, interface, partner):
    """The key the frontend uses to find the result for one partner row."""
    return f"{endpoint}|{interface}|{partner}"


def find_partner_endpoint(partner_relations, direction, interface):
    """
    Find charm B's endpoint for this integration: the one on the opposite
    side to charm A's, using the same interface.
    """
    opposite = "requires" if direction == "provides" else "provides"
    for key, relation in partner_relations.get(opposite, {}).items():
        if relation.get("interface") == interface:
            return key
    return None


def test_plan_name(charm_a, relation, partner, partner_endpoint):
    """
    integration/{provider}:{endpoint}/{interface}/{requirer}:{endpoint}
    Charm A is the provider only when its endpoint is under "provides".
    """
    charm_a_side = f"{charm_a}:{relation['key']}"
    partner_side = f"{partner}:{partner_endpoint or 'unknown'}"
    if relation["type"] == "provides":
        provider, requirer = charm_a_side, partner_side
    else:
        provider, requirer = partner_side, charm_a_side
    return f"integration/{provider}/{relation['interface']}/{requirer}"


def _substrate(platforms):
    is_kubernetes = any(p in ("kubernetes", "k8s") for p in platforms)
    return "Kubernetes" if is_kubernetes else "OpenStack"


def environment_for(charm_a_platforms, partner_platforms=None):
    """
    The default test environment for a pairing: Juju 3, no cross-model
    relation. A Kubernetes charm and a machine charm can't share a model, so
    that pairing is only tested across models.
    """
    charm_a = _substrate(charm_a_platforms)
    partner = _substrate(partner_platforms or charm_a_platforms)
    if charm_a == partner:
        substrate, model = charm_a, "same model"
    else:
        substrate, model = f"{charm_a} and {partner}", "cross-model"
    return {
        "juju": "3/stable",
        "base": "Ubuntu 24.04",
        "substrate": substrate,
        "model": model,
        "label": f"Juju 3/stable · Ubuntu 24.04 · {substrate} · {model}",
    }


def _version(channel, revision):
    return {
        "channel": channel,
        "revision": revision,
        "label": f"{channel} {revision}" if revision else channel,
    }


def _status(status, **format_args):
    details = dict(STATUSES[status])
    details["description"] = details["description"].format(**format_args)
    return {"status": status, **details}


def unavailable_result(test_plan):
    """
    The result couldn't be retrieved, so there's nothing to say about the
    pairing. The frontend shows the partner's current channel and a
    "QA status unavailable" message.
    """
    return {
        "status": "unavailable",
        "lead": None,
        "label": "QA status unavailable",
        "appearance": "",
        "description": "",
        "test_plan": test_plan,
        "charm_b_version": _version(None, None),
        "date": None,
        "newer_run": None,
        "issue": None,
        "test_observer_url": None,
    }


def build_result(charm_a, relation, partner, is_default_channel):
    """
    Build the prepared result for one partner row.

    charm_a: {"name", "display_name", "channel", "revision"}
    relation: one of charm A's endpoints, {"key", "interface", "type"}
    partner: {"name", "display_name", "channel", "revision", "relations"}
    """
    scenario = pick_scenario(
        relation["key"], partner["name"], charm_a["revision"],
        is_default_channel,
    )
    seed = _stable_number(relation["key"], partner["name"], scenario)
    partner_endpoint = find_partner_endpoint(
        partner.get("relations", {}), relation["type"], relation["interface"]
    )
    latest = _version(partner["channel"], partner["revision"])
    # An older revision of charm B, for the last passing run.
    older = _version(
        partner["channel"], max(1, (partner["revision"] or 1) - 1 - seed % 4)
    )
    partner_name = partner["display_name"]
    names = {"charm_a": charm_a["display_name"], "charm_b": partner_name}

    plan = test_plan_name(
        charm_a["name"], relation, partner["name"], partner_endpoint
    )
    if scenario == "unavailable":
        return unavailable_result(plan)

    result = {
        "test_plan": plan,
        "charm_b_version": latest,
        "date": None,
        "newer_run": None,
        "issue": None,
        "test_observer_url": (
            f"{TEST_OBSERVER_URL}/#/charms/{400000 + seed % 99999}"
            f"?testExecutionId={900000 + seed % 99999}"
        ),
    }

    if scenario == "passed":
        result.update(_status("tested", **names))
        tested_on = _days_ago(seed, 1, 12)
    elif scenario == "passed_with_newer_failure":
        result.update(_status("tested", **names))
        result["charm_b_version"] = older
        tested_on = _days_ago(seed, 10, 20)
        newer_on = _days_ago(seed, 1, 6)
        result["newer_run"] = {
            "version": latest,
            "label": STATUSES["awaiting_review"]["label"],
            "date": _format_date(newer_on),
            "text": (
                f"A newer version ({latest['label']}) was tested on "
                f"{_format_date(newer_on)}. It failed and is awaiting QA "
                f"review."
            ),
        }
    elif scenario in PENDING_SCENARIOS:
        status, has_passed = PENDING_SCENARIOS[scenario]
        if has_passed:
            result["charm_b_version"] = older
            version_note = (
                "The version shown is the latest one that passed with this "
                f"version of {names['charm_a']}."
            )
        else:
            version_note = (
                f"No version of {partner_name} has passed with this version "
                f"of {names['charm_a']} yet, so the version shown is the "
                f"latest in {partner_name}'s default channel."
            )
        result.update(_status(status, version_note=version_note, **names))
        tested_on = None
    elif scenario == "no_execution":
        result.update(_status("not_tested"))
        result["test_observer_url"] = None
        tested_on = None
    elif scenario == "skipped":
        result.update(_status("not_tested"))
        tested_on = _days_ago(seed, 1, 8)
    else:
        status = {
            "awaiting_review": "awaiting_review",
            "ended_prematurely": "test_interrupted",
            "known_charm_issue": "known_charm_issue",
        }[scenario]
        result.update(_status(status, issue_charm=partner_name))
        tested_on = _days_ago(seed, 1, 8)
        if scenario == "known_charm_issue":
            result["issue"] = {
                "title": "Relation data not updated after leader change",
                "url": (
                    f"https://github.com/canonical/{partner['name']}-operator"
                    f"/issues/{100 + seed % 400}"
                ),
            }

    if tested_on and result["date_label"]:
        result["date"] = {
            "label": result["date_label"],
            "value": _format_date(tested_on),
        }
    del result["date_label"]
    return result


def build_response(charm_a, charm_a_platforms, rows, is_default_channel):
    """
    rows: (relation, partner) pairs for every charm B listed on the
    Integrations tab of charm A.
    """
    results = {}
    for relation, partner in rows:
        key = result_key(relation["key"], relation["interface"], partner["name"])
        result = build_result(charm_a, relation, partner, is_default_channel)
        if result["status"] == "unavailable":
            result["versions"] = []
            result["environment"] = None
            results[key] = result
            continue
        result["versions"] = [
            {
                "charm": charm_a["display_name"],
                "version": f"{charm_a['channel']} {charm_a['revision']}",
            },
            {
                "charm": partner["display_name"],
                "version": result["charm_b_version"]["label"],
            },
        ]
        # A scheduled or running test only shows its title, description and
        # link: the versions it will test aren't known yet.
        if result["status"] in ("pending", "in_progress"):
            result["versions"] = []
            result["environment"] = None
            results[key] = result
            continue
        # There's no tested environment to describe until the pairing has
        # been tested.
        result["environment"] = (
            None
            if result["status"] == "not_tested"
            else environment_for(
                charm_a_platforms, partner.get("platforms")
            )["label"]
        )
        results[key] = result
    return {
        "charm": charm_a,
        "is_mock": True,
        "results": results,
    }
