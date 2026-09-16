import { notFound } from "next/navigation";
import PurchaseFlow from "@/components/showcase/PurchaseFlow";
import { getShowcase } from "@/lib/showcases";

export const dynamic = "force-dynamic";

export default async function BuyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const showcase = await getShowcase(id);
  if (!showcase) notFound();
  return <PurchaseFlow showcase={showcase} />;
}
