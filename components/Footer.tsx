import { formatHktDateTime } from "@/lib/format";

export default function Footer({ publishedAt }: { publishedAt: string | null }) {
  return (
    <footer className="mx-auto mt-8 max-w-7xl px-1 pb-6">
      <div className="rounded-3xl border border-emerald-950/[0.06] bg-white/60 px-4 py-4 text-[11px] leading-relaxed text-emerald-950/45 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <p className="font-semibold text-emerald-950/65">AirPulse HK · 香港空氣・紫外線・戶外健康實況通</p>
          <p>環保署資料：{formatHktDateTime(publishedAt)}</p>
          <p className="ml-auto">資料僅供參考，健康問題請諮詢醫生。</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <a
            href="https://www.aqhi.gov.hk/tc.html"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-emerald-700 hover:underline"
          >
            環保署空氣質素健康指數
          </a>
          <a
            href="https://www.hko.gov.hk/tc/index.html"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-emerald-700 hover:underline"
          >
            香港天文台
          </a>
          <a
            href="https://github.com/jackyson123/airpulse-hk"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-emerald-700 hover:underline"
          >
            GitHub 開源（MIT）
          </a>
          <span className="ml-auto">數據每 5 分鐘自動更新 · 伺服器設於香港 hkg1</span>
        </div>
      </div>
    </footer>
  );
}
