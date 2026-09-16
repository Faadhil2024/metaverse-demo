export type Module = {
  id: string;
  name: string;
  description: string;
  category: string;
  status: "Available" | "Beta";
  author: string;
  likes: number;
  views: number;
  timeAgo: string;
  gradient: string;
  url: string;
};

export const modules: Module[] = [
  {
    id: "animate",
    name: "Animate",
    description: "Turn a still piece into a short looping motion clip.",
    category: "Motion",
    status: "Available",
    author: "Studio Nourah",
    likes: 452,
    views: 19,
    timeAgo: "5mo ago",
    gradient: "from-slate-300 to-slate-500",
    url: "https://studio.metasteps.com/viewer/a5f3bc39-b5fa-4d8a-a025-ae35142e083b",

  },
  {
    id: "dimensionalize",
    name: "Dimensionalize",
    description: "Convert a 2D piece into an explorable 3D scene.",
    category: "3D",
    status: "Beta",
    author: "Hallow Museum",
    likes: 631,
    views: 30,
    timeAgo: "8mo ago",
    gradient: "from-zinc-800 to-zinc-950",
    url: "https://metasteps.com/viewer/7e0dcabc-7888-4771-9eab-fa12f525b7fe",
  },
  {
    id: "worldbuild",
    name: "Worldbuild",
    description: "Place your art inside a shared metaverse environment.",
    category: "Metaverse",
    status: "Beta",
    author: "Process Lab",
    likes: 224,
    views: 18,
    timeAgo: "6mo ago",
    gradient: "from-emerald-300 to-teal-500",
      url: "https://metasteps.com/viewer/2b018a47-2f0d-4264-973c-e8e4463eb7d6",

  },
  {
    id: "restyle",
    name: "Restyle",
    description: "Reimagine a piece in a different artistic style.",
    category: "Style",
    status: "Available",
    author: "Dominic Reyes",
    likes: 229,
    views: 10,
    timeAgo: "6mo ago",
    gradient: "from-stone-600 to-stone-800",
        url: "https://metasteps.com/viewer/2050eaea-dd43-443f-b996-c78565f067ce",

  },
  {
    id: "frequencies",
    name: "Frequencies",
    description: "Turn abstract data into a textured visual pattern.",
    category: "Abstract",
    status: "Available",
    author: "Georgia Kollia",
    likes: 120,
    views: 3,
    timeAgo: "1mo ago",
    gradient: "from-neutral-700 to-neutral-900",
        url: "https://metasteps.com/viewer/1f0f2dcd-1aa7-47ca-b582-56052640001a",

  },
  {
    id: "distant-voices",
    name: "Distant Voices",
    description: "Layer narration and archival text over a visual piece.",
    category: "Narrative",
    status: "Beta",
    author: "Kevin Roberts",
    likes: 68,
    views: 5,
    timeAgo: "6mo ago",
    gradient: "from-teal-400 to-cyan-700",
        url: "https://metasteps.com/viewer/9ac4e757-e90e-432a-a936-173eb6b2ca15",

  },
  {
    id: "biennale",
    name: "Exhibition Mode",
    description: "Package a set of pieces into a shareable exhibition.",
    category: "Exhibition",
    status: "Available",
    author: "La Biennale",
    likes: 427,
    views: 19,
    timeAgo: "7mo ago",
    gradient: "from-red-600 to-red-800",
        url: "https://metasteps.com/viewer/c30eca32-0d3e-403a-8f97-883972b0f476",

  },
  {
    id: "endhauts",
    name: "Loop Ribbon",
    description: "Add a continuous ribbon-style motion overlay.",
    category: "Motion",
    status: "Available",
    author: "Caroline Croy",
    likes: 93,
    views: 8,
    timeAgo: "4mo ago",
    gradient: "from-orange-200 to-pink-200",
        url: "https://metasteps.com/viewer/6d25837c-2af5-44b5-98bf-f29e4e3b86a1",

  },
  {
    id: "foundation",
    name: "Archive Restore",
    description: "Clean and restore an aged or low-quality piece.",
    category: "Restoration",
    status: "Available",
    author: "Foundation Env.",
    likes: 41,
    views: 6,
    timeAgo: "3mo ago",
    gradient: "from-blue-600 to-indigo-800",
        url: "https://meissenerporzellan.metasteps.com/viewer/71da00e7-3623-4f50-9499-e51428d2e889",

  },
  {
    id: "gallery-walk",
    name: "Gallery Walk",
    description: "Turn a flat collection into a walkable virtual gallery.",
    category: "3D",
    status: "Beta",
    author: "Topping CA",
    likes: 77,
    views: 12,
    timeAgo: "2mo ago",
    gradient: "from-gray-500 to-gray-700",
        url: "https://metasteps.com/viewer/085017f9-7ee6-474e-b4f3-8514b78c3352",

  },
  {
    id: "porzellan",
    name: "Virtual Fokus",
    description: "Highlight fine detail on delicate or intricate pieces.",
    category: "Detail",
    status: "Available",
    author: "M. Porzellan",
    likes: 34,
    views: 9,
    timeAgo: "9mo ago",
    gradient: "from-slate-600 to-slate-800",
        url: "https://metasteps.com/viewer/6e411e77-9c32-41ad-992e-02801265280a",

  },
  {
    id: "high-island",
    name: "Landmark Scene",
    description: "Place a piece into a large-scale landmark environment.",
    category: "Metaverse",
    status: "Beta",
    author: "Sai Kung Centre",
    likes: 156,
    views: 21,
    timeAgo: "1mo ago",
    gradient: "from-green-700 to-emerald-900",
        url: "https://metasteps.com/viewer/22d6573e-6c5e-487a-b320-34ced5a95969",

  },
];

export const categoryIcon: Record<string, string> = {
  Motion: "Wind",
  "3D": "CubeTransparent",
  Metaverse: "Globe",
  Style: "PaintBrush",
  Abstract: "Waveform",
  Narrative: "Quotes",
  Exhibition: "FrameCorners",
  Restoration: "ClockCounterClockwise",
  Detail: "MagnifyingGlass",
};
export type PricingTier = {
  id: "starter" | "studio" | "gallery" | "archive";
  name: string;
  description: string;
  storage: string;
  monthlyPrice: number;
  features: string[];
  popular?: boolean;
};

// Storage-based plans: sellers pay to keep their AR showcases live longer.
export const pricingTiers: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Keep a handful of showcases live",
    storage: "10 GB",
    monthlyPrice: 9,
    features: [
      "10 GB showcase storage",
      "Up to 10 live showcases",
      "Showcases stay live while subscribed",
      "5 AI story enhancements / month",
      "Community support",
    ],
  },
  {
    id: "studio",
    name: "Studio",
    description: "For growing catalogues and small brands",
    storage: "50 GB",
    monthlyPrice: 24,
    features: [
      "50 GB showcase storage",
      "Up to 50 live showcases",
      "Unlimited AI story enhancements",
      "Priority publishing",
      "Standard support",
    ],
    popular: true,
  },
  {
    id: "gallery",
    name: "Gallery",
    description: "For full product lines and showrooms",
    storage: "200 GB",
    monthlyPrice: 59,
    features: [
      "200 GB showcase storage",
      "Unlimited live showcases",
      "Unlimited AI story enhancements",
      "Custom branding on showcases",
      "Priority support",
    ],
  },
  {
    id: "archive",
    name: "Archive",
    description: "For agencies and multi-brand teams",
    storage: "1 TB",
    monthlyPrice: 149,
    features: [
      "1 TB showcase storage",
      "Unlimited live showcases",
      "5 team seats",
      "Custom branding on showcases",
      "Dedicated support",
    ],
  },
];

export type EnterpriseTier = {
  id: string;
  name: string;
  description: string;
  features: string[];
};

export const enterpriseTiers: EnterpriseTier[] = [
  {
    id: "retail",
    name: "Retail & Brands",
    description: "For multi-store brands and franchises with large catalogues",
    features: [
      "Unlimited storage",
      "Unlimited live showcases",
      "Team management per store",
      "Custom domain & branding",
      "Enterprise-grade security",
    ],
  },
  {
    id: "premium-services",
    name: "Premium Services",
    description: "For businesses that want us to build the showcases for them",
    features: [
      "Professional product photography",
      "3D capture & optimisation",
      "Dedicated onboarding",
    ],
  },
];

export type CompareRow = {
  feature: string;
  description: string;
  values: [string, string, string, string];
};

export const compareFeatures: CompareRow[] = [
  {
    feature: "Showcase storage",
    description: "Space for your product photos, AR scenes, and stories",
    values: ["10 GB", "50 GB", "200 GB", "1 TB"],
  },
  {
    feature: "Live showcases",
    description: "How many showcases can be public at once",
    values: ["10", "50", "Unlimited", "Unlimited"],
  },
  {
    feature: "AI story enhancements",
    description: "Rewrites of your product story per month",
    values: ["5 / month", "Unlimited", "Unlimited", "Unlimited"],
  },
  {
    feature: "Team seats",
    description: "Number of team members with access",
    values: ["1", "1", "1", "5"],
  },
  {
    feature: "Priority publishing",
    description: "Faster processing when you publish a showcase",
    values: ["-", "check", "check", "check"],
  },
  {
    feature: "Custom branding",
    description: "Your logo and colours on public showcases",
    values: ["-", "-", "check", "check"],
  },
];

export type FAQItem = {
  question: string;
  answer: string;
};

export const faqs: FAQItem[] = [
  {
    question: "Is there a free trial?",
    answer:
      "Yes. Every entrepreneur account starts with a 7-day free trial with full access, no card required. Add a card any time to keep your showcases live after the trial.",
  },
  {
    question: "What payment methods can I use?",
    answer: "We accept all major credit and debit cards.",
  },
  {
    question: "Can I cancel, upgrade, or downgrade at any time?",
    answer: "Yes, you can change or cancel your plan at any time. Your showcases stay live until the end of the billing period.",
  },
  {
    question: "What happens to my showcases if I run out of storage?",
    answer: "Existing showcases stay live. You'll be asked to upgrade before publishing new ones.",
  },
  {
    question: "How can I contact the sales team?",
    answer: "Use the Contact us page and select \"Partnership\" as your inquiry type.",
  },
];

export type FAQCategory = {
  category: string;
  items: FAQItem[];
};

export const faqCategories: FAQCategory[] = [
  {
    category: "General",
    items: [
      {
        question: "What does the platform actually do?",
        answer:
          "You upload a piece of art and choose a module. Each module transforms it in a different way, animation, 3D conversion, style changes, or placing it inside a shared metaverse space.",
      },
      {
        question: "Do I need any design or technical skill to use it?",
        answer:
          "No. Every module is guided, you upload, adjust a few settings, and run it.",
      },
      {
        question: "What file types can I upload?",
        answer: "Most common image formats are supported, including PNG, JPG, and WEBP.",
      },
    ],
  },
  {
    category: "Plans & Billing",
    items: [
      {
        question: "Can I use the platform for free?",
        answer:
          "Yes. The Free plan includes the Animate module with 3 transformations a month, no card required.",
      },
      {
        question: "What payment methods can I use?",
        answer: "We accept all major credit and debit cards.",
      },
      {
        question: "Can I cancel, upgrade, or downgrade at any time?",
        answer: "Yes, from your account settings, changes apply from the next billing cycle.",
      },
      {
        question: "Can I purchase additional credits if I need more?",
        answer: "Yes, top-up credits are available on Creator and Creator Pro and never expire.",
      },
      {
        question: "Is annual billing actually cheaper?",
        answer: "Yes, annual billing works out to two months free compared to paying monthly.",
      },
    ],
  },
  {
    category: "Modules & Output",
    items: [
      {
        question: "Do I own what I create?",
        answer: "Yes, anything you generate from your own uploaded art belongs to you.",
      },
      {
        question: "How long does a transformation take?",
        answer:
          "Most modules finish in under a minute. Paid plans get priority processing for faster results.",
      },
      {
        question: "Can I redo a transformation if I don't like the result?",
        answer: "Yes, use \"Try another\" on the result screen to rerun with different settings.",
      },
    ],
  },
  {
    category: "Account & Support",
    items: [
      {
        question: "How can I contact the team?",
        answer: "Use the Contact us page and select the inquiry type that fits your question.",
      },
      {
        question: "Do you offer support for teams or institutions?",
        answer:
          "Yes, the Business plan and our Academic Institutions and Premium Services options include dedicated support.",
      },
    ],
  },
];

export type ResourceEntry = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  artwork: string;
  url: string;
};

export const blogPosts: ResourceEntry[] = [
  {
    slug: "collaborative-editing",
    title: "Collaborative Editing is now on Metasteps",
    excerpt: "A look at shared 3D editing, team contributions, and the latest changes to Metasteps VR access and subscriptions.",
    category: "Product updates",
    artwork: "animate",
    url: "https://metasteps.com/resources/blog/collaborative-editing",
  },
  {
    slug: "may-release",
    title: "The new Metasteps is here!",
    excerpt: "Explore Moodle-connected learning spaces, custom GLB templates, and improvements introduced in the Convex release.",
    category: "Product updates",
    artwork: "worldbuild",
    url: "https://metasteps.com/resources/blog/may-release",
  },
  {
    slug: "design-implementation-virtual-exhibitions",
    title: "Designing & Implementing Virtual Exhibitions",
    excerpt: "From a curatorial idea to a visitor experience: a practical framework for planning and producing a virtual exhibition.",
    category: "Culture & design",
    artwork: "biennale",
    url: "https://metasteps.com/resources/blog/design-implementation-virtual-exhibitions",
  },
  {
    slug: "from-3d-spaces-to-intelligent-worlds",
    title: "From 3D Spaces to Intelligent Worlds",
    excerpt: "How AI could support spatial creation, visitor guidance, accessible storytelling, and more responsive learning environments.",
    category: "AI & immersion",
    artwork: "frequencies",
    url: "https://metasteps.com/resources/blog/from-3d-spaces-to-intelligent-worlds",
  },
  {
    slug: "building-virtual-spaces-not-apps",
    title: "Building Virtual Spaces, Not Apps",
    excerpt: "Why a browser-based creation workflow can help museums and educators publish immersive content without building a dedicated app.",
    category: "Perspectives",
    artwork: "gallery-walk",
    url: "https://metasteps.com/resources/blog/building-virtual-spaces-not-apps",
  },
  {
    slug: "from-spatial-io-to-metasteps",
    title: "A Special Post for the Spatial Creator Community",
    excerpt: "Metasteps shares its approach to helping Spatial creators reuse their assets and find a new home for their virtual spaces.",
    category: "Creator community",
    artwork: "high-island",
    url: "https://metasteps.com/resources/blog/from-spatial-io-to-metasteps",
  },
];

