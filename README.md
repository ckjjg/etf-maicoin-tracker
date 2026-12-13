# ETF 30天最低價 & MaiCoin (MAX) 行情追蹤

將 Python `yfinance` 腳本改寫為可直接部署於 **Vercel** 的響應式網頁應用，針對 **Mac（桌面瀏覽器）** 與 **iPhone（Safari / 加入主畫面 PWA）** 最佳化。

## 功能特色

- **ETF / 股票最近 30 天最低價**（另支援切換 14 / 30 / 60 / 90 天）
  - 預設載入原腳本 11 檔台股與美股 ETF（`00692.TW`、`00771.TW`、`00736.TW`、`0055.TW`、`00751B.TWO`、`VTI`、`VXUS`、`BND`、`FLJP`、`IXJ`、`REET`）
  - 顯示最新價格、當日漲跌幅、期間最低價與發生日期、距低點百分比（低點距離熱度標示）、區間位置條與走勢折線圖
- **即時搜尋、新增與刪除股票**
  - 支援以中文名稱（如「台積電」、「高股息」、「美債」）或代號（如 `0050`、`00919`、`VOO`、`NVDA`）搜尋並一鍵加入
  - 支援刪除標的與即時「復原」提示、本地自動儲存（`localStorage`）、匯出 CSV 與重設預設清單
- **MaiCoin (MAX) BTC/TWD & ETH/TWD 即時資訊**
  - 透過 MAX Public API v3（免 API Key）即時取得成交價、24H 漲跌幅、24H 高低點、委買／委賣、24H 成交額、30 天最低價與 30 日走勢，每 30 秒自動更新
- **Mac & iPhone 專屬體驗**
  - 桌面版表格檢視＋快捷鍵 `/` 搜尋；手機版卡片檢視＋安全區域適配＋防止 iOS 輸入框自動放大
  - 支援「紅漲綠跌（台股）」與「綠漲紅跌（美股）」一鍵切換，以及深／淺色主題切換

## 本地啟動與測試

需求：Node.js 20+（無需安裝任何第三方套件）

```bash
npm run dev
# 開啟 http://localhost:3000

npm test
```

## 部署到 Vercel

### 方法一：使用 Vercel CLI（最快）

```bash
npx vercel
# 依指示登入並確認專案設定，部署正式版請執行：
npx vercel --prod
```

### 方法二：透過 GitHub 匯入 Vercel

1. 將本資料夾推送至你的 GitHub 儲存庫。
2. 前往 [vercel.com/new](https://vercel.com/new) 匯入該儲存庫。
3. Framework Preset 保持 **Other**，直接點擊 **Deploy** 即可（`vercel.json` 已自動設定好靜態網頁與 `/api/*` Serverless Functions）。

### 在 iPhone 上像 App 一樣使用

使用 iPhone Safari 開啟部署後的網址 → 點擊底部「分享」圖示 → 選擇「加入主畫面」。
