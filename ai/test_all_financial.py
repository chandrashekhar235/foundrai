from services.financial_forecast import FinancialForecast

forecast = FinancialForecast()

industries = [
    "AgriTech", "EdTech", "HealthTech", "FinTech",
    "ClimateTech", "RetailTech", "HRTech", "LogisticsTech",
    "SaaS", "FoodTech", "Cybersecurity", "PropTech"
]

for industry in industries:
    result = forecast.compare_stages(industry)

    print("\n" + "=" * 50)
    print("INDUSTRY:", industry)

    for scenario in result["scenarios"]:
        print("\nStage:", scenario["stage"])
        print("Revenue:", scenario["monthly_revenue"])
        print("Total Cost:", scenario["monthly_total_cost"])
        print("Profit:", scenario["monthly_profit"])
        print("Break-even:", scenario["break_even_customers"])
        print("Source:", scenario["source_type"])
