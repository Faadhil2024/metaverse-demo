import { notFound, redirect } from "next/navigation";
import { blogPosts } from "@/lib/data";

const legacySlugs: Record<string, string> = {
  "designing-modules": "design-implementation-virtual-exhibitions",
  "3d-to-intelligent-worlds": "from-3d-spaces-to-intelligent-worlds",
  "building-not-apps": "building-virtual-spaces-not-apps",
};

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === (legacySlugs[slug] ?? slug));

  if (!post) notFound();

  redirect(post.url);
}
