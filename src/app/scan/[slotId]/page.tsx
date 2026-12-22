import ScanExperience from "@/components/scan/ScanExperience";

export default async function ScanPage({
  params,
}: {
  params: Promise<{ slotId: string }>;
}) {
  const { slotId } = await params;
  return <ScanExperience key={slotId} scanId={slotId} />;
}
