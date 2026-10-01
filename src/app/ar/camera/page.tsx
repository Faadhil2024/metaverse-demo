"use client";

import dynamic from "next/dynamic";

const CameraRuntime = dynamic(() => import("@/components/scan/CameraRuntime"), { ssr: false });

export default function CameraPage() {
  return <CameraRuntime />;
}
