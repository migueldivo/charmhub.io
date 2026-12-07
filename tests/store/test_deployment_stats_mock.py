from datetime import date, timedelta
from unittest import TestCase
from unittest.mock import patch

from webapp.app import app
from webapp.store import deployment_stats_mock as mock


POSTGRESQL_CHANNELS = [
    "14/candidate",
    "14/edge",
    "14/stable",
    "16/edge",
    "16/stable",
    "latest/stable",
]


class TestParseChannel(TestCase):
    def test_channel_without_track_is_on_latest(self):
        self.assertEqual(
            mock.parse_channel("stable"),
            {
                "name": "latest/stable",
                "track": "latest",
                "risk": "stable",
                "branch": None,
            },
        )

    def test_branch(self):
        self.assertEqual(
            mock.parse_channel("16/edge/riscv"),
            {
                "name": "16/edge/riscv",
                "track": "16",
                "risk": "edge",
                "branch": "riscv",
            },
        )


class TestFetchMetrics(TestCase):
    def test_follows_the_snap_metrics_response_shape(self):
        end = mock.AS_OF
        start = end - timedelta(days=2)
        response = mock.fetch_metrics(
            "postgresql",
            POSTGRESQL_CHANNELS,
            [
                {
                    "metric_name": "installed_base_by_channel",
                    "start": start.isoformat(),
                    "end": end.isoformat(),
                }
            ],
        )

        metric = response["metrics"][0]
        self.assertEqual(metric["status"], "OK")
        self.assertEqual(len(metric["buckets"]), 3)
        self.assertEqual(
            [series["name"] for series in metric["series"]],
            sorted(POSTGRESQL_CHANNELS),
        )
        for series in metric["series"]:
            self.assertEqual(len(series["values"]), 3)
            self.assertTrue(series["currently_released"])

    def test_no_data_before_the_charm_was_published(self):
        response = mock.fetch_metrics(
            "postgresql",
            POSTGRESQL_CHANNELS,
            [
                {
                    "metric_name": "daily_downloads",
                    "start": "2020-01-01",
                    "end": "2020-12-31",
                }
            ],
        )

        self.assertEqual(response["metrics"][0]["status"], "NO_DATA")
        self.assertEqual(response["metrics"][0]["buckets"], [])


class TestBuildResponse(TestCase):
    def setUp(self):
        self.response = mock.build_response("postgresql", POSTGRESQL_CHANNELS)

    def test_matches_the_store_sample(self):
        summary = self.response["summary"]
        self.assertEqual(self.response["status"], "ok")
        # The sample had about 350 to 420 active models a day.
        self.assertTrue(350 <= summary["active_models"] <= 500)
        self.assertEqual(
            [channel["name"] for channel in self.response["breakdown"][:3]],
            ["14/stable", "latest/stable", "16/stable"],
        )

    def test_card_and_page_show_the_same_total(self):
        self.assertEqual(
            self.response["summary"]["total_deployments"],
            mock.total_deployments("postgresql"),
        )

    def test_daily_view_covers_the_last_30_days(self):
        daily = self.response["timeline"]["daily"]
        self.assertEqual(len(daily["buckets"]), mock.DAYS_SHOWN)
        self.assertEqual(daily["buckets"][-1]["long_label"], "26 Nov 2026")
        self.assertEqual(
            sum(daily["deployments"]),
            self.response["summary"]["deployments_30d"],
        )

    def test_weekly_deployments_are_summed(self):
        weekly = self.response["timeline"]["weekly"]
        self.assertEqual(len(weekly["buckets"]), mock.WEEKS_SHOWN)
        self.assertEqual(weekly["buckets"][-1]["end"], "2026-11-26")
        last_week = weekly["deployments"][-1]
        daily = mock.fetch_metrics(
            "postgresql",
            POSTGRESQL_CHANNELS,
            [
                {
                    "metric_name": "daily_downloads",
                    "start": "2026-11-20",
                    "end": "2026-11-26",
                }
            ],
        )["metrics"][0]["series"][0]["values"]
        self.assertEqual(last_week, sum(daily))

    def test_active_models_are_averaged_not_summed(self):
        weekly = self.response["timeline"]["weekly"]["active_models"]
        last_week = sum(series["values"][-1] for series in weekly)
        # Summing seven days would give about seven times the daily count.
        self.assertLess(
            abs(last_week - self.response["summary"]["active_models"]), 50
        )

    def test_small_channels_are_grouped_in_the_chart(self):
        channels = self.response["timeline"]["weekly"]["active_models"]
        self.assertEqual(channels[-1]["name"], "Other channels")
        listed = [channel["name"] for channel in self.response["breakdown"]]
        self.assertIn("16/edge", listed)

    def test_shares_are_averaged_over_30_days(self):
        start = mock.AS_OF - timedelta(days=mock.SHARE_DAYS - 1)
        daily = mock.fetch_metrics(
            "postgresql",
            POSTGRESQL_CHANNELS,
            [
                {
                    "metric_name": "installed_base_by_channel",
                    "start": start.isoformat(),
                    "end": mock.AS_OF.isoformat(),
                }
            ],
        )["metrics"][0]["series"]
        stable = next(s for s in daily if s["name"] == "14/stable")
        breakdown = {c["name"]: c for c in self.response["breakdown"]}
        self.assertEqual(mock.SHARE_DAYS, 30)
        self.assertEqual(
            breakdown["14/stable"]["active_models"],
            round(sum(stable["values"]) / mock.SHARE_DAYS),
        )

    def test_active_models_are_a_30_day_average(self):
        channels = mock.fetch_metrics(
            "postgresql",
            POSTGRESQL_CHANNELS,
            [
                {
                    "metric_name": "installed_base_by_channel",
                    "start": (mock.AS_OF - timedelta(days=59)).isoformat(),
                    "end": mock.AS_OF.isoformat(),
                }
            ],
        )["metrics"][0]["series"]
        totals = [sum(day) for day in zip(*(s["values"] for s in channels))]
        summary = self.response["summary"]
        last_30 = round(sum(totals[-30:]) / 30)
        previous_30 = round(sum(totals[:30]) / 30)
        self.assertEqual(summary["active_models"], last_30)
        self.assertEqual(
            summary["active_models_change"],
            round((last_30 - previous_30) / previous_30, 4),
        )

    def test_active_models_totals_match(self):
        """The headline, channel bars and Juju donut show the same total."""
        active_models = self.response["summary"]["active_models"]
        self.assertEqual(
            sum(c["active_models"] for c in self.response["breakdown"]),
            active_models,
        )
        self.assertEqual(
            sum(
                v["active_models"]
                for v in self.response["juju_versions"]["versions"]
            ),
            active_models,
        )

    def test_breakdown_is_by_channel(self):
        breakdown = self.response["breakdown"]
        self.assertEqual(set(breakdown[0]), {"name", "active_models", "share"})
        self.assertEqual(
            [c["active_models"] for c in breakdown],
            sorted((c["active_models"] for c in breakdown), reverse=True),
        )

    def test_current_month_is_partial(self):
        months = self.response["timeline"]["monthly"]["buckets"]
        self.assertEqual(len(months), mock.MONTHS_SHOWN)
        self.assertTrue(months[-1]["partial"])
        self.assertEqual(
            months[-1]["long_label"], "November 2026 (to 26 Nov 2026)"
        )
        self.assertFalse(months[0]["partial"])

    def test_juju_versions(self):
        juju = self.response["juju_versions"]
        self.assertEqual(juju["most_used"], "3.6")
        self.assertAlmostEqual(
            sum(version["share"] for version in juju["versions"]), 1, places=2
        )
        self.assertEqual(
            set(juju["versions"][0]), {"version", "active_models", "share"}
        )

    def test_new_charm_has_no_trends(self):
        response = mock.build_response(
            "postgresql", POSTGRESQL_CHANNELS, state="new"
        )
        self.assertEqual(response["status"], "new")
        self.assertIsNone(response["timeline"])
        self.assertIsNone(response["summary"]["deployments_30d_change"])
        self.assertIsNone(response["summary"]["active_models_change"])
        self.assertEqual(
            response["first_day"],
            (mock.AS_OF - timedelta(days=11)).isoformat(),
        )

    def test_unavailable(self):
        with self.assertRaises(mock.MetricsUnavailable):
            mock.build_response(
                "postgresql", POSTGRESQL_CHANNELS, state="unavailable"
            )

    def test_stable_between_calls(self):
        self.assertEqual(
            self.response,
            mock.build_response("postgresql", POSTGRESQL_CHANNELS),
        )


def package(package_type="charm"):
    return {
        "name": "postgresql",
        "type": package_type,
        "channel-map": [
            {"channel": {"name": name}} for name in POSTGRESQL_CHANNELS
        ],
        "store_front": {"metadata": {}},
    }


class TestDeploymentsEndpoint(TestCase):
    def setUp(self):
        app.testing = True
        self.client = app.test_client()

    @patch("webapp.store.views.get_package")
    def test_returns_the_stats(self, get_package):
        get_package.return_value = package()

        response = self.client.get("/postgresql/deployments.json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "ok")
        self.assertEqual(response.json["juju_versions"]["most_used"], "3.6")

    @patch("webapp.store.views.get_package")
    def test_unavailable(self, get_package):
        get_package.return_value = package()

        response = self.client.get(
            "/postgresql/deployments.json?state=unavailable"
        )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json, {"status": "unavailable"})

    @patch("webapp.store.views.get_package")
    def test_unknown_state_is_ignored(self, get_package):
        get_package.return_value = package()

        response = self.client.get("/postgresql/deployments.json?state=nope")

        self.assertEqual(response.json["status"], "ok")

    @patch("webapp.store.views.get_package")
    def test_bundles_have_no_stats(self, get_package):
        get_package.return_value = package(package_type="bundle")

        response = self.client.get("/postgresql/deployments.json")

        self.assertEqual(response.status_code, 404)


class TestReferenceDate(TestCase):
    def test_as_of_is_the_day_before_the_reference_date(self):
        self.assertEqual(mock.AS_OF, date(2026, 11, 26))
