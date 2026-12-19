"use client";

import { useEffect, useRef } from "react";

/**
 * Pointer-driven 3D tilt wrapper.
 *
 * - Rotates its inner layer with rotateX/rotateY inside a CSS perspective,
 *   and moves a soft glare highlight via CSS custom properties.
 * - Completely inert for touch/coarse pointers and for people who prefer
 *   reduced motion: no listeners are attached in either case.
 * - Pointer updates are throttled through requestAnimationFrame and all
 *   listeners/frames are cleaned up on unmount.
 *
 * Children can use `transform: translateZ(...)` to float above the surface;
 * the inner layer keeps `transform-style: preserve-3d` for that.
 */
export default function Tilt({ children, className = "", max = 7 }) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let lastEvent = null;

    const apply = () => {
      frame = 0;
      if (!lastEvent) return;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (lastEvent.clientX - rect.left) / rect.width - 0.5;
      const py = (lastEvent.clientY - rect.top) / rect.height - 0.5;
      node.style.setProperty("--tilt-ry", `${(px * max * 2).toFixed(2)}deg`);
      node.style.setProperty("--tilt-rx", `${(-py * max * 2).toFixed(2)}deg`);
      node.style.setProperty("--glare-x", `${((px + 0.5) * 100).toFixed(1)}%`);
      node.style.setProperty("--glare-y", `${((py + 0.5) * 100).toFixed(1)}%`);
    };

    const onMove = (event) => {
      lastEvent = event;
      node.classList.add("is-tilting");
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    const onLeave = () => {
      lastEvent = null;
      node.classList.remove("is-tilting");
      node.style.setProperty("--tilt-rx", "0deg");
      node.style.setProperty("--tilt-ry", "0deg");
    };

    node.addEventListener("pointermove", onMove, { passive: true });
    node.addEventListener("pointerleave", onLeave);
    return () => {
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [max]);

  return (
    <div ref={ref} className={`tilt ${className}`.trim()}>
      <div className="tilt-inner">
        {children}
        <span className="tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
