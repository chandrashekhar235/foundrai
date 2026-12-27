"""Reference retrieval and a concise, input-grounded validation brief."""
from .industries import canonical_industry
from .knowledge_base import KnowledgeBase
from .retriever import KnowledgeRetriever
from .report import build_report, customer_segment


class StartupAnalyzer:
    def __init__(self):
        self.knowledge_base = KnowledgeBase()
        self.retriever = KnowledgeRetriever(self.knowledge_base)

    def analyze(self, startup):
        startup = {**startup, 'industry': canonical_industry(startup.get('industry'))}
        context = {str(key): str(value).strip() for key, value in startup.items()
                   if value is not None and str(value).strip()}
        segment = customer_segment(startup)
        evidence = self.retriever.search_startup(startup, segment['segment'], top_k=4)
        report = build_report(startup, evidence, segment)
        alternatives = [{key: item[key] for key in
                         ('category', 'competitor_type', 'description', 'source', 'record_id', 'match_reason', 'evidence_type') if key in item}
                        for item in evidence if item['type'] == 'competitor']
        markets = self.knowledge_base.get_market_information(startup['industry'])
        if segment['segment'] in {'B2B', 'B2C'}:
            markets = [row for row in markets if row.get('market_type') == segment['segment']]
        market = markets[0] if markets else None
        return {
            'report_version': 2,
            'startup': startup, 'startup_context': context,
            **report,
            'classification': segment['segment'],
            'classification_confidence': None,
            'classification_confidence_label': None,
            'customer_segment': segment,
            'market_analysis': market,
            'competitor_analysis': alternatives,
            'business_model_fit': self.knowledge_base.get_business_model_summary(startup.get('businessModel', '')),
            'risk_assessment': [{'risk': gap['question'], 'severity': 'needs_validation', 'source': 'validation_hypothesis'} for gap in report['validation_gaps']],
            # Keep the persisted report contract compatible, without generating
            # fake personas, revenue numbers, acquisition odds or generic praise.
            'strengths': [], 'weaknesses': [],
            'knowledge_insights': self.retriever.build_insights(evidence),
            'retrieved_knowledge': evidence,
            'planning_insights': {'customer_personas': [], 'mvp_roadmap_templates': [],
                                  'launch_strategy_templates': [], 'financial_assumptions': [],
                                  'data_notes': {'planning': 'See the four input-specific validation experiments.'}},
            'financial_forecast': {'status': 'not_assessed', 'industry': startup['industry'],
                                   'currency': None, 'scenarios': [],
                                   'data_note': 'Pricing, customer counts and costs are not collected by this form. No financial projection has been calculated.'},
            'startup_success_analysis': {'acquisition_probability': None, 'acquisition_percentage': None,
                                         'outlook': 'Not assessed', 'data_note': 'An idea description does not establish a probability of success or acquisition.'},
            'model_info': {'model_type': 'Topic-filtered TF-IDF retrieval and rule-based validation experiments',
                           'validation_note': 'Customer segment is inferred from your stated audience and needs confirmation. No business-success score is calculated.'},
            'analysis_scope': {'market_data_source': 'local_reference_files', 'market_data_is_live': False,
                               'reference_count': len(evidence), 'synthetic_records_excluded': True,
                               'geography_note': 'Location guides interview recruitment only. References are not verified for the submitted geography.',
                               'limitations': ['No live web research or verified market sizing.',
                                               'Alternative categories are not verified named competitors.',
                                               'Archived company profiles may be outdated.',
                                               'Recommendations are experiments, not validated conclusions.']},
        }
