import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import run_analysis
from services.report import customer_segment
from services.retriever import KnowledgeRetriever
import test_pipeline as fixtures

class RetrievalQualityTests(unittest.TestCase):
    def test_coding_interviews_exclude_fitness_and_generic_archetypes(self):
        report = run_analysis(fixtures.PipelineIntegrationTests.payload)
        titles = {item['title'] for item in report['retrieved_knowledge']}
        self.assertIn('Interview Preparation', titles)
        self.assertIn('Coding Education', titles)
        self.assertNotIn('ClaitoVision Tecnologies Pvt Ltd', titles)
        self.assertNotIn('Quest educational technologies LLP', titles)
        for item in report['retrieved_knowledge']:
            self.assertTrue(item['source'].startswith('ai/data/'))
            self.assertTrue(item['record_id'])
            self.assertTrue(item['match_reason'])
            self.assertNotIn('synthetic', json.dumps(item).lower())
            self.assertLessEqual(len(item['text']), 701)
        self.assertEqual(report['classification'], 'B2C')

    def test_different_tasks_in_same_industry_have_different_results(self):
        code = run_analysis(fixtures.PipelineIntegrationTests.payload)
        school = run_analysis({**fixtures.PipelineIntegrationTests.payload,
                              'idea': 'School administration software for schools and colleges',
                              'targetCustomer': 'School administrators',
                              'problem': 'School administration needs institutional enrollment and attendance records',
                              'solution': 'Institutional record management'})
        self.assertNotEqual(code['retrieved_knowledge'], school['retrieved_knowledge'])
        self.assertNotIn('Interview Preparation', {x['title'] for x in school['retrieved_knowledge']})
        self.assertEqual(school['classification'], 'B2B')

    def test_generic_input_returns_no_filler(self):
        report = run_analysis({'idea': 'An online platform using technology to help users with a digital solution',
                               'industry': 'EdTech', 'targetCustomer': 'Users'})
        self.assertEqual(report['retrieved_knowledge'], [])
        self.assertEqual(report['summary']['evidence_status'], 'No close reference matches')
        self.assertEqual(report['classification'], 'Unclear')
        self.assertIn('The customer problem', report['input_quality']['missing_details'])

    def test_names_and_locations_do_not_change_topic_results(self):
        a = run_analysis(fixtures.PipelineIntegrationTests.payload)
        b = run_analysis({**fixtures.PipelineIntegrationTests.payload, 'startupName': 'Fitness Pharma Medical', 'location': 'Mumbai'})
        self.assertEqual(a['retrieved_knowledge'], b['retrieved_knowledge'])
        self.assertNotEqual(a['recommendations'][0]['description'], b['recommendations'][0]['description'])

    def test_customer_segment_does_not_claim_model_confidence(self):
        for target, expected in [('College students', 'B2C'), ('Schools', 'B2B'), ('Patients', 'B2C'),
                                 ('Clinics and patients', 'B2B / B2C'), ('Everyone', 'Unclear')]:
            with self.subTest(target=target):
                self.assertEqual(customer_segment({'targetCustomer': target})['segment'], expected)

    def test_revenue_experiments_follow_the_submitted_model(self):
        subscription = run_analysis(fixtures.PipelineIntegrationTests.payload)
        commission = run_analysis({**fixtures.PipelineIntegrationTests.payload, 'businessModel': 'Commission on transactions'})
        self.assertIn('renewal', subscription['recommendations'][2]['description'])
        self.assertIn('buyer–seller', commission['recommendations'][2]['description'])
        self.assertNotEqual(subscription['recommendations'][2], commission['recommendations'][2])

    def test_duplicate_and_wrong_industry_records_are_not_returned(self):
        class FakeKnowledge:
            def get_all_knowledge(self):
                base = {'type': 'competitor', 'industry': 'EdTech', 'title': 'Coding',
                        'text': 'coding interview preparation practice', 'source': 'fixture', 'record_id': 'one'}
                return [base, {**base, 'record_id': 'duplicate'},
                        {**base, 'industry': 'HealthTech', 'record_id': 'wrong'}]
        retriever = KnowledgeRetriever(FakeKnowledge())
        results = retriever.search_with_context('coding interview preparation', industry='education')
        self.assertEqual([r['record_id'] for r in results], ['one'])

if __name__ == '__main__':
    unittest.main()
