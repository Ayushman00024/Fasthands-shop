"use client";

import { usePathname, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const router   = useRouter();

  const currentIndex =
    pathname === "/"                ? 0 :
    pathname.startsWith("/listing") ? 1 :
    pathname.startsWith("/sell")    ? 2 :
    pathname.startsWith("/profile") ? 3 : 0;

  function onTabChange(index) {
    const routes = ["/", "/listing", "/sell", "/profile"];
    router.push(routes[index]);
  }

  return (
    <>
      <Navbar currentIndex={currentIndex} onTap={onTabChange} />
      {children}
    </>
  );
}