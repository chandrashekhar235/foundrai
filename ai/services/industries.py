"""Shared category normalization for knowledge, retrieval, and forecasts."""
import re

GROUPS = {
    "EdTech": ["education", "edtech", "education technology", "educational technology"],
    "HealthTech": ["healthcare", "healthtech", "health technology", "healthcare technology"],
    "FinTech": ["fintech", "finance", "financial technology", "financial services technology"],
    "RetailTech": ["retailtech", "retail", "ecommerce", "e-commerce", "e commerce"],
    "SaaS": ["saas", "software as a service"],
    "AgriTech": ["agritech", "agriculture", "agricultural technology", "agriculture technology"],
    "ClimateTech": ["climatetech", "climate technology"],
    "Cybersecurity": ["cybersecurity", "cyber security"],
    "FoodTech": ["foodtech", "food technology"],
    "HRTech": ["hrtech", "human resources technology"],
    "LogisticsTech": ["logisticstech", "logistics technology", "logistics"],
    "PropTech": ["proptech", "property technology"],
}
def key(value):
    return re.sub(r"[^a-z0-9]+", "", str(value or "").lower())
LOOKUP = {key(alias): category for category, aliases in GROUPS.items() for alias in [category, *aliases]}
def canonical_industry(value):
    return LOOKUP.get(key(value), str(value or "").strip())
