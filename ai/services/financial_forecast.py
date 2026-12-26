import csv
import math
from .industries import canonical_industry
from pathlib import Path


class FinancialForecast:

    def __init__(self):
        self.data_path = (
            Path(__file__).resolve().parent.parent
            / "data"
            / "financial_forecast_assumptions.csv"
        )

        # Temporary demo assumptions.
        # These are illustrative, NOT verified industry benchmarks.
        self.demo_assumptions = {
            "MVP": {
                "monthly_customers_assumption": 200,
                "average_monthly_revenue_per_customer_inr_assumption": 299,
                "monthly_fixed_cost_inr_assumption": 80000,
                "monthly_variable_cost_per_customer_inr_assumption": 60,
                "warning": "Illustrative MVP assumptions. "
                           "Not verified financial data."
            },

            "Early traction": {
                "monthly_customers_assumption": 1000,
                "average_monthly_revenue_per_customer_inr_assumption": 499,
                "monthly_fixed_cost_inr_assumption": 150000,
                "monthly_variable_cost_per_customer_inr_assumption": 100,
                "warning": "Illustrative early traction assumptions. "
                           "Not verified financial data."
            }
        }

        # Map frontend industry names to CSV industry names.
        self.industry_aliases = {
            "healthcare": "HealthTech",
            "education": "EdTech",
            "fintech": "FinTech",
            "ecommerce": "RetailTech",
            "saas": "SaaS"
        }

    def get_assumptions(self, industry, stage):

        industry_key = canonical_industry(industry).lower()
        stage_key = stage.strip().lower()

        # Convert frontend industry name to CSV industry name
        csv_industry_name = self.industry_aliases.get(
            industry_key,
            canonical_industry(industry)
        ).strip().lower()

        # First try existing CSV data
        if self.data_path.exists():

            with self.data_path.open(
                "r",
                encoding="utf-8-sig",
                newline=""
            ) as file:

                rows = csv.DictReader(file)

                for row in rows:

                    csv_industry = canonical_industry(row["industry"]).lower()
                    csv_stage = row["stage"].strip().lower()

                    if (
                        csv_industry == csv_industry_name
                        and csv_stage == stage_key
                    ):
                        return {
                            **row,
                            "source_type": "csv"
                        }

        # If no CSV match, use illustrative fallback assumptions
        fallback = None

        for demo_stage, demo_data in self.demo_assumptions.items():

            if demo_stage.strip().lower() == stage_key:
                fallback = demo_data
                break

        if fallback:
            return {
                **fallback,
                "source_type": "illustrative_fallback"
            }

        return None

    def compare_stages(self, industry):

        stages = ["MVP", "Early traction"]
        results = []

        for stage in stages:

            result = self.calculate(industry, stage)

            if result["success"]:
                results.append({
                    "stage": stage,
                    **result["metrics"],
                    "assumptions": result["assumptions"],
                    "source_type": result["source_type"],
                    "warning": result["warning"]
                })

        return {
            "industry": industry,
            "currency": "INR",
            "scenarios": results,
            "data_note": (
                "CSV-backed or illustrative assumptions. "
                "Illustrative projections are not verified "
                "financial forecasts."
            )
        }

    def calculate(self, industry, stage):

        row = self.get_assumptions(industry, stage)

        if not row:
            return {
                "success": False,
                "error": "No financial assumptions found."
            }

        # Read financial assumptions.
        customers = int(
            row["monthly_customers_assumption"]
        )

        revenue_per_customer = float(
            row[
                "average_monthly_revenue_per_customer_inr_assumption"
            ]
        )

        fixed_cost = float(
            row["monthly_fixed_cost_inr_assumption"]
        )

        variable_cost = float(
            row[
                "monthly_variable_cost_per_customer_inr_assumption"
            ]
        )

        # Calculate revenue and costs.
        revenue = customers * revenue_per_customer

        total_variable_cost = customers * variable_cost

        total_cost = fixed_cost + total_variable_cost

        profit = revenue - total_cost

        # Contribution per customer.
        contribution_per_customer = (
            revenue_per_customer - variable_cost
        )

        # Break-even calculation.
        break_even_customers = (
            fixed_cost / contribution_per_customer
            if contribution_per_customer > 0
            else None
        )

        return {
            "success": True,
            "industry": industry,
            "stage": stage,

            "source_type": row["source_type"],

            "assumptions": {
                "monthly_customers": customers,
                "revenue_per_customer": revenue_per_customer,
                "fixed_cost": fixed_cost,
                "variable_cost_per_customer": variable_cost
            },

            "metrics": {
                "monthly_revenue": revenue,
                "monthly_fixed_cost": fixed_cost,
                "monthly_variable_cost": total_variable_cost,
                "monthly_total_cost": total_cost,
                "monthly_profit": profit,

                "break_even_customers": (
                    math.ceil(break_even_customers)
                    if break_even_customers is not None
                    else None
                )
            },

            "warning": row["warning"]
        }