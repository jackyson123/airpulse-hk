import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://airpulse-hk.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AirPulse HK｜香港空氣・紫外線・戶外健康實況通",
  description:
    "即時香港 18 個環保署空氣質素監測站的 AQHI、24 小時走勢、天文台紫外線與氣溫濕度，加上路邊對比、互動地圖及三種人群的健康建議。",
  keywords: ["香港", "AQHI", "空氣質素", "紫外線", "UV", "環保署", "天文台", "AirPulse"],
  openGraph: {
    title: "AirPulse HK｜香港空氣・紫外線・戶外健康實況通",
    description:
      "18 個監測站即時 AQHI、24 小時走勢、路邊污染對比、互動地圖與戶外健康建議。",
    url: siteUrl,
    siteName: "AirPulse HK",
    locale: "zh_HK",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AirPulse HK",
    description: "香港空氣、紫外線與戶外健康實況通",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7fbf9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
