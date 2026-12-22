"use client";

import { usePathname } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import ToastProvider from "@/components/ui/ToastProvider";

export default function SiteShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isImmersive = /^\/playground\/[^/]+(?:\/edit)?$/.test(pathname) || pathname.startsWith("/scan/") || pathname.startsWith("/ar/");

  return (
    <ToastProvider>
      {isImmersive ? (
        <main className="h-dvh overflow-hidden">{children}</main>
      ) : (
        <SmoothScroll>
          {!isHome && <Nav />}
          <main className="min-w-0 flex-1">{children}</main>
          <Footer />
        </SmoothScroll>
      )}
    </ToastProvider>
  );
}
