# id-photo-crop 素材與授權

起始程式、通用翻譯與工具來自本機 `webapp-kit`，包含既有 MIT 授權的共用部分，保留原聲明。使用系統字型，零外部 CDN 資源、零外部圖片、零第三方 ML/ONNX 模型。TaiOne 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| App 圖示 (`icons/app-180.png`, `app-192.png`, `app-512.png`) 由 `tools/icons.mjs` 程式生成 | TaiOne / MIT License | 允許修改與再散布，須保留著作權與授權聲明 | `LICENSE`、`tools/icons.mjs`（2026-12-25） |
| 內建示範人像（`image-ops.js` 的 `createSamplePortrait()` 純 Canvas 幾何繪製） | TaiOne / MIT License | 允許修改與再散布，無真人肖像權疑慮 | `image-ops.js`（2026-12-25） |
| 各國證件照規格數值（`specs.js` 依據公開政府護照/簽證尺寸整理：台灣外交部 35×45mm、美國國務院 2×2 in、日本外務省 45×45mm、申根 35×45mm） | 公開尺寸規範（無著作權） | 建議使用者送件前仍核對最新官方要求 | `specs.js`、`README.md`（2026-12-25） |
| JFIF 300 DPI metadata 寫入函式（`image-ops.js` 原創） | TaiOne / MIT License | 允許修改與再散布 | `image-ops.js`（2026-12-25） |

## 歷史版本

每次封存核對原版 LICENSE、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑 `/id-photo-crop/` 與標題 `id-photo-crop`，排除網址參數、操作、照片、檔名與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。公開說明見 README，下載版不啟用。
