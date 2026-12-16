"""Comprehensive backend API, validation, and restart-persistence tests."""

import importlib
import os
import sys
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas import get_today_ist  # noqa: E402


class PatientApiTestCase(unittest.TestCase):
    """Test CRUD, strict validation, search/filter, discharge, and persistence."""

    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "test_patients.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{self.db_path.as_posix()}"
        os.environ["SKIP_INITIAL_SEED"] = "1"

        # Reload database/app modules so each test gets a clean isolated DB engine
        import app.database as db_mod
        import app.models as models_mod
        import app.crud as crud_mod
        import app.routes as routes_mod
        import app.main as main_mod

        importlib.reload(db_mod)
        importlib.reload(models_mod)
        importlib.reload(crud_mod)
        importlib.reload(routes_mod)
        importlib.reload(main_mod)

        self.db_mod = db_mod
        self.main_mod = main_mod
        self.client_ctx = TestClient(main_mod.app)
        self.client = self.client_ctx.__enter__()

    def tearDown(self) -> None:
        self.client_ctx.__exit__(None, None, None)
        self.db_mod.engine.dispose()
        os.environ.pop("DATABASE_URL", None)
        os.environ.pop("SKIP_INITIAL_SEED", None)
        self.temp_dir.cleanup()

    def _valid_payload(self, **overrides) -> dict:
        payload = {
            "name": "Priya Verma",
            "age": 29,
            "gender": "Female",
            "ward": "General Ward",
            "department": "Cardiology",
            "doctor": "Dr. Aarav Sharma",
            "admission_date": get_today_ist().isoformat(),
            "status": "Admitted",
        }
        payload.update(overrides)
        return payload

    def test_health_and_options(self):
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "ok")

        options = self.client.get("/api/options")
        self.assertEqual(options.status_code, 200)
        body = options.json()
        self.assertIn("Male", body["genders"])
        self.assertIn("ICU", body["wards"])
        self.assertIn("Cardiology", body["departments"])
        self.assertIn("Dr. Aarav Sharma", body["doctors"])

    def test_create_and_boundary_values(self):
        # Newborn age=0 and today's IST date must be accepted
        resp = self.client.post(
            "/api/patients",
            json=self._valid_payload(name="  Aarav   Kumar ", age=0),
        )
        self.assertEqual(resp.status_code, 201)
        data = resp.json()
        self.assertEqual(data["name"], "Aarav Kumar")
        self.assertEqual(data["age"], 0)
        self.assertEqual(data["status"], "Admitted")

        # Max age=120 must be accepted
        resp_max = self.client.post(
            "/api/patients",
            json=self._valid_payload(name="Elder Patient", age=120),
        )
        self.assertEqual(resp_max.status_code, 201)
        self.assertEqual(resp_max.json()["age"], 120)

    def test_validation_rejects_invalid_inputs_with_clear_messages(self):
        tomorrow = (get_today_ist() + timedelta(days=1)).isoformat()

        invalid_cases = [
            ({"name": ""}, "name", "required"),
            ({"name": "   "}, "name", "required"),
            ({"name": "John123"}, "name", "letters only"),
            ({"name": "John@Doe"}, "name", "letters only"),
            ({"name": "John-Doe"}, "name", "letters only"),
            ({"age": None}, "age", "required"),
            ({"age": -1}, "age", "between 0 and 120"),
            ({"age": 121}, "age", "between 0 and 120"),
            ({"age": 25.5}, "age", "whole number"),
            ({"age": True}, "age", "whole number"),
            ({"age": "twenty"}, "age", "whole number"),
            ({"gender": "Unknown"}, "gender", "valid list"),
            ({"ward": "Mars Ward"}, "ward", "valid list"),
            ({"department": "Astrology"}, "department", "valid list"),
            ({"doctor": "Dr. Nobody"}, "doctor", "valid list"),
            ({"admission_date": ""}, "admission_date", "required"),
            ({"admission_date": "16-12-2026"}, "admission_date", "YYYY-MM-DD"),
            ({"admission_date": "2026-02-30"}, "admission_date", "calendar date"),
            ({"admission_date": tomorrow}, "admission_date", "future date"),
            ({"status": "Pending"}, "status", "valid list"),
        ]

        for override, field, expected_phrase in invalid_cases:
            with self.subTest(override=override):
                resp = self.client.post("/api/patients", json=self._valid_payload(**override))
                self.assertEqual(resp.status_code, 400)
                body = resp.json()
                self.assertIn(field, body["errors"])
                self.assertIn(expected_phrase.lower(), body["errors"][field].lower())
                self.assertTrue(len(body["detail"]) > 0)

    def test_search_filter_edit_discharge_and_delete(self):
        p1 = self.client.post(
            "/api/patients",
            json=self._valid_payload(
                name="Rohan Gupta",
                ward="ICU",
                department="Cardiology",
                doctor="Dr. Aarav Sharma",
            ),
        ).json()
        p2 = self.client.post(
            "/api/patients",
            json=self._valid_payload(
                name="Ananya Rao",
                ward="Emergency",
                department="Neurology",
                doctor="Dr. Priya Nair",
            ),
        ).json()

        # Search by partial name (case-insensitive)
        res_search = self.client.get("/api/patients", params={"search": "rohan"})
        self.assertEqual(res_search.status_code, 200)
        self.assertEqual([p["id"] for p in res_search.json()["patients"]], [p1["id"]])
        self.assertEqual(res_search.json()["stats"]["total"], 2)
        self.assertEqual(res_search.json()["stats"]["filtered"], 1)

        # Wildcard characters in search must match literally, not return all rows
        res_wildcard = self.client.get("/api/patients", params={"search": "%"})
        self.assertEqual(len(res_wildcard.json()["patients"]), 0)

        # Filter by Ward, Department, Doctor
        res_filtered = self.client.get(
            "/api/patients",
            params={
                "ward": "Emergency",
                "department": "Neurology",
                "doctor": "Dr. Priya Nair",
            },
        )
        self.assertEqual([p["id"] for p in res_filtered.json()["patients"]], [p2["id"]])

        # Edit patient
        res_edit = self.client.put(
            f"/api/patients/{p1['id']}",
            json=self._valid_payload(
                name="Rohan Das",
                age=45,
                ward="General Ward",
                department="Cardiology",
                doctor="Dr. Aarav Sharma",
            ),
        )
        self.assertEqual(res_edit.status_code, 200)
        self.assertEqual(res_edit.json()["name"], "Rohan Das")
        self.assertEqual(res_edit.json()["ward"], "General Ward")

        # Mark patient as Discharged
        res_discharge = self.client.patch(f"/api/patients/{p1['id']}/discharge")
        self.assertEqual(res_discharge.status_code, 200)
        self.assertEqual(res_discharge.json()["status"], "Discharged")

        stats = self.client.get("/api/patients").json()["stats"]
        self.assertEqual(stats["admitted"], 1)
        self.assertEqual(stats["discharged"], 1)

        # Delete patient
        res_delete = self.client.delete(f"/api/patients/{p2['id']}")
        self.assertEqual(res_delete.status_code, 200)
        res_missing = self.client.get(f"/api/patients/{p2['id']}")
        self.assertEqual(res_missing.status_code, 404)

    def test_edit_validation_404_and_malformed_json(self):
        created = self.client.post(
            "/api/patients",
            json=self._valid_payload(name="Kiran Joshi", age=44),
        ).json()

        # Invalid PUT must reject with 400 and leave original record unchanged
        bad_edit = self.client.put(
            f"/api/patients/{created['id']}",
            json=self._valid_payload(name="Kiran 99", age=150),
        )
        self.assertEqual(bad_edit.status_code, 400)
        self.assertIn("name", bad_edit.json()["errors"])
        self.assertIn("age", bad_edit.json()["errors"])

        unchanged = self.client.get(f"/api/patients/{created['id']}").json()
        self.assertEqual(unchanged["name"], "Kiran Joshi")
        self.assertEqual(unchanged["age"], 44)

        # Malformed JSON must return 400 cleanly
        bad_json = self.client.post(
            "/api/patients",
            content="{invalid json",
            headers={"Content-Type": "application/json"},
        )
        self.assertEqual(bad_json.status_code, 400)
        self.assertIn("invalid json", bad_json.json()["detail"].lower())

        # Nonexistent ID returns 404 across endpoints
        self.assertEqual(self.client.get("/api/patients/99999").status_code, 404)
        self.assertEqual(
            self.client.put("/api/patients/99999", json=self._valid_payload()).status_code,
            404,
        )
        self.assertEqual(self.client.patch("/api/patients/99999/discharge").status_code, 404)
        self.assertEqual(self.client.delete("/api/patients/99999").status_code, 404)

    def test_spa_and_docs_routes_when_frontend_built(self):
        docs_resp = self.client.get("/docs")
        self.assertEqual(docs_resp.status_code, 200)
        root_resp = self.client.get("/")
        self.assertEqual(root_resp.status_code, 200)
        self.assertIn("CareWard", root_resp.text)

    def test_persistence_across_server_restart_and_seed_once(self):
        # Enable initial seeding on a fresh DB, then verify deleted rows don't reappear on restart
        self.client_ctx.__exit__(None, None, None)
        self.db_mod.engine.dispose()

        os.environ["SKIP_INITIAL_SEED"] = "0"
        import app.main as main_mod

        importlib.reload(self.db_mod)
        importlib.reload(main_mod)

        with TestClient(main_mod.app) as first_boot:
            seeded = first_boot.get("/api/patients").json()["patients"]
            self.assertGreaterEqual(len(seeded), 6)

            # Create a custom patient and delete all seeded ones
            created = first_boot.post(
                "/api/patients",
                json=self._valid_payload(name="Persistent Patient", age=37),
            ).json()
            for row in seeded:
                first_boot.delete(f"/api/patients/{row['id']}")

        self.db_mod.engine.dispose()

        # Simulated second server boot pointing at the same SQLite database
        importlib.reload(self.db_mod)
        importlib.reload(main_mod)

        with TestClient(main_mod.app) as second_boot:
            after_restart = second_boot.get("/api/patients").json()["patients"]
            self.assertEqual(len(after_restart), 1)
            self.assertEqual(after_restart[0]["id"], created["id"])
            self.assertEqual(after_restart[0]["name"], "Persistent Patient")


if __name__ == "__main__":
    unittest.main(verbosity=2)
