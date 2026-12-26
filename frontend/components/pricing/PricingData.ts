export interface PricingPlan {
  id: number;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  popular: boolean;
  buttonText: string;
  features: string[];
}
export const pricingPlans: PricingPlan[] = [
  {
    id: 1,
    name: "FoundrAI Preview",
    description: "Explore your ideas and save your research in one place.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    popular: false,
    buttonText: "Start free",
    features: [
      "Startup classification and market context",
      "Competitor categories and business models",
      "Customer and launch planning templates",
      "Illustrative financial scenarios",
      "Private saved reports",
      "JSON export and print to PDF",
      "Fair-use limits apply",
    ],
  },
];
