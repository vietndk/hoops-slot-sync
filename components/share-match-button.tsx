"use client";

import { useState } from "react";

export function ShareMatchButton({ title, wide = false }: { title: string; wide?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ text: "Vào kèo nhé!", title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } catch {
        setCopied(false);
      }
    }
  }

  return (
    <button
      className={wide
        ? "w-full rounded-2xl bg-white px-4 py-3.5 text-sm font-black text-[#171716] active:scale-[.98]"
        : "rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-sm font-extrabold shadow-sm active:scale-95"}
      onClick={share}
      type="button"
    >
      {copied ? "✓ Đã chép link" : "↗ Chia sẻ"}
    </button>
  );
}
