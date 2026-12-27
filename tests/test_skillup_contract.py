from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class SkillUpContractTests(unittest.TestCase):
    def test_member_navigation_and_page_are_wired(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        nav = (ROOT / "navigation.js").read_text(encoding="utf-8")
        sw = (ROOT / "sw.js").read_text(encoding="utf-8")
        self.assertIn('data-view="skillup"', html)
        self.assertIn('id="skillupPage"', html)
        self.assertIn('src="./skillup.js"', html)
        self.assertIn("'skillup':'skillupPage'", nav)
        self.assertIn("'./skillup.js'", sw)

    def test_skillup_uses_separate_non_cash_points_and_submission_rpc(self):
        skillup = (ROOT / "skillup.js").read_text(encoding="utf-8")
        migration = (ROOT / "supabase/migrations/20261227074224_taskpula_skillup_foundation.sql").read_text(encoding="utf-8")
        self.assertIn("taskpula_submit_skillup", skillup)
        self.assertIn("taskpula_get_skillup_status", skillup)
        self.assertIn("skillup_points_ledger", migration)
        self.assertIn("revoke all on public.skillup_cycles", migration)
        self.assertNotIn("wallet_transactions", skillup)

    def test_course_seed_matches_first_cycle_mix_and_points(self):
        migration = (ROOT / "supabase/migrations/20261227074224_taskpula_skillup_foundation.sql").read_text(encoding="utf-8")
        self.assertIn("'beginner',10", migration)
        self.assertIn("'intermediate',30", migration)
        self.assertIn("'advanced',50", migration)
        self.assertIn("now()+interval '90 days'", migration)

    def test_admin_has_review_controls_and_csv_reporting(self):
        admin = (ROOT / "admin-extensions.js").read_text(encoding="utf-8")
        self.assertIn("taskpula_review_skillup", admin)
        self.assertIn("Approve & award points", admin)
        self.assertIn("taskpula-skillup-report.csv", admin)
        self.assertIn("createSignedUrl", admin)

if __name__ == "__main__":
    unittest.main()
