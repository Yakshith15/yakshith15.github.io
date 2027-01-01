"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import ThemeToggle from "@/components/ui/ThemeToggle";

const sections = [
  { id: "work", name: "Work" },
  { id: "projects", name: "Projects" },
  { id: "stack", name: "Stack" },
  { id: "contact", name: "Contact" },
];

// The section under the header, so the nav can show where you are. On a tall
// screen the last sections share one view, so there the link that was clicked
// decides.
function useCurrentSection(enabled: boolean) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setCurrent(null);
      return;
    }
    const read = () => {
      const line = window.innerHeight * 0.35;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let found: string | null = null;
      for (const { id } of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) found = id;
      }
      if (atEnd) {
        const asked = sections.find(({ id }) => `#${id}` === window.location.hash)?.id;
        const top = asked ? document.getElementById(asked)?.getBoundingClientRect().top : undefined;
        const visible = top !== undefined && top >= 0 && top < window.innerHeight;
        found = asked && visible ? asked : sections[sections.length - 1].id;
      }
      setCurrent(found);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [enabled]);

  return [current, setCurrent] as const;
}

export default function SiteHeader({
  hasWriting,
  resumeHref,
}: {
  hasWriting: boolean;
  resumeHref: string;
}) {
  const pathname = usePathname();
  const home = pathname === "/";
  const [current, setCurrent] = useCurrentSection(home);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-mark" aria-label={`${siteConfig.author}, home`}>
          <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
            <rect width="64" height="64" rx="12" className="site-mark-box" />
            <path d="M16 18 L32 38 L48 18 M32 38 V47" className="site-mark-line" />
          </svg>
          {!home && <span className="site-name">{siteConfig.author}</span>}
        </Link>

        <nav className="site-nav" aria-label="Site">
          {sections.map(({ id, name }) => (
            <Link
              key={id}
              href={`/#${id}`}
              data-wide={id === "stack" || id === "contact"}
              onClick={() => home && setCurrent(id)}
              aria-current={current === id ? "true" : id === "projects" && pathname.startsWith("/projects") ? "page" : undefined}
            >
              {name}
            </Link>
          ))}
          {hasWriting && (
            <Link href="/writing/" aria-current={pathname.startsWith("/writing") ? "page" : undefined}>
              Writing
            </Link>
          )}
          <a href={resumeHref} target="_blank" rel="noopener noreferrer">
            Résumé ↗
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
