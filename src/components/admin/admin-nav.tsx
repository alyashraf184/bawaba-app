"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "cn";

const SECTIONS = [
  { href: "/admin", key: "overview" },
  { href: "/admin/log", key: "log" },
  { href: "/admin/people", key: "people" },
  { href: "/admin/units", key: "units" },
  { href: "/admin/gates", key: "gates" },
] as const;

/** Section tabs under the header. Scrolls sideways on narrow phones. */
export function AdminNav() {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="border-b">
      <ul className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4">
        {SECTIONS.map(({ href, key }) => {
          const current = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block border-b-2 px-3 py-3 text-sm whitespace-nowrap",
                  current
                    ? "border-primary font-medium"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
