export interface Feature {
  id: number;
  title: string;
  description: string;
}
export const features: Feature[] = [
  {
    id: 1,
    title: "Market Context",
    description:
      "Explore market descriptions, customer segments and common problems from the included knowledge base.",
  },
  {
    id: 2,
    title: "Competitor Categories",
    description:
      "Study competitor types, strengths and weaknesses to plan your own research.",
  },
  {
    id: 3,
    title: "Customer Personas",
    description:
      "Use illustrative persona templates as starting points for customer interviews.",
  },
  {
    id: 4,
    title: "Business Models",
    description:
      "Compare revenue model advantages and challenges relevant to your idea.",
  },
  {
    id: 5,
    title: "Financial Scenarios",
    description:
      "Compare costs, revenue and break-even estimates under illustrative assumptions.",
  },
  {
    id: 6,
    title: "MVP Roadmap",
    description:
      "Adapt milestone templates into a practical product development plan.",
  },
  {
    id: 7,
    title: "Saved Reports",
    description:
      "Keep analyses private to your account, reopen them, and export JSON or print to PDF.",
  },
  {
    id: 8,
    title: "Launch Planning",
    description:
      "Explore positioning, channel and acquisition experiments to test before scaling.",
  },
];
