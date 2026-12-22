import PlaygroundExperience from "@/components/playground/PlaygroundExperience";
import { MAX_DISPLAYS } from "@/lib/playground-types";

export default async function EditPlaygroundPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ display?: string | string[] }>;
}) {
  const { id } = await params;
  const { display } = await searchParams;
  const index = typeof display === "string" && /^[1-9][0-9]*$/.test(display)
    ? Number(display) - 1
    : null;
  const initialDisplay = index !== null && index < MAX_DISPLAYS ? index : null;

  return (
    <PlaygroundExperience
      key={`${id}:${initialDisplay ?? "hall"}`}
      id={id}
      ownerMode
      initialDisplay={initialDisplay}
    />
  );
}
