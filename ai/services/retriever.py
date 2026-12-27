"""Topic-first retrieval over reference records with inspectable provenance."""
import re
from collections import Counter
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from .industries import canonical_industry, GROUPS
from .knowledge_base import KnowledgeBase

GENERIC = set(ENGLISH_STOP_WORDS) | {
    'startup', 'platform', 'product', 'solution', 'technology', 'app', 'application',
    'online', 'digital', 'service', 'business', 'customer', 'user', 'company',
    'help', 'provide', 'based', 'use', 'using', 'new', 'india', 'global',
    'saas', 'edtech', 'healthtech', 'fintech', 'retailtech', 'agritech',
    'need', 'problem', 'better', 'improve', 'create', 'build', 'offer', 'people',
    'student', 'college', 'individual', 'professional', 'team', 'consumer', 'practical',
}

def topic_terms(text):
    terms = []
    for word in re.findall(r'[a-z][a-z0-9]+', str(text or '').lower()):
        if word.endswith('ies') and len(word) > 5:
            word = word[:-3] + 'y'
        elif word.endswith('s') and not word.endswith(('ss', 'us')) and len(word) > 4:
            word = word[:-1]
        if word not in GENERIC and len(word) > 2:
            terms.append(word)
    return terms

class KnowledgeRetriever:
    MIN_SIMILARITY = 0.10
    TYPE_LABELS = {'market': 'Industry reference', 'competitor': 'Alternative category',
                   'business_model': 'Revenue model reference', 'startup': 'Archived startup profile'}

    def __init__(self, knowledge_base=None):
        self.knowledge_base = knowledge_base or KnowledgeBase()
        self.documents = self.knowledge_base.get_all_knowledge()
        self.vectorizer = TfidfVectorizer(analyzer=topic_terms, sublinear_tf=True, norm='l2')
        self.vectors = self.vectorizer.fit_transform([doc['text'] for doc in self.documents]) if self.documents else None

    @staticmethod
    def _normalize(value):
        return re.sub(r'[^a-z0-9]+', ' ', str(value or '').lower()).strip()

    @classmethod
    def _same_industry(cls, requested, document):
        return cls._normalize(canonical_industry(requested)) == cls._normalize(canonical_industry(document))

    @staticmethod
    def _profile_industry(sector):
        known = canonical_industry(sector)
        if known in GROUPS:
            return known
        patterns = {
            "EdTech": r"education|edutech|learning",
            "HealthTech": r"health|medical|fitness|fit.tech|wellness",
            "AgriTech": r"agri|farm",
            "FinTech": r"financ|banking|fin.tech|insurance",
            "FoodTech": r"food",
            "ClimateTech": r"climate|renewable|clean.tech",
        }
        matches = [industry for industry, pattern in patterns.items() if re.search(pattern, str(sector), re.I)]
        return matches[0] if len(matches) == 1 else None

    def _rank(self, query, top_k, industry=None, business_model=None, min_similarity=0.10, segment=None, anchors=None):
        if not query.strip() or self.vectors is None:
            return []
        query_terms = set(topic_terms(query))
        if not query_terms:
            return []
        anchors = query_terms if anchors is None else anchors
        if not anchors:
            return []
        similarities = cosine_similarity(self.vectorizer.transform([query]), self.vectors)[0]
        scored = []
        for index, similarity in enumerate(similarities):
            doc = self.documents[index]
            category = doc.get('industry') or self._profile_industry(doc.get('sector', ''))
            if industry and category and canonical_industry(category) in GROUPS and not self._same_industry(industry, category):
                continue
            if segment in {'B2B', 'B2C'} and doc.get('market_type') in {'B2B', 'B2C'} and doc['market_type'] != segment:
                continue
            # Revenue-model context is returned separately, not repeated as evidence.
            if doc['type'] == 'business_model':
                continue
            doc_terms = set(topic_terms(doc['text']))
            matched = sorted(query_terms.intersection(doc_terms))
            anchor_matches = anchors.intersection(doc_terms)
            if not anchor_matches or (doc['type'] == 'startup' and (len(anchor_matches) < 3 or float(similarity) < 0.14)):
                continue
            if float(similarity) < min_similarity or not matched:
                continue
            if len(matched) < 2 and float(similarity) < 0.20:
                continue
            score = float(similarity) + min(len(matched), 6) * 0.015
            scored.append((score, index, matched, float(similarity)))
        scored.sort(key=lambda item: (-item[0], item[1]))
        results, seen, counts = [], set(), Counter()
        for _, index, matched, similarity in scored:
            doc = self.documents[index]
            fingerprint = self._normalize(doc['text'])
            if fingerprint in seen or counts[doc['type']] >= (1 if doc['type'] == 'market' else 2):
                continue
            seen.add(fingerprint)
            counts[doc['type']] += 1
            record = {key: value for key, value in doc.items() if key in {
                'type', 'title', 'source', 'record_id', 'evidence_type', 'industry',
                'sector', 'category', 'competitor_type', 'description',
            }}
            record['text'] = self._snippet(doc['text'], anchors)
            results.append({**record, 'similarity': round(similarity, 4), 'matched_terms': matched[:8],
                            'match_reason': 'Shared topic terms: ' + ', '.join(matched[:6])})
            if len(results) >= top_k:
                break
        return results

    @staticmethod
    def _snippet(text, anchors, limit=700):
        text = " ".join(str(text).split())
        if len(text) <= limit:
            return text
        sentences = re.split(r"(?<=[.!?])\s+", text)
        ranked = sorted(enumerate(sentences), key=lambda item: (-len(anchors.intersection(topic_terms(item[1]))), item[0]))
        selected = sorted(ranked[:2])
        excerpt = " … ".join(sentence for _, sentence in selected)
        return excerpt if len(excerpt) <= limit else excerpt[:limit].rsplit(" ", 1)[0] + "…"

    def search(self, query, top_k=5):
        return self._rank(query, max(1, min(top_k, 10)))

    def search_with_context(self, query, top_k=5, industry=None, business_model=None, segment=None):
        return self._rank(query, max(1, min(top_k, 10)), industry, business_model, self.MIN_SIMILARITY, segment)

    def search_startup(self, startup, segment=None, top_k=4):
        # Exclude founder name, geography, industry and form labels from relevance.
        query = ' '.join(str(startup.get(field) or '') for field in
                         ('idea', 'problem', 'problem', 'solution', 'solution', 'targetCustomer'))
        anchors = set(topic_terms(str(startup.get('idea', '')) + ' ' + str(startup.get('problem', ''))))
        return self._rank(query, top_k, startup.get('industry'), startup.get('businessModel'), self.MIN_SIMILARITY, segment, anchors)

    def build_insights(self, retrieved, limit=4):
        return [{**item, 'source_label': self.TYPE_LABELS.get(item['type'], 'Reference record')}
                for item in retrieved[:limit]]
