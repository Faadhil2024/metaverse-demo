import { Plus } from "lucide-react";

const topics = [
  {
    id: "visit", title: "Visiting",
    questions: [
      ["Do I need an account?", "No. Browse published exhibitions, open an artwork and read its story as a guest."],
      ["Can I explore without a camera?", "Yes. Choose Explore artwork in the gallery. On a phone, the scanner page also offers Read story without camera."],
      ["Can I buy a piece?", "Checkout for exhibition pieces is not enabled in this demo. A displayed price does not mean a purchase has been made."],
    ],
  },
  {
    id: "camera", title: "Camera and QR codes",
    questions: [
      ["Why does the QR code open a page instead of the camera?", "The code opens the page for one artwork. Tap Start Scanning to request camera access, then point the camera at the artwork."],
      ["What if I denied camera access?", "Allow camera access in your browser settings for this site. Close other apps using the camera, return to the artwork and choose Retry scanning."],
      ["Why is the artwork not recognised?", "Check that the title matches the work in front of you. Move back until the whole image is in view. Reduce reflections and hold the phone steady. A plain or repetitive image can be harder to recognise."],
      ["Can I lower my phone to read?", "Yes. Tap Read story while the image is recognised. The story stays open when you lower the phone. The camera remains on until you stop it or leave the scan."],
    ],
  },
  {
    id: "create", title: "Creating exhibitions",
    questions: [
      ["How many artworks can I add?", "Each exhibition holds up to six artworks. You can publish with one complete display and add more later."],
      ["Which images can I upload?", "The editor accepts JPEG, PNG, WebP, AVIF and GIF files. It prepares a still image for scanning, so an animated GIF will not play as an animation."],
      ["What do I need to save a display?", "Add an image, a title of up to 60 characters, a story of up to 500 characters and a non-negative price. Enter the price as a number without a currency symbol."],
      ["Why is the QR download unavailable?", "Publish the exhibition first. Then use Dashboard on the public HTTPS site. A localhost address points back to the device that opens it, so it will not take another phone to your computer."],
    ],
  },
];

export default function CategorizedFAQ() {
  return topics.map(({ id, title, questions }) => (
    <section id={id} key={id} aria-labelledby={id + "-heading"}
      className="grid scroll-mt-24 items-start gap-4 border-t border-[#CFC4B6] py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
      <h2 id={id + "-heading"} className="font-display text-3xl leading-tight sm:text-4xl">{title}</h2>
      <div className="min-w-0 divide-y divide-[#DCD3C6]">
        {questions.map(([question, answer]) => (
          <details key={question} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-lg [&::-webkit-details-marker]:hidden">
              {question}
              <Plus size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
            </summary>
            <p className="max-w-[68ch] pb-5 text-base leading-7 text-[#574F46]">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  ));
}
