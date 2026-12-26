import PricingCard from "./PricingCard";
import { pricingPlans } from "./PricingData";
export default function Pricing() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-center text-4xl font-bold text-white sm:text-5xl">
          Start exploring for free.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-center text-lg leading-8 text-zinc-400">
          All preview features are included. No payment details required.
        </p>
        <div className="mx-auto mt-14 max-w-xl">
          {pricingPlans.map((plan) => (
            <PricingCard key={plan.id} {...plan} price={0} />
          ))}
        </div>
      </div>
    </section>
  );
}
