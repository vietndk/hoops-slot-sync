"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeMatchSlug } from "../lib/matches";

export function JumpToMatch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = normalizeMatchSlug(value);
    if (!slug) {
      setError("Nhập mã kèo hoặc dán link đã nhận.");
      return;
    }
    router.push(`/m/${encodeURIComponent(slug)}`);
  }

  return (
    <form onSubmit={submit}>
      <label className="mb-2.5 block text-xs font-extrabold uppercase tracking-[0.14em] text-black/45" htmlFor="match-code">
        Đã có link hoặc mã kèo?
      </label>
      <div className="flex rounded-2xl border border-black/10 bg-white p-1.5 shadow-sm focus-within:border-[#ff5a1f]/50 focus-within:ring-4 focus-within:ring-[#ff5a1f]/10">
        <input
          className="min-w-0 flex-1 bg-transparent px-3 text-sm font-medium outline-none placeholder:text-black/30"
          id="match-code"
          onChange={(event) => { setValue(event.target.value); setError(""); }}
          placeholder="VD: m-mj2x..."
          value={value}
        />
        <button className="rounded-xl bg-[#171716] px-4 py-3 text-sm font-extrabold text-white active:scale-95" type="submit">
          Mở kèo
        </button>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-red-600">{error}</p> : null}
    </form>
  );
}
