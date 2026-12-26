export interface WorkflowStep {
  id: number;
  title: string;
  description: string;
  duration: string;
}
export const workflowSteps: WorkflowStep[] = [
  {
    id: 1,
    title: "Describe your idea",
    description:
      "Share your problem, solution, audience, industry and business model.",
    duration: "Add context",
  },
  {
    id: 2,
    title: "Explore the report",
    description:
      "Review classification, market context, competitor categories and business model tradeoffs.",
    duration: "Generate",
  },
  {
    id: 3,
    title: "Plan your experiments",
    description:
      "Adapt persona, MVP and launch templates into customer interviews and small tests.",
    duration: "Validate",
  },
  {
    id: 4,
    title: "Save and revisit",
    description:
      "Your report is saved to your dashboard. Reopen it or export it for your next planning session.",
    duration: "Continue",
  },
];
