"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Moon, Sun, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { MotionConfig } from "motion/react";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="DiagramOS home">
      <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden>
        <rect width="36" height="36" rx="10" fill="#4f46e5" />
        <path
          d="M9 10H18Q27 10 27 18T18 26H9ZM10 18H23"
          stroke="white"
          strokeWidth="2.4"
          fill="none"
        />
        <rect x="6" y="15" width="6" height="6" rx="1" fill="#93f8df" />
        <rect x="20" y="15" width="6" height="6" rx="1" fill="white" />
      </svg>
      DiagramOS
    </Link>
  );
}
export function Theme() {
  const [dark, set] = useState(false);
  useEffect(() => set(document.documentElement.dataset.theme === "dark"), []);
  return (
    <button
      className="icon"
      aria-label={dark ? "Light theme" : "Dark theme"}
      onClick={() => {
        const next = dark ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        set(!dark);
        localStorage.setItem("theme", next);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
const links = ["Studio", "Examples", "Evaluation", "Technology", "Docs"];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    [open, set] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme =
      localStorage.getItem("theme") || "light";
  }, []);
  useEffect(() => set(false), [path]);
  return (
    <MotionConfig reducedMotion="user">
      {path === "/studio" ? (
        children
      ) : (
        <>
          <header className="top">
            <div className="wrap flex items-center justify-between">
              <Brand />
              <nav className={open ? "expanded" : ""}>
                {links.map((l) => (
                  <Link
                    key={l}
                    aria-current={
                      path === "/" + l.toLowerCase() ? "page" : undefined
                    }
                    href={"/" + l.toLowerCase()}
                  >
                    {l}
                  </Link>
                ))}
              </nav>
              <div className="flex gap-3 items-center">
                <Theme />
                <Link className="btn primary small" href="/studio">
                  Open studio <ArrowUpRight />
                </Link>
                <button
                  className="mobileMenu icon"
                  aria-label="Navigation"
                  aria-expanded={open}
                  onClick={() => set(!open)}
                >
                  {open ? <X /> : <Menu />}
                </button>
              </div>
            </div>
          </header>
          {children}
          <footer className="wrap flex flex-wrap items-center justify-between gap-5">
            <Brand />
            <Link href="/docs">Developer documentation ↗</Link>
          </footer>
        </>
      )}
    </MotionConfig>
  );
}
