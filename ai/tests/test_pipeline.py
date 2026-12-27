import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import run_analysis
from services.industries import GROUPS

class PipelineIntegrationTests(unittest.TestCase):
    payload = {'startupName': 'CodePilot', 'idea': 'An online learning platform for college students to practice coding interviews', 'industry': 'education', 'targetCustomer': 'College students', 'location': 'India', 'problem': 'Students need practical interview preparation', 'solution': 'Personalized coding exercises and interview feedback', 'businessModel': 'Subscription'}

    def test_frontend_aliases_produce_identical_reports(self):
        for alias, category in [('education', 'EdTech'), ('healthcare', 'HealthTech'), ('ecommerce', 'RetailTech')]:
            with self.subTest(alias=alias):
                a = run_analysis({**self.payload, 'industry': alias})
                b = run_analysis({**self.payload, 'industry': category})
                self.assertEqual(a, b)

    def test_categories_do_not_fill_missing_data_with_synthetic_records(self):
        for industry in GROUPS:
            with self.subTest(industry=industry):
                result = run_analysis({**self.payload, 'industry': industry})
                self.assertEqual(result['report_version'], 2)
                self.assertLessEqual(len(result['retrieved_knowledge']), 4)
                self.assertEqual(len(result['recommendations']), 4)
                self.assertEqual(len(result['validation_gaps']), 3)
                self.assertEqual(result['financial_forecast']['scenarios'], [])
                self.assertIsNone(result['startup_success_analysis']['acquisition_probability'])
                self.assertIsNone(result['classification_confidence'])
                self.assertEqual(result['planning_insights']['customer_personas'], [])
                json.dumps(result, allow_nan=False)

    def test_invalid_input_rejected(self):
        for value in [None, [], {}, {'idea': 'x', 'industry': 'education'}]:
            with self.subTest(value=value), self.assertRaises(ValueError):
                run_analysis(value)

if __name__ == '__main__':
    unittest.main()
