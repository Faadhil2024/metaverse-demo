import sharp from "sharp";
import type { Playground, PlaygroundImage } from "@/lib/playground-types";

export const DEMO_PLAYGROUND_ID = "a6f24743-80aa-4bdb-94df-53b9d9f572b7";

async function productImage(background: string, artwork: string): Promise<PlaygroundImage> {
  const width = 480;
  const height = 600;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 480 600"><rect width="480" height="600" fill="${background}"/><ellipse cx="240" cy="486" rx="146" ry="22" fill="#000" opacity=".08"/>${artwork}</svg>`;
  const bytes = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
  return { dataUrl: `data:image/webp;base64,${bytes.toString("base64")}`, width, height };
}

export async function createSeedPlayground(): Promise<Playground> {
  const images = await Promise.all([
    productImage("#eee8df", '<path d="M198 144h84l-8 95c0 30 60 78 60 151 0 68-38 100-94 100s-94-32-94-100c0-73 60-121 60-151z" fill="#aa6748"/><ellipse cx="240" cy="145" rx="42" ry="12" fill="#713c2e"/><path d="M185 335c-20 70-8 105 14 126" fill="none" stroke="#c98761" stroke-width="14" stroke-linecap="round"/>'),
    productImage("#e4e9e1", '<path d="M133 245h214l26 235H107z" fill="#82856c"/><path d="M181 272v-67c0-80 118-80 118 0v67" fill="none" stroke="#565d46" stroke-width="21"/><path d="M149 274l-14 178h211l-15-178" fill="none" stroke="#a8aa90" stroke-width="3"/><rect x="208" y="338" width="64" height="44" rx="4" fill="#c6b18f"/>'),
    productImage("#e9e3ed", '<rect x="226" y="286" width="28" height="173" rx="10" fill="#796b63"/><ellipse cx="240" cy="470" rx="104" ry="20" fill="#796b63"/><path d="M147 165h186l58 152H89z" fill="#d6b878"/><ellipse cx="240" cy="317" rx="151" ry="19" fill="#a17b49"/><path d="M168 182l-32 119m80-119l-10 119m61-119l10 119m35-119l32 119" stroke="#e9cf98" stroke-width="6"/>'),
  ]);
  return {
    id: DEMO_PLAYGROUND_ID,
    ownerEmail: "seller@demo.com",
    ownerName: "Demo Seller",
    name: "Everyday, considered",
    tagline: "Small objects. Thoughtful stories. A little room for discovery.",
    published: true,
    createdAt: "2026-09-01T00:00:00.000Z",
    slots: [
      { index: 0, image: images[0], title: "Earthen vessel", price: "48.00", story: "A warm terracotta silhouette inspired by slow mornings. A place for a single stem, or a beautiful moment all on its own." },
      { index: 1, image: images[1], title: "The everyday carry", price: "64.00", story: "An olive canvas companion for market mornings and spontaneous detours. Simple lines, generous space, and a little character." },
      { index: 2, image: images[2], title: "Evening glow", price: "92.00", story: "A softly sculpted table light that makes an ordinary corner feel special. Made for a good book and the end of a long day." },
    ],
  };
}
