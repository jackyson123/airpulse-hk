# 🌬️ AirPulse HK · 香港空氣・紫外線・戶外健康實況通

即時香港空氣質素健康指數（AQHI）、24 小時走勢、紫外線與戶外健康建議，數據直接來自**環境保護署**及**香港天文台**官方開放數據。

**Live:** <https://airpulse-hk.vercel.app>

![AirPulse HK 桌面版](docs/desktop.png)

## 功能

- **18 個監測站即時 AQHI** — 15 個一般監測站 + 3 個路邊監測站，官方五級顏色（低／中／高／甚高／嚴重）。
- **GPS 最近監測站** — 用 Haversine 距離自動配對最近一般站及路邊站，另可手動揀站；常用站記住喺 `localStorage`。
- **路邊 vs 一般站對比** — 直接睇路邊污染比同區一般站高幾多點、幾多百分比。
- **24 小時 AQHI 走勢** — Recharts 互動曲線，可疊加全港一般站平均或路邊站平均比較。
- **互動香港地圖** — 18 區真實海岸線 SVG，18 個監測站按即時 AQHI 上色，撳地圖即可切換。
- **18 站即時排名** — 由高至低排列，可篩選全部／一般／路邊。
- **三種人群健康建議** — 一般市民、兒童・長者・呼吸敏感人士、戶外跑步・單車，結合 AQHI 同即時紫外線。
- **香港時區、無障礙、無橫向溢出** — 1440×900、980×1400（手機 Chrome 桌面模式）、390×844 全部通過。

## 數據來源

| 資料 | 來源 | 更新 |
| --- | --- | --- |
| 各站即時 AQHI | [環保署 AQHI RSS](https://www.aqhi.gov.hk/epd/ddata/html/out/aqhi_ind_rss_ChT.xml) | 每小時 |
| 過去 24 小時 AQHI | [環保署 24 小時 XML](https://www.aqhi.gov.hk/epd/ddata/html/out/24aqhi_ChT.xml) | 每小時 |
| 紫外線、氣溫、濕度、天氣警告 | [天文台 rhrread](https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc) | 每 10 分鐘至每小時 |

全部喺伺服器端即時抓取及解析（`cache: "no-store"`），冇任何假數據或預設數值。上游其中一個來源故障時，其餘面板照常運作，並會顯示受影響嘅資料類型；如果完全斷線，會退回最近一次成功讀數並標示「資料延遲」。

> 紫外線指數喺夜晚冇讀數（天文台正常行為），介面會顯示「晚間・未有即時讀數」，健康建議改為以 AQHI 為主。

## 技術架構

- **Next.js 15.5**（App Router）+ **React 19** + **TypeScript** + **Tailwind CSS 3**
- **Recharts 2** 24 小時走勢圖；**純 SVG** 香港 18 區地圖（由 GeoJSON 簡化，無外部地圖依賴）
- 伺服器端解析器：`lib/aqhi.ts`（EPD XML）、`lib/hko.ts`（天文台 JSON）、`lib/geo.ts`（Haversine）、`lib/advice.ts`（健康建議引擎）
- API：`GET /api/airpulse`（`force-dynamic`、`no-store`），頁面同樣 `force-dynamic`，確保每次載入都係最新數據
- Vercel Function Region：**`hkg1`（香港）**，見 `vercel.json`

```
app/
  api/airpulse/route.ts   # 即時資料 API
  page.tsx                # 伺服器端載入 + Dashboard
components/               # Hero、定位、對比、走勢、地圖、排名、建議
lib/                      # 資料解析、地理計算、建議、18 區 SVG 路徑
tests/                    # Vitest 單元測試（85 個）
e2e/                      # Playwright 三個視口（27 個）
```

## 開發

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run test         # Vitest（解析器、分類、距離、建議、資料組裝）
npm run build        # production build
npm run test:e2e     # Playwright（1440×900 / 980×1400 / 390×844）
```

## 設計說明

- 顏色依環保署官方五級：低 `#10b981`、中 `#f59e0b`、高 `#ef4444`、甚高 `#8b5cf6`、嚴重 `#9f1239`。
- AQHI 分類：1–3 低、4–6 中、7 高、8–10 甚高、10+ 嚴重（讀數標示 `+` 時一律當嚴重）。
- 監測站座標為該區參考點，用於最近站配對及地圖定位，並非污染物擴散模型。
- 健康建議根據環保署及天文台一般指引整理，**僅供參考，不能取代醫生診斷**。

## 授權

[MIT](LICENSE) © 2026 Jacky Lee

資料版權屬環境保護署及香港天文台所有。
