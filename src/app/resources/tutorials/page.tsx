import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Tutorials" };

const guides = [
  {
    id: "visit", title: "Explore an exhibition",
    steps: [
      "Open Exhibitions and search for a title, creator or artwork. Choose Enter exhibition.",
      "Scroll, drag or use the arrows to move between works. Select a piece for a closer look. Press Escape or use the close button to step back.",
      "Choose Explore artwork for the story and price. To inspect details on a larger screen, choose Experience in AR, then Enlarge artwork and Zoom in. No camera is needed.",
    ],
    href: "/explore", action: "Find an exhibition",
  },
  {
    id: "scan", title: "Scan a work with your phone",
    steps: [
      "Scan the QR code beside the artwork with your phone and open the link. If you are already on the artwork page, choose Open AR scanner.",
      "Tap Start Scanning and allow camera access. Aim at the artwork itself, not the QR code. Keep all four corners in view and avoid glare.",
      "When the title appears, tap Read story. You can lower your phone to read. Tap Stop camera when you finish.",
      "If the artwork is on the same phone, choose Read story without camera instead. Scanning needs a print or a second screen.",
    ],
    href: "/resources/faq#camera", action: "Get help with scanning",
  },
  {
    id: "publish", title: "Publish your first exhibition",
    steps: [
      "Sign in as a Creator. In Dashboard, choose Create exhibition, enter a name and select Create & open editor.",
      "Choose an empty display and upload a clear image. Add a title, a price and a story. Start with a detail a visitor might miss, such as a pencil mark under the paint.",
      "Select Save display. Add up to six works, using displays 4 to 6 for the second wall.",
      "Choose Publish and keep the editor open while it prepares the images for scanning. Open View live to check the visitor experience.",
    ],
    href: "/dashboard", action: "Open dashboard",
  },
  {
    id: "print", title: "Print an artwork QR label",
    steps: [
      "Open Dashboard on your public HTTPS site. Find the published exhibition and choose QR below the artwork you want to label.",
      "Print the downloaded PNG with its white margin intact. Place the label beside the artwork rather than over it.",
      "Test the label on another phone. Check that the title matches, then start scanning and point the camera at the artwork.",
    ],
    href: "/dashboard", action: "Find published artworks",
  },
];

export default function Tutorials() {
  return (
    <section className="min-h-[75svh] bg-[#F5F1E8] px-5 py-12 text-[#20201E] sm:px-8 lg:px-16 lg:py-20 2xl:px-20">
      <Link href="/resources" className="font-medium underline underline-offset-4 focus-visible:outline-2">Resources</Link>
      <h1 className="mb-10 mt-4 font-display text-5xl tracking-tight sm:text-6xl xl:text-7xl">Tutorials</h1>
      {guides.map(({ id, title, steps, href, action }) => (
        <section key={id} id={id} aria-labelledby={id + "-heading"}
          className="grid scroll-mt-24 items-start gap-6 border-t border-[#CFC4B6] py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-12">
          <h2 id={id + "-heading"} className="font-display text-3xl leading-tight sm:text-4xl">{title}</h2>
          <div className="max-w-[68ch]">
            <ol className="list-decimal space-y-4 pl-6 leading-7 marker:font-medium marker:text-[#855135] sm:text-lg">
              {steps.map((step) => <li key={step} className="pl-2">{step}</li>)}
            </ol>
            <Link href={href} className="mt-5 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
              {action}<ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ))}
    </section>
  );
}
