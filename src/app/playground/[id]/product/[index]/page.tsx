import { notFound } from "next/navigation";
import { ScanProductDetails } from "@/components/scan/ScanExperience";
import { parseScanId, playgroundScanId } from "@/lib/scan-types";

export default async function PlaygroundProductPage({ params }: { params: Promise<{ id: string; index: string }> }) {
  const { id, index } = await params;
  if (!parseScanId(`p-${id}-${index}`)) notFound();
  const scanId = playgroundScanId(id, Number(index));
  return <ScanProductDetails key={scanId} scanId={scanId} playgroundId={id} />;
}
