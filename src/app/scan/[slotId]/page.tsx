import ScanExperience from "@/components/scan/ScanExperience";

export default async function ScanPage({
  params,
  searchParams,
}: {
  params: Promise<{ slotId: string }>;
  searchParams: Promise<{
    start?: string | string[];
  }>;
}) {
  const { slotId } = await params;
  const { start } = await searchParams;

  return (
    <ScanExperience
      key={slotId}
      scanId={slotId}
      autoStart={start === "1"}
    />
  );
}