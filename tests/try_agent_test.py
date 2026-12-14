"""Offline regression checks for the restricted Mac demo."""
import copy
import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/try_agent"))
import server
from knowledge import read_file


def session():
    return {
        "sources": [], "turns": [], "suggestions": [], "attempts": 0,
        "bytes": 0, "model_attempts": 0,
    }


class TryAgentTest(unittest.TestCase):
    def test_expiry_only_removes_expired_sessions(self):
        now = time.time()
        with patch.dict(server.SESSIONS, {"old": {"expires": now - 1}, "new": {"expires": now + 60}}, clear=True):
            server.trim(now)
            self.assertEqual(set(server.SESSIONS), {"new"})

    def test_source_failure_and_retries(self):
        preview = session()
        with self.assertRaises(ValueError):
            server.add_source(preview, b"Bad file", "file", "invalid.exe")
        self.assertEqual(preview["sources"], [])
        contents = b"Vela is a product for measuring flow."
        server.add_source(preview, contents, "file", "source.txt")
        after_success = copy.deepcopy(preview)
        server.add_source(preview, contents, "file", "source.txt")
        self.assertEqual(preview, after_success)

    def test_failed_inference_leaves_question_allowance(self):
        preview = session()
        server.add_source(preview, b"Flow rating 18 litres per minute.", "file", "source.txt")
        with patch.object(server, "native", side_effect=ValueError("Unavailable")):
            with self.assertRaises(ValueError):
                server.chat(preview, {"id": "test-turn", "question": "What is the flow?"})
        self.assertEqual(preview["turns"], [])

    def test_unverified_quantity_is_withheld(self):
        preview = session()
        server.add_source(preview, b"Vela flow rating: 18 litres per minute.", "file", "source.txt")
        invalid = {"reply": "The flow is 28 litres per minute.", "evidence": ["18 litres per minute"]}
        question = {"id": "test-turn", "question": "What is the flow?"}
        with patch.object(server, "native", return_value=invalid):
            server.chat(preview, question)
            server.chat(preview, question)
        self.assertEqual(len(preview["turns"]), 1)
        self.assertNotIn("28", preview["turns"][0]["reply"])

    def test_preserves_numeric_table_headers(self):
        result = read_file("spec.csv", b"Model,Flow\nVK40,42 L/min\nVK70,78 L/min")
        self.assertIn("Model: VK40 | Flow: 42 L/min", result["text"])
        self.assertIn("Model: VK70 | Flow: 78 L/min", result["text"])

    def test_webpage_limit_across_sources(self):
        preview = session()
        preview["sources"] = [{"digest": "first", "pages": [{}] * server.MAX_PAGES}]
        with self.assertRaisesRegex(server.Problem, "website pages"):
            server.add_source(preview, b"https://example.com/another", "website", "Website")


if __name__ == "__main__":
    unittest.main()
