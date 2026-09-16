import { blogPosts } from "@/lib/data";
import BlogCard from "@/components/blog/BlogCard";

export default function Blog() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">The reading room</p>
          <h1 className="font-display text-4xl">Blog</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            Ideas, product news, and perspectives from Metasteps. Explore the
            people and thinking behind immersive experiences.
          </p>
        </div>
        <div className="text-xs leading-5 text-[var(--text-muted)]">
          <p className="text-[var(--text)]">{blogPosts.length} selected stories</p>
          <p>Illustrated covers · Articles open on Metasteps</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {blogPosts.map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  );
}
