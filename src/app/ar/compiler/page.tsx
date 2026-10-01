"use client";

import dynamic from "next/dynamic";

const CompilerFrame = dynamic(() => import("@/components/scan/CompilerFrame"), { ssr: false });

export default function CompilerPage() {
  return <CompilerFrame />;
}
