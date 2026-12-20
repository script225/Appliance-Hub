import { notFound } from "next/navigation";
import { getPlanById } from "@/lib/pricing-plans";
import { PricingPlanLayout } from "@/components/ui/pricing-plan-layout";

export function generateStaticParams() {
  return [{ planId: "starter" }, { planId: "growth" }, { planId: "enterprise" }];
}

export default async function PlanDetailPage({
  params,
}: {
  params: Promise<{ planId: string }>;
}) {
  const { planId } = await params;

  if (!getPlanById(planId)) {
    notFound();
  }

  return <PricingPlanLayout planId={planId} />;
}
