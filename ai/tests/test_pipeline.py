import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import run_analysis
from services.industries import GROUPS

class PipelineIntegrationTests(unittest.TestCase):
    payload = {"startupName": "CodePilot", "idea": "An online learning platform for college students to practice coding interviews", "industry": "education", "targetCustomer": "College students", "location": "India", "problem": "Students need practical interview preparation", "solution": "Personalized coding exercises and interview feedback", "businessModel": "Subscription"}
    def test_frontend_aliases_match_knowledge(self):
        for alias, category in [("education", "EdTech"), ("healthcare", "HealthTech"), ("ecommerce", "RetailTech")]:
            with self.subTest(alias=alias):
                ideas = {"education": self.payload["idea"], "healthcare": "A healthcare platform for patients to find clinics and book medical appointments", "ecommerce": "An ecommerce retail marketplace for customers to purchase clothing from local sellers"}
                payload = {**self.payload, "idea": ideas[alias]}
                a = run_analysis({**payload, "industry": alias})
                b = run_analysis({**payload, "industry": category})
                self.assertEqual(a["market_analysis"], b["market_analysis"])
                self.assertEqual(a["competitor_analysis"], b["competitor_analysis"])
                self.assertEqual(a["retrieved_knowledge"], b["retrieved_knowledge"])
                self.assertGreater(len(a["competitor_analysis"]), 0)
                self.assertGreater(len(a["retrieved_knowledge"]), 0)
    def test_all_supported_categories_have_market_and_forecasts(self):
        for industry in GROUPS:
            with self.subTest(industry=industry):
                result = run_analysis({**self.payload, "industry": industry})
                self.assertTrue(result["market_analysis"]["description"])
                self.assertNotIn("No specific market data", result["market_analysis"]["description"])
                self.assertGreater(len(result["competitor_analysis"]), 0)
                self.assertEqual(len(result["financial_forecast"]["scenarios"]), 2)
                self.assertIsNone(result["startup_success_analysis"]["acquisition_probability"])
                self.assertGreater(len(result["recommendations"]), 0)
                json.dumps(result, allow_nan=False)
    def test_invalid_input_rejected(self):
        for value in [None, [], {}, {"idea": "x", "industry": "education"}]:
            with self.subTest(value=value), self.assertRaises(ValueError):
                run_analysis(value)

if __name__ == "__main__":
    unittest.main()
