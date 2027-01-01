"use client";

import { useEffect, useState, type RefObject } from "react";

// True while the figure is on screen, the tab is visible, and the reader has
// not asked for reduced motion. Figures only animate while it is.
export function useActive(ref: RefObject<Element>): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    const update = () => setActive(onScreen && !calm.matches && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        update();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    calm.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      calm.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);

  return active;
}
