"""Concise validation experiments grounded in input, without invented facts."""
import re


def excerpt(value, limit=180):
    text = " ".join(str(value or "").split())
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + "…"


def customer_segment(startup):
    target = str(startup.get("targetCustomer") or "").lower()
    buyer_target = re.sub(r"\b(?:college|school|university)\s+(?=students?\b)", "", target)
    b2b = bool(re.search(r"\b(b2b|business(?:es)?|compan(?:y|ies)|teams?|enterprises?|smes?|schools?|colleges?|universities|hospitals?|clinics?|retailers?|brands?|employers?|organizations?|institutions?)\b", buyer_target))
    b2c = bool(re.search(r"\b(b2c|consumers?|individuals?|students?|learners?|patients?|parents?|shoppers?|households?|freelancers?|professionals?|teachers?|farmers?)\b", target))
    segment = "B2B / B2C" if b2b and b2c else "B2B" if b2b else "B2C" if b2c else "Unclear"
    return {"segment": segment,
            "basis": f'Based on your stated customer: “{excerpt(target, 120)}”. Confirm the actual buyer.' if target else "No target customer was provided.",
            "needs_confirmation": True}


def build_report(startup, evidence, segment):
    audience = excerpt(startup.get("targetCustomer"), 100) or "your intended customers"
    problem = excerpt(startup.get("problem"))
    solution = excerpt(startup.get("solution") or startup.get("idea"))
    model = excerpt(startup.get("businessModel"), 100)
    location = excerpt(startup.get("location"), 80)
    alternatives = [item for item in evidence if item["type"] == "competitor"]
    gaps = [
        {"question": "Is the problem urgent enough to change behavior?",
         "detail": f'You described “{problem}”. Check its frequency, current workarounds and cost with customers.' if problem else "Describe the recurring task and what it costs the customer today.",
         "field": "problem"},
        {"question": "Who pays, and what will they pay for?",
         "detail": f'Your proposed model is “{model}”. Identify the budget owner and test a specific price.' if model else "Choose a revenue model and identify the person who controls the budget.",
         "field": "businessModel"},
        {"question": "Why would someone switch?",
         "detail": "Related alternative categories were found, but named competitors, current prices and a product advantage still need research." if alternatives else "No close competitor-category match was found. Ask customers which tools and manual workarounds they use today.",
         "field": "competition"},
    ]
    channel = ("direct outreach to decision-makers and a small pilot" if segment["segment"] == "B2B"
               else "one relevant community and an opt-in user test" if segment["segment"] == "B2C"
               else "separate interviews with end users and prospective buyers")
    monetization = model.lower()
    if "freemium" in monetization:
        price_test = "Show the free and paid workflows separately; ask for an upgrade commitment before adding more free features."
        price_metric = "Paid upgrade commitments and the reason each free user would upgrade"
    elif "subscription" in monetization:
        price_test = "Offer a paid pilot with a stated renewal price. Check whether the core task recurs often enough to justify renewal."
        price_metric = "Paid pilot commitments, repeat use and renewal objections"
    elif any(word in monetization for word in ("commission", "transaction", "marketplace")):
        price_test = "Manually facilitate one buyer–seller transaction and show the proposed fee before either side commits."
        price_metric = "Completed transactions, fee acceptance and contribution per transaction"
    else:
        price_test = f'Test “{model}” with a concrete paid offer; record the buyer, price and reason for accepting or declining.' if model else "Test one concrete paid offer and record who pays and why."
        price_metric = "Paid commitments and price objections"
    actions = [
        {"title": "Validate the costly moment", "priority": "high", "timeline": "Days 1–3",
         "description": f'Interview five people from “{audience}”{f" in {location}" if location else ""}. Ask about the last time this happened: “{problem or excerpt(startup.get("idea"))}”. Record their workaround, frequency and cost before pitching.',
         "key_metrics": "Repeated pain, current workarounds and evidence of time or money spent",
         "decision_rule": "Proceed to a pilot if you hear a recurring problem with a meaningful existing cost."},
        {"title": "Test one core workflow", "priority": "high", "timeline": "Days 4–7",
         "description": f'Demonstrate the smallest version of “{solution}” to the same audience. Use a manual service or clickable prototype; compare task completion with their current method.',
         "key_metrics": "Task completion, time saved and requests to use it again",
         "decision_rule": "Revise the workflow if users need repeated explanation or prefer their current method."},
        {"title": "Ask for a paid commitment", "priority": "high", "timeline": "Week 2",
         "description": price_test, "key_metrics": price_metric,
         "decision_rule": "Use payment or a documented buying commitment as evidence; interest alone does not validate revenue."},
        {"title": "Test one acquisition route", "priority": "medium", "timeline": "After the workflow test",
         "description": f'Start with {channel} for “{audience}”. Ask which alternatives they tried and why they would switch.',
         "key_metrics": "Outreach → qualified conversation → pilot → repeat use",
         "decision_rule": "Expand the channel after it brings people who complete and repeat the core task."},
    ]
    count = len(evidence)
    missing = [label for field, label in [("targetCustomer", "A specific customer segment"), ("problem", "The customer problem"), ("solution", "The proposed workflow"), ("businessModel", "A revenue model")] if not str(startup.get(field) or "").strip()]
    return {
        "summary": {"headline": "Narrow the customer and problem first" if missing else "Test why customers would switch", "customer": audience,
                    "problem": problem or "The problem needs more detail.", "approach": solution,
                    "next_decision": f'Check whether “{audience}” would replace their current workaround with “{excerpt(solution, 110)}”. Start with the interview test below.',
                    "evidence_status": "Limited reference coverage" if count else "No close reference matches",
                    "evidence_note": f'{count} topic-matched reference record{"s" if count != 1 else ""}. Background context, not current market research or proof of demand.'},
        "validation_gaps": gaps, "recommendations": actions,
        "input_quality": {"missing_details": missing, "note": "These are suggested experiments based on your submission, not findings from customer research."},
    }
