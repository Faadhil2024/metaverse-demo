import { ArrowUpRight } from "lucide-react";
import type { ResourceEntry } from "@/lib/data";

export default function BlogCard({ post }: { post: ResourceEntry }) {
  return (
    <article className="grid gap-3 border-t border-[#CFC4B6] py-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
      <p className="text-base font-medium text-[#655D54]">{post.category}</p>
      <div>
        <h2 className="font-display text-3xl leading-tight sm:text-4xl">
          <a href={post.url} target="_blank" rel="noopener noreferrer"
            className="flex items-start justify-between gap-5 hover:text-[#855135] focus-visible:outline-2 focus-visible:outline-offset-4">
            {post.title}
            <ArrowUpRight size={22} className="mt-1 shrink-0" aria-hidden="true" />
            <span className="sr-only">Opens on Metasteps in a new tab</span>
          </a>
        </h2>
        <p className="mt-3 max-w-[65ch] leading-7 text-[#574F46]">{post.excerpt}</p>
      </div>
    </article>
  );
}
