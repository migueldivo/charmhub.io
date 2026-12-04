from unittest import TestCase

from webapp.store import integration_tests_mock as mock


CHARM_A = {
    "name": "grafana-k8s",
    "display_name": "Grafana",
    "channel": "12.4/stable",
    "revision": 200,
}

METRICS = {
    "key": "metrics-endpoint",
    "interface": "prometheus_scrape",
    "type": "provides",
}

CERTIFICATES = {
    "key": "certificates",
    "interface": "tls-certificates",
    "type": "requires",
}


def partner(name, display_name, relations, platforms=("kubernetes",)):
    return {
        "name": name,
        "display_name": display_name,
        "channel": "1/stable",
        "revision": 310,
        "relations": relations,
        "platforms": list(platforms),
    }


PROMETHEUS = partner(
    "prometheus-k8s",
    "Prometheus",
    {"requires": {"metrics-endpoint": {"interface": "prometheus_scrape"}}},
)
LEGO = partner(
    "lego",
    "LEGO",
    {"provides": {"certificates": {"interface": "tls-certificates"}}},
    platforms=("vm",),
)


class TestTestPlanName(TestCase):
    def test_charm_a_is_provider_when_it_provides(self):
        self.assertEqual(
            mock.test_plan_name(
                "grafana-k8s", METRICS, "prometheus-k8s", "metrics-endpoint"
            ),
            "integration/grafana-k8s:metrics-endpoint/prometheus_scrape/"
            "prometheus-k8s:metrics-endpoint",
        )

    def test_charm_b_is_provider_when_charm_a_requires(self):
        self.assertEqual(
            mock.test_plan_name("grafana-k8s", CERTIFICATES, "lego", "certificates"),
            "integration/lego:certificates/tls-certificates/"
            "grafana-k8s:certificates",
        )

    def test_partner_endpoint_is_found_on_the_opposite_side(self):
        self.assertEqual(
            mock.find_partner_endpoint(
                LEGO["relations"], "requires", "tls-certificates"
            ),
            "certificates",
        )
        self.assertIsNone(
            mock.find_partner_endpoint(LEGO["relations"], "provides", "tls-certificates")
        )


class TestBuildResult(TestCase):
    def test_showcase_pairings_apply_on_the_default_channel(self):
        result = mock.build_result(CHARM_A, METRICS, PROMETHEUS, True)
        self.assertEqual(result["status"], "tested")
        self.assertEqual(result["label"], "Passed")
        self.assertIsNone(result["lead"])
        self.assertEqual(result["charm_b_version"]["label"], "1/stable 310")
        self.assertEqual(result["date"]["label"], "Tested")
        self.assertEqual(
            result["description"],
            "Grafana and Prometheus integrated, settled to active/idle, and "
            "passed the interface checks.",
        )

    def test_known_charm_issue_links_the_issue(self):
        result = mock.build_result(CHARM_A, CERTIFICATES, LEGO, True)
        self.assertEqual(result["status"], "known_charm_issue")
        self.assertIsNone(result["lead"])
        self.assertEqual(result["label"], "Failed. Known issue")
        self.assertEqual(result["appearance"], "negative")
        self.assertIn("LEGO", result["description"])
        self.assertTrue(result["issue"]["url"].startswith("https://"))

    def test_older_passing_pairing_notes_the_newer_run(self):
        grafana_agent = dict(PROMETHEUS, name="grafana-agent-k8s")
        result = mock.build_result(CHARM_A, METRICS, grafana_agent, True)
        self.assertEqual(result["status"], "tested")
        self.assertLess(result["charm_b_version"]["revision"], 310)
        self.assertEqual(result["newer_run"]["version"]["revision"], 310)
        self.assertIn("It failed", result["newer_run"]["text"])
        self.assertEqual(
            result["newer_run"]["label"], "Failed. Awaiting QA review"
        )

    def test_untested_pairing_has_no_date_or_test_observer_link(self):
        otel = dict(PROMETHEUS, name="opentelemetry-collector")
        result = mock.build_result(CHARM_A, METRICS, otel, True)
        self.assertEqual(result["status"], "not_tested")
        self.assertIsNone(result["date"])
        self.assertIsNone(result["test_observer_url"])

    def test_results_are_stable_for_the_same_revision(self):
        first = mock.build_result(CHARM_A, METRICS, PROMETHEUS, False)
        second = mock.build_result(CHARM_A, METRICS, PROMETHEUS, False)
        self.assertEqual(first, second)


class TestBuildResponse(TestCase):
    def test_results_are_keyed_by_endpoint_interface_and_partner(self):
        response = mock.build_response(
            CHARM_A,
            ["kubernetes"],
            [(METRICS, PROMETHEUS), (CERTIFICATES, LEGO)],
            True,
        )
        self.assertEqual(response["charm"], CHARM_A)
        self.assertTrue(response["is_mock"])
        self.assertEqual(
            set(response["results"]),
            {
                "metrics-endpoint|prometheus_scrape|prometheus-k8s",
                "certificates|tls-certificates|lego",
            },
        )

    def test_environment_is_only_shown_for_tested_pairings(self):
        otel = dict(PROMETHEUS, name="opentelemetry-collector")
        response = mock.build_response(
            CHARM_A,
            ["kubernetes"],
            [(METRICS, PROMETHEUS), (METRICS, otel)],
            True,
        )
        results = response["results"]
        self.assertIn(
            "Kubernetes",
            results["metrics-endpoint|prometheus_scrape|prometheus-k8s"][
                "environment"
            ],
        )
        self.assertIsNone(
            results["metrics-endpoint|prometheus_scrape|opentelemetry-collector"][
                "environment"
            ]
        )

    def test_premature_endings_show_as_test_interrupted(self):
        vault = dict(LEGO, name="vault-k8s", display_name="Vault")
        result = mock.build_result(CHARM_A, CERTIFICATES, vault, True)
        self.assertEqual(result["status"], "test_interrupted")
        self.assertEqual(result["label"], "Test interrupted")
        self.assertEqual(result["appearance"], "caution")

    def test_machine_charms_default_to_openstack(self):
        self.assertEqual(mock.environment_for(["vm"])["substrate"], "OpenStack")

    def test_kubernetes_and_machine_partners_are_tested_across_models(self):
        environment = mock.environment_for(["kubernetes"], ["vm"])
        self.assertEqual(environment["substrate"], "Kubernetes and OpenStack")
        self.assertEqual(environment["model"], "cross-model")

    def test_popover_lists_both_versions_and_partner_environment(self):
        response = mock.build_response(
            CHARM_A,
            ["kubernetes"],
            [(METRICS, PROMETHEUS), (CERTIFICATES, LEGO)],
            True,
        )
        prometheus = response["results"][
            "metrics-endpoint|prometheus_scrape|prometheus-k8s"
        ]
        self.assertEqual(
            prometheus["versions"],
            [
                {"charm": "Grafana", "version": "12.4/stable 200"},
                {"charm": "Prometheus", "version": "1/stable 310"},
            ],
        )
        self.assertIn("Kubernetes · same model", prometheus["environment"])
        lego = response["results"]["certificates|tls-certificates|lego"]
        self.assertIn("Kubernetes and OpenStack", lego["environment"])


class TestScheduledAndRunningTests(TestCase):
    CATALOGUE = dict(PROMETHEUS, name="catalogue-k8s", display_name="Catalogue")
    CATALOGUE_RELATION = dict(METRICS, key="catalogue")
    PARCA = dict(PROMETHEUS, name="parca-k8s", display_name="Parca")
    PROFILING = dict(METRICS, key="profiling-endpoint")

    def test_pending_without_a_pass_shows_the_latest_version(self):
        result = mock.build_result(
            CHARM_A, self.CATALOGUE_RELATION, self.CATALOGUE, True
        )
        self.assertEqual(result["status"], "pending")
        self.assertEqual(result["charm_b_version"]["revision"], 310)
        self.assertIn("latest in Catalogue's default channel", result["description"])

    def test_in_progress_after_a_pass_shows_the_last_passing_version(self):
        result = mock.build_result(CHARM_A, self.PROFILING, self.PARCA, True)
        self.assertEqual(result["status"], "in_progress")
        self.assertLess(result["charm_b_version"]["revision"], 310)
        self.assertIn("latest one that passed", result["description"])

    def test_popover_only_has_title_description_and_link(self):
        response = mock.build_response(
            CHARM_A,
            ["kubernetes"],
            [
                (self.CATALOGUE_RELATION, self.CATALOGUE),
                (self.PROFILING, self.PARCA),
            ],
            True,
        )
        for result in response["results"].values():
            self.assertEqual(result["versions"], [])
            self.assertIsNone(result["environment"])
            self.assertIsNone(result["date"])
            self.assertIsNone(result["newer_run"])
            self.assertIsNone(result["issue"])
            self.assertTrue(result["test_observer_url"])


class TestUnavailableResults(TestCase):
    def test_unavailable_results_carry_no_test_details(self):
        loki = partner(
            "loki-k8s",
            "Loki",
            {"provides": {"logging": {"interface": "loki_push_api"}}},
        )
        logging = {
            "key": "logging",
            "interface": "loki_push_api",
            "type": "requires",
        }
        response = mock.build_response(
            CHARM_A, ["kubernetes"], [(logging, loki)], True
        )
        result = response["results"]["logging|loki_push_api|loki-k8s"]
        self.assertEqual(result["status"], "unavailable")
        self.assertIsNone(result["charm_b_version"]["label"])
        self.assertEqual(result["versions"], [])
        self.assertIsNone(result["environment"])
        self.assertIsNone(result["test_observer_url"])
