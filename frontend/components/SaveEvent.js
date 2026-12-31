"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";

const KEY = "utsav.saved";
const channel = "utsav-saved-change";
let memory;
function snapshot() {
  try { return memory ?? (localStorage.getItem(KEY) || ""); }
  catch { return memory || ""; }
}
function subscribe(callback) {
  window.addEventListener(channel, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(channel, callback);
    window.removeEventListener("storage", callback);
  };
}
export function useSavedIds() {
  return useSyncExternalStore(subscribe, snapshot, () => "").split(",").filter(Boolean);
}

export default function SaveEvent({ event }) {
  const ids = useSavedIds();
  const saved = ids.includes(event.id);
  function toggle() {
    const next = (saved ? ids.filter(id => id !== event.id) : [...ids, event.id]).join(",");
    try { localStorage.setItem(KEY, next); }
    catch { memory = next; }
    window.dispatchEvent(new Event(channel));
  }
  return <button className="save" type="button" onClick={toggle} aria-pressed={saved}
    aria-label={`Save ${event.event_name}`} title={saved ? "Remove from saved" : "Save event"}>
    <Heart size={18} fill={saved ? "currentColor" : "none"} />
  </button>;
}
