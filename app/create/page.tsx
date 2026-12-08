import Link from "next/link";
import { CreateMatchForm } from "../../components/create-match-form";
import type { MatchMode } from "../../lib/supabase/database.types";

type CreatePageProps = {
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const query = await searchParams;
  const initialMode: MatchMode = query.mode === "poll" ? "poll" : "roster";

  return (
    <main className="min-h-svh bg-[#f6f4ef] text-[#1c1c1b]">
      <div className="mx-auto w-full max-w-[540px] px-5 pb-12 pt-5">
        <header className="mb-8 flex items-center justify-between">
          <Link className="grid h-11 w-11 place-items-center rounded-2xl border border-black/10 bg-white text-xl shadow-sm active:scale-95" href="/" aria-label="Về trang chủ">
            ←
          </Link>
          <span className="text-sm font-black tracking-[-0.03em]">🏀 HoopsSlot</span>
          <span className="h-11 w-11" />
        </header>

        <div className="mb-7">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#ff5a1f]">Tạo kèo mới</p>
          <h1 className="text-[34px] font-black leading-none tracking-[-0.05em]">Kèo gì đây?</h1>
          <p className="mt-3 text-sm leading-6 text-black/50">Điền nhanh, lấy link rồi gửi thẳng vào nhóm chat.</p>
        </div>

        <CreateMatchForm initialMode={initialMode} />
      </div>
    </main>
  );
}
