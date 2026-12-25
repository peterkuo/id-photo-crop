# id-photo-crop 專案規則

此為獨立的 GitHub Pages Web App（`https://peterkuo.github.io/id-photo-crop/`）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案例外與授權界線優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區。
- 寫入前先從 `webapp-kit` 取得專案鎖（`node tools/lock.mjs acquire id-photo-crop ...`），發布並同步公開目錄時一次取得 `id-photo-crop,webApps`。
- 交付內容變更時，第一次預覽前先執行 `node tools/prepare-preview.mjs`，再跑 `node --test tools/verify.mjs` 並做無頭瀏覽器煙霧測試（桌面 `1280×800` 與手機 `390×844`）。
- 正式發布由 `node tools/publish.mjs`（或共用入口 `publish-app.mjs`）執行，沿用已預覽版號，不重複加號。

## 本專案特有需求

- **80/20 純淨核心**：專注各國證件照標準尺寸精準裁切（台灣 2 吋大頭 35×45mm、2 吋半身 42×47mm、1 吋 28×35mm、美簽 2×2 吋、日簽 45×45mm、申根 35×45mm）＋頭部比例參考線＋亮度/對比/色溫微調＋一鍵生成 300 DPI 4×6 吋沖洗排版 JPG。
- **零重型模型原則**：背景替換只採用輕量純 Canvas 邊緣連通色差算法（工作畫布上限 1000px，零 ONNX/ML 模型下載），確保手機絕不 OOM 且 `offline.html` 完全離線可用。
- **隱私底線**：使用者照片 100% 留於瀏覽器記憶體，絕不上傳、絕不寫入 `localStorage`、絕不進入統計參數。
- **R053 分享歸類**：屬純個人即時工具，分享按鈕置於「？」說明頁頂端顯眼處（`#shareTool`），主畫面維持極簡。
- **Beta 標記（`v001 · Beta`）**：`version.js` 維持嚴格格式 `const RELEASE = 'v001';`，頁首獨立顯示 `· Beta` 與純文字 `by TaiOne`（不寫入 `version.js`）。轉正時再拿掉 `Beta` 並補齊其餘 16 語系深度功能翻譯。
