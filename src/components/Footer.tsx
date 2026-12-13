import Link from "next/link";

const sections = [
  {
    title: "Discover",
    links: [
      { label: "Home", href: "/" },
      { label: "Explore exhibitions", href: "/explore" },
      { label: "Resources", href: "/resources" },
    ],
  },
  {
    title: "For creators",
    links: [
      { label: "Create an exhibition", href: "/signup" },
      { label: "Dashboard", href: "/dashboard" },
      { label: "Contact us", href: "/contact" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#E9E1D4] px-6 pb-8 pt-14 text-[#20201E] sm:px-8 lg:px-16 lg:pt-20 2xl:px-20">

      <div className="grid gap-10 md:grid-cols-[1fr_1fr] lg:grid-cols-[1.4fr_0.6fr_0.6fr]">

        {/* Identity */}
        <div>
          <Link
            href="/"
            className="font-display inline-block text-4xl font-normal tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Metaverse
          </Link>

          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#655D54]">
            Connecting art, people and experiences beyond
            the physical exhibition.
          </p>
        </div>

        {/* Footer navigation */}
        {sections.map((section) => (
          <nav
            key={section.title}
            aria-label={section.title}
          >
            <h2 className="mb-5 text-sm font-semibold">
              {section.title}
            </h2>

            <ul className="space-y-4">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-[#655D54] underline-offset-4 transition-colors hover:text-[#20201E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

      </div>

      <div className="mt-14 text-sm text-[#655D54]">
        © {new Date().getFullYear()} Metaverse
      </div>

    </footer>
  );
}