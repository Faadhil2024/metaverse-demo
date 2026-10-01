import PlaygroundExperience from "@/components/playground/PlaygroundExperience";

export default async function EditPlaygroundPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlaygroundExperience key={id} id={id} ownerMode />;
}
