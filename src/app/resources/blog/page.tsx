import Link from "next/link";
import { blogPosts } from "@/lib/data";
import BlogCard from "@/components/blog/BlogCard";

export const metadata = { title: "Further reading" };

export default function Blog() {
  return (
    <section className="min-h-[75svh] bg-[#F5F1E8] px-5 py-12 text-[#20201E] sm:px-8 lg:px-16 lg:py-20 2xl:px-20">
      <Link href="/resources" className="font-medium underline underline-offset-4 focus-visible:outline-2">Resources</Link>
      <h1 className="mt-4 font-display text-5xl tracking-tight sm:text-6xl xl:text-7xl">Further reading</h1>
      <p className="mb-10 mt-4 text-base leading-relaxed text-[#655D54]">These articles open on Metasteps in a new tab.</p>
      {blogPosts.map((post) => <BlogCard key={post.slug} post={post} />)}
    </section>
  );
}
