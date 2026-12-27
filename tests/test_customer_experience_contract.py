from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class CustomerExperienceContractTests(unittest.TestCase):
    def read(self, name):
        return (ROOT / name).read_text(encoding="utf-8")

    def test_initial_home_and_guest_navigation_are_synchronised(self):
        nav = self.read("navigation.js")
        app = self.read("app.js")
        self.assertIn("window.taskPulaNavigate('home')", nav)
        self.assertIn("function syncNavigation()", nav)
        self.assertIn("syncNavigation();menu.hidden=false", nav)
        self.assertIn("data-auth-nav", self.read("index.html"))
        self.assertIn("window.taskPulaHasSession=!!currentUser", app)

    def test_paid_banners_are_targeted_to_individual_pages_or_all(self):
        ads = self.read("ads.js")
        admin = self.read("admin.js")
        migration = "\n".join(p.read_text(encoding="utf-8") for p in (ROOT / "supabase/migrations").glob("*advertisement*placement*.sql"))
        for slot in ["home","circle","tasks","skillup","activity","wallet","profile","research","campaigns","growth","business"]:
            self.assertIn("'" + slot + "'", ads)
            self.assertIn("'" + slot + "'", migration)
        self.assertIn("placement_keys", ads)
        self.assertIn("placement_keys", admin)
        self.assertIn("p.includes('all')?['all']:p", admin)

    def test_policies_and_help_centre_are_present(self):
        legal = self.read("legal.js")
        for key in ["privacy","terms","rewards","withdrawals","help"]:
            self.assertIn(key + ":{title:", legal)
        self.assertIn("data-legal", self.read("index.html"))
        self.assertIn("WhatsApp support", legal)

    def test_watch_earn_is_not_in_active_admin_navigation(self):
        admin = self.read("admin.js")
        self.assertNotIn('data-tab="watchEarn"', admin)
        nav = self.read("navigation.js")
        self.assertNotIn("'watch'", nav)

if __name__ == "__main__":
    unittest.main()
