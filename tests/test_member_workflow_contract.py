from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class MemberWorkflowContractTests(unittest.TestCase):
    def test_purchase_feed_hides_expired_offers_and_explains_empty_state(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("ends_at.gt.", app)
        self.assertIn("No purchase rewards are live right now.", app)

    def test_failed_proof_insert_cleans_up_uploaded_evidence(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("let uploaded = false;", app)
        self.assertIn("storage.from(EVIDENCE_BUCKET).remove([path])", app)
        self.assertIn("reward remains pending until verification", app)

    def test_deferred_watch_rewards_are_not_in_phase_one_runtime(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        nav = (ROOT / "navigation.js").read_text(encoding="utf-8")
        sw = (ROOT / "sw.js").read_text(encoding="utf-8")
        self.assertNotIn('src="./watch.js"', html)
        self.assertNotIn("'watchPage'", nav)
        self.assertNotIn("'./watch.js'", sw)

    def test_sponsor_campaign_card_opens_the_selected_task(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        modules = (ROOT / "modules.js").read_text(encoding="utf-8")
        self.assertIn("window.taskPulaOpenTask = openTask;", app)
        self.assertIn("window.taskPulaOpenTask?.(b.dataset.openTask)", modules)

if __name__ == "__main__":
    unittest.main()
