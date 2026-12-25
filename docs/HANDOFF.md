# 專案交接（id-photo-crop）

## 目標與使用情境
- 專案名稱：`id-photo-crop`（英文：`ID Photo Crop`／繁中：`證件照裁切`）
- 核心價值：讓使用者在手機或電腦瀏覽器內 100% 本地完成各國證件照精準裁切、頭部比例對齊、光線色溫微調、輕量素牆去背（白／藍／紅），並一鍵匯出 **真實 300 DPI 的 4×6 吋沖洗排版圖**（超商印約 6 元省數百元）或單張線上申辦 JPG。
- 裝置優先：全裝置工具（行動裝置優先，並完整支援滑鼠、滾輪、拖放與鍵盤微調之桌面工作台）。

## 使用者已確認的偏好、專案例外及原因
- 本次為 **全權授權一條龍首發（`v001 · Beta`）**：完成從零實作、自動化驗收、Git 提交、GitHub 公開儲存庫建立、Pages 部署、Local 與公開清單同步。
- **嚴禁載入 40MB+ 重型 ONNX 模型**：採純 Canvas 邊緣連通 BFS flood-fill + 平滑羽化 + 滴管取色（工作畫布最長邊上限 1000px），手機不 OOM、完全離線可用。
- **R053 分享按鈕位置**：屬純個人即時工具，分享按鈕放在「？」說明頁頂端（`#shareTool`），不佔主畫面空間。
- **R042 作者署名**：頁首顯示純文字不可點擊之 `v001 · Beta by TaiOne`；「？」底部放 `查看 TaiOne 的其他應用程式 ↗` 連回 `https://peterkuo.github.io/webApps/`。
- **Beta 期語系範圍**：完整深度翻譯繁體中文（`zh-TW`）與英文（`en`）；其餘 16 語系保留共用框架與標題在地化，功能字串暫用英文備援（轉正前補齊）；`tools/directory-names.json` 已填妥全部 18 語系名稱。

## 檔案分工、資料保存、版本與快取機制
- `index.html`：語意化雙欄工作台（桌機並排、手機分段輕分頁），含 Open Graph、「？」說明頁。
- `style.css`：無印低彩度設計系統（`#f4f2eb` / `#fffef9` / `#245e4b`）、Design Tokens、RWD 390×844 與 1280×800、無水平溢位。
- `specs.js`：6 種標準證件照 mm/px/頭高規格定義 + 4×6 吋（1200×1800 / 1800×1200 @ 300 DPI）最優自動排版演算法。
- `image-ops.js`：純 Canvas 示範人像生成、邊界色中位數取樣、輕量 flood-fill 背景替換、非破壞性調光色溫、4×6 排版繪製與 JFIF 300 DPI metadata 寫入。
- `app.js`：互動狀態機（Pointer 拖曳 / 雙指縮放 / 滾輪 / 鍵盤微移 / 拖放 / 剪貼簿貼圖 / 滴管取色 / 300 DPI JPG 下載）、安全 `localStorage`（`schemaVersion: 1`）與全域錯誤逃生橫幅。
- `locales.js`：18 語系框架（`en` 與 `zh-TW` 深度翻譯）+ 嚴格首選語言偵測邏輯。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `version.js`：沿用 `webapp-kit` 雙軌快取（瀏覽器自動查版、主畫面手動更新）、離線單檔固定版本、歷史版本按需載入、GoatCounter `/id-photo-crop/`。
- **資料保存**：僅保存 `id-photo-crop.language` 與 `id-photo-crop.prefs`（規格/參考線/裁切線/間距）；**照片絕不寫入 `localStorage` 或上傳網路**。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產生 `offline.html`（內聯 CSS/JS 與 LICENSE；保留 R042 連回公開清單之原生連結，無任何 `src=` 或外部資源載入）。
- 示範人像與 App 圖示皆為程式原創繪製，詳見 [RIGHTS.md](RIGHTS.md)。授權為 MIT（© 2026 TaiOne）。

## 本次更新的通用偏好與範本同步狀態
- 已從 `webapp-kit` 範本建立並保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 快照。
- 差異調整：`tools/verify.mjs` 擴充規格與 JFIF 300 DPI 單元測試，並配合 R042 允許 `offline.html` 內唯一外連 `https://peterkuo.github.io/webApps/`；`style.css` 採雙欄工作台與手機輕分頁。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **GitHub 公開目錄 `webApps`**：已新增為第 67 項（`app66` / `summary66`、`data-version-file data-beta`、`writingTools` 分類、18 語系名稱與簡介、搜尋詞、雙語 `about/id-photo-crop/` 與 `about/zh-tw/id-photo-crop/` 介紹頁、`sitemap.xml`），`node --test tools/verify.mjs` **36/36 PASS**，並已透過 `node tools/publish.mjs` 發布為 **`v128`**（commit `c9f4e18bc41927a0e3d2cb2321fc6fd306a40364`）。`sitemap-sync` 因本機目前無法連線 `peterkuo.github.io`，留待網路通暢後於 `webApps` 補跑確認。
- **Local 測試清單（`catalog.local` / `webApps.html`）**：嘗試執行 `catalog.mjs --add id-photo-crop "ID Photo Crop"` 時，共用 `@catalog` 鎖（id `930`，`node 40676` 自 `2026-12-25T03:09:06Z` 持有）尚忙未釋放；依 `LOCKING.md` 不強刪他人鎖，待該程序釋放後補跑 `node tools/catalog.mjs --add id-photo-crop "ID Photo Crop"` 與 `--refresh`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node tools/publish.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- Repo：`https://github.com/peterkuo/id-photo-crop`（公開）
- 分支：`main`（HEAD 與 `origin/main` 皆為 `d6ea8dc479ce264f9319aed9b1efa411a76f99bd`；Pages 來源：`main` 根目錄 `/`；註：因當前 `gh` token 無 `workflow` scope，已移除 `.github/workflows/verify.yml`，改採本機驗證後部署靜態 Pages）
- 正式網址：`https://peterkuo.github.io/id-photo-crop/`
- Pages 官方部署狀態：API 確認 `builds/latest` 為 `status: "built"`、`deployments/8835710822/statuses` 為 `state: "success"`（`https_enforced: true`）。

## 如何查核線上版本與本機待發布內容
- 正式站 `https://peterkuo.github.io/id-photo-crop/version.js` 比對 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`。

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點：`https://taione.goatcounter.com/count?p=/id-photo-crop/&t=id-photo-crop&rnd=...`（模擬測試確認僅正式站連線、非 iframe 送出一次，排除本機/離線/下載檔/私人參數）。後台入帳尚待真實訪客瀏覽確認。
- Google Search Console：尚未申請（待作者按需設定）。

## 已測項目與結果、實機待測項目
- **靜態與單元測試（`node --test tools/verify.mjs`）**：**19/19 PASS**（含 18 語系鍵值與首選偵測、離線單檔完整授權與 R042 連結檢查、無重複 `id`、無根路徑、6 國規格與排版張數、JFIF 300 DPI metadata、SW 雙軌更新隔離、GoatCounter 隱私隔離、歷史歸檔防呆）。
- **JS 語法檢查（`node --check`）**：全部 9 支 `.js` 檔通過。
- **無頭瀏覽器 E2E（Playwright Edge Chromium）**：桌面 `1280×800`（水平溢位 `0`）與手機 `390×844`（水平溢位 `0`、首屏主 CTA 可見）全過、`0` console.error / pageerror / 失敗請求；驗證切換 6 規格（含美簽 `2×2"` 自動切 `0 mm` 排滿 6 張）、純 Canvas 藍底替換實像素 `[67,142,219]`、亮度色溫調整與重設、`4×6` 預覽畫布 `1800×1200`、實際下載 `.jpg` 含 **JFIF 300 DPI** header（`214 KB`）、真實圖檔上傳隱藏示範標記、`localStorage` 重整還原、「？」說明頁 R053 分享鍵與 R042 底部連結。
- **視覺檢視**：確認桌面裁切/4×6 藍底 8 張排版與手機直向排版清晰、無截字、無重疊，示範人像頭部精準對齊綠色參考框。
- **未驗證／待實機項目**：本機網路層目前連 `peterkuo.github.io` 逾時（IPv4/IPv6），尚未從本機抓取正式站 HTTP 本文驗證；待作者以 iPhone Safari / Android Chrome 實機測試觸控拖曳、雙指縮放、主畫面安裝與超商 ibon/FamiPort 實體印製效果。

## 已知限制與下一步
- 純色背景替換適合素面牆面；複雜雜亂背景建議改用自然光素牆拍攝。
- 美簽 2×2 吋 6 張排法外緣幾乎貼邊，超商機台可能裁切 1–2%。
- Local `catalog.local` 待 `@catalog` 鎖（id 930）釋放後補登；`webApps` `sitemap-sync` 待本機可連 `github.io` 後補驗。
- 下一步（作者試玩微調後）：視回饋調整比例框/操作細節、補齊其餘 16 語系功能深度翻譯，移除 `Beta` 標記轉正發布 `v002`。
