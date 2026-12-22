"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth";

export default function Footer() {
  const user = useSession();
  const sections = [
    {
      title: "Visit",
      links: [
        ["Exhibitions", "/explore"],
        ["How it works", "/#how-it-works"],
        ["Contact", "/contact"],
      ],
    },
    {
      title: "Resources",
      links: [
        ["All resources", "/resources"],
        ["Further reading", "/resources/blog"],
        ["Tutorials", "/resources/tutorials"],
        ["FAQ", "/resources/faq"],
      ],
    },
    {
      title: "For creators",
      links: [
        ...(user?.role === "seller"
          ? [["Dashboard", "/dashboard"], ["Billing", "/billing"]]
          : user === null ? [["Create an account", "/signup"], ["Log in", "/login"]] : []),
        ["Pricing", "/pricing"],
      ],
    },
  ];

  return (
    <footer className="bg-[#E9E1D4] px-6 py-10 text-[#20201E] sm:px-8 lg:px-12 lg:py-14 xl:px-16 2xl:px-20">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="col-span-full lg:col-span-1">
          <Link href="/" className="font-display text-4xl tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 xl:text-5xl">
            Metaverse
          </Link>
          <p className="mt-4 text-sm text-[#655D54]">&copy; {new Date().getFullYear()} Metaverse</p>
        </div>
        {sections.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-2 text-base font-semibold">{title}</h2>
            <ul>
              {links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href}
                    className="inline-flex min-h-11 items-center text-base text-[#574F46] underline-offset-4 hover:text-[#20201E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
