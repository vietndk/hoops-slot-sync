import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareMatchButton } from "../../../components/share-match-button";
import { getMatchBySlug } from "../../../lib/match-data";
import { buildMatchMetadata } from "../../../lib/match-metadata";
import { modeLabel } from "../../../lib/matches";

type MatchPageProps = {
  params: Promise<{ slug: string }>;
};

const fullDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall through to the current request host when a CI placeholder is used.
    }
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${protocol}://${host}` : "http://localhost:3000";
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const { slug } = await params;
  const match = await getMatchBySlug(slug);
  return buildMatchMetadata(match, await siteOrigin());
}

function SummaryItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex gap-3 border-b border-black/[.07] py-4 last:border-0">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-black/[.045] text-lg">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-black/35">{label}</p>
        <p className="mt-1 break-words text-[15px] font-bold leading-5">{value}</p>
      </div>
    </div>
  );
}

export default async function MatchPage({ params }: MatchPageProps) {
  const { slug } = await params;
  const match = await getMatchBySlug(slug);
  if (!match) notFound();

  return (
    <main className="min-h-svh bg-[#f6f4ef] text-[#1c1c1b]">
      <div className="mx-auto w-full max-w-[520px] px-5 pb-12 pt-5">
        <header className="flex items-center justify-between">
          <Link className="text-sm font-black tracking-[-0.03em]" href="/">🏀 HoopsSlot</Link>
          <ShareMatchButton title={match.title} />
        </header>

        <section className="pb-7 pt-12">
          <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] ${match.mode === "roster" ? "bg-[#ff5a1f] text-white" : "bg-[#e9e1ff] text-[#5e46ae]"}`}>
            {match.mode === "roster" ? "# " : "✦ "}{modeLabel(match.mode)}
          </span>
          <h1 className="mt-4 text-[38px] font-black leading-[1.02] tracking-[-0.05em]">{match.title}</h1>
          <p className="mt-3 text-sm text-black/40">Mã kèo · {match.slug}</p>
        </section>

        {match.mode === "roster" ? (
          <section className="overflow-hidden rounded-[28px] border border-black/[.07] bg-white px-5 shadow-[0_14px_35px_rgba(31,25,20,.07)]">
            {match.start_time ? <SummaryItem icon="◷" label="Thời gian" value={fullDateFormatter.format(new Date(match.start_time))} /> : null}
            {match.location ? <SummaryItem icon="⌖" label="Địa điểm" value={match.location} /> : null}
            {match.max_slots ? <SummaryItem icon="#" label="Sức chứa" value={`${match.max_slots} slot tối đa`} /> : null}
            {match.fee_text ? <SummaryItem icon="₫" label="Phí mỗi người" value={match.fee_text} /> : null}
            {match.notes ? <SummaryItem icon="✦" label="Giải thưởng / ghi chú" value={match.notes} /> : null}
          </section>
        ) : (
          <section className="rounded-[28px] border border-black/[.07] bg-white p-5 shadow-[0_14px_35px_rgba(31,25,20,.07)]">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-black/35">Các lựa chọn</p>
            {[match.poll_option_one, match.poll_option_two].map((option, index) => (
              <div className="mt-2 flex items-center gap-3 rounded-2xl border border-black/[.07] bg-[#faf9f6] p-4" key={option}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9e1ff] text-sm font-black text-[#5e46ae]">{index + 1}</span>
                <span className="font-extrabold">{option}</span>
              </div>
            ))}
          </section>
        )}

        <section className="mt-5 rounded-[24px] bg-[#171716] p-5 text-white">
          <p className="text-base font-extrabold">Phần tham gia đang được hoàn thiện</p>
          <p className="mt-2 text-sm leading-6 text-white/55">
            Đây là trang tóm tắt đầu tiên. Gửi link này vào nhóm chat để mọi người mở đúng kèo.
          </p>
          <div className="mt-4"><ShareMatchButton title={match.title} wide /></div>
        </section>
      </div>
    </main>
  );
}
