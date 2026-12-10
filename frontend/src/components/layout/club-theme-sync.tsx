"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { applyClubTheme, clubFromPath } from "@/lib/club-theme";

/** 페이지를 옮길 때마다 주소에 맞춰 클럽 테마를 바꾼다 */
export function ClubThemeSync() {
  const pathname = usePathname();
  useEffect(() => applyClubTheme(clubFromPath(pathname)), [pathname]);
  return null;
}
