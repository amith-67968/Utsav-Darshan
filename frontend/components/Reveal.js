"use client";

import { useEffect, useRef } from "react";

/**
 * Fades/slides a section in the first time it enters the viewport.
 * The hidden state is only applied from JS, so content is never invisible
 * without JS or when the visitor prefers reduced motion. Sections that were
 * already scrolled past (fast scroll, anchor jump, restored scroll position)
 * are revealed immediately instead of staying hidden.
 */
export default function Reveal({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    node.classList.add("reveal");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          node.classList.add("reveal-visible");
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={className} ref={ref}>
      {children}
    </div>
  );
}
