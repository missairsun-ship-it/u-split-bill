# u 起分帳｜前端 V1 任務交接清單（給 OpenCode 使用）

- 專案路徑：`C:\Users\USER\Desktop\agent\u起分帳_前端重製`
- 版本基準：`0.1.0-rebuild`（原生 HTML / CSS / ES Modules，無建置工具、無第三方套件）
- 規格來源：Notion「u 起分帳 v1｜整體系統架構整理稿（獨立版）」→「🎨 前端｜介面設計與 PWA」
- 更新日期：2026-12-19

## 全域守則（每個任務都必須遵守）

1. **最小範圍修改**：一次只做指定的一個任務，不要順手重構無關檔案。
2. **保留既有資料**：本機 `localStorage` 命名空間 `uqsz2:` 升級欄位時採向前相容補值，**不可清空既有使用者資料**。
3. **繁體中文介面**：所有 UI 文案、驗證訊息、空狀態提示、註解維持繁體中文。
4. **觸控友善**：手機 360 / 390 寬度的可見互動元件高度維持 `>= 44px`，無水平溢出。
5. **刻意延後（本輪不要實作）**：
   - 不要真的串接 Google Sheets / GAS 正式網址。
   - 不要實作 IndexedDB 離線記帳佇列（V1 首發不支援離線記帳）。
   - 不要實作正式權限驗證、邀請碼安全控管、管理權接管投票（由未來 GAS 實作）。
6. **每次任務完成必跑驗證**：
   - `node --test tests/unit/model.test.mjs`
   - `node tools/e2e.mjs`（需先啟動 `node tools/serve.mjs`）
   - 若有修改 UI／CSS，加跑 `node tools/shoot.mjs`
7. **回報格式**：完成後請列出修改的檔案、實際變更重點、測試結果，並把本檔對應任務的 `[ ]` 改為 `[x]`（未實測項目不可勾選）。

---

## [x] 任務 1：支出「最後修改者」顯示與資料欄位

**影響檔案**：`gateway/stub.js`、`screens/expense.js`、`screens/ledger.js`、`screens/trip.js`、`tests/unit/model.test.mjs`、`tests/e2e.html`

**需求**：
1. 在支出資料結構補上 `updatedByMemberId` 與 `updatedAt`。
   - 載入舊示範資料或既有 `localStorage` 資料時，若缺少欄位，預設補上付款人 `memberId`（`payments?.[0]?.memberId`）與 `createdAt`，不可清空使用者資料。
2. 在 `screens/expense.js` 新增與編輯支出儲存時，寫入目前操作者的 `memberId` 與當前 ISO 時間。
   - 目前尚無登入身分，先使用該旅程 `owner` 或第一個未退出成員，並加上註解 `// TODO: 接入真實登入身分`。
3. 在 `screens/ledger.js` 每筆支出列、以及 `screens/trip.js` 最近支出列，顯示「最後修改：{暱稱}」。
   - 透過 `updatedByMemberId` 反查 `members` 取得暱稱，不可直接存死暱稱。
   - 找不到對應成員時顯示「已離開旅伴」或「—」。
4. 補上對應測試並執行：
   - `node --test tests/unit/model.test.mjs`
   - `node tools/e2e.mjs`

**驗收標準**：
- 新增與編輯支出後，`updatedByMemberId`、`updatedAt` 正確更新，記帳清單與總覽最近支出皆看得到「最後修改：{暱稱}」。
- 既有單元測試與 E2E 全數通過，Console 0 錯誤。

---

## [ ] 任務 2：抽離 API Adapter 與同步狀態 UI（不接真 GAS）

**影響檔案**：`gateway/api.js`（新增）、`gateway/stub.js`、`engine/store.js`、`widgets/chrome.js`、`start.js`、`theme/chrome.css`

**需求**：
1. 新增 `gateway/api.js`，定義標準非同步介面：`listTrips`、`getTripSnapshot`、`createTrip`、`joinTrip`、`upsertExpense`、`cancelExpense`、`upsertSpot`、`deleteSpot`、`upsertLeg`、`deleteLeg`、`upsertMember`。
   - 目前預設由 `gateway/stub.js` 實作本機示範版本，保留原本 `localStorage` 操作完全正常。
2. 預留 GAS 請求封裝函式（**未設定 URL 時不發任何網路請求**）：
   - 使用 `POST`，`headers: { "Content-Type": "text/plain;charset=utf-8" }`，`redirect: "follow"`。
   - 所有寫入請求自動帶入 `requestId`（優先使用 `crypto.randomUUID()`）與 `expectedVersion`。
   - 回傳統一格式 `{ ok, data, error: { code, message } }`。
3. 在 `topbar` 右側新增「同步狀態」顯示（`本機示範`／`同步中`／`離線`／`已同步`）與「手動同步」按鈕。
   - 預留每 `120000ms`（2 分鐘）輪詢計時器，**僅在頁面可見且已設定 GAS URL 時啟動**。
4. 離線偵測：監聽 `online` / `offline` 事件，離線時顯示明確提示橫幅。
   - **不要**實作 IndexedDB 或離線寫入佇列。
5. 驗證：跑 `node --test tests/unit/model.test.mjs`、`node tools/e2e.mjs` 與 `node tools/shoot.mjs`。

**驗收標準**：
- 未設定 GAS URL 時行為與原本示範模式一致、無多餘網路錯誤。
- 360 / 390 / 768 / 1280 寬度無水平溢出，新增的手動同步按鈕觸控高度 `>= 44px`。

---

## [ ] 任務 3：第一階段 PWA 支援（僅前端資源快取，不含離線記帳）

**影響檔案**：`manifest.webmanifest`（新增）、`sw.js`（新增）、`icons/`（新增或由現有 `favicon.svg` 轉出 PNG）、`index.html`、`start.js`

**需求**：
1. 新增 `manifest.webmanifest`：
   - `name`: `"u 起分帳"`、`short_name`: `"u起分帳"`、`display`: `"standalone"`、`start_url`: `"./index.html"`。
   - `theme_color` 與預設主題色一致。
   - `icons` 含 `192x192` 與 `512x512`。
2. 在 `index.html` 補齊 `manifest`、`theme-color`、`apple-touch-icon` 等 meta 標籤。
3. 新增 `sw.js`：
   - 只快取靜態資源（HTML、CSS、JS、SVG/圖示），使用版本號命名快取（例如 `uqsz2-shell-v1`），`activate` 時清除舊版快取。
   - HTML 採 network-first（避免舊版 HTML 卡死更新）；靜態資源採 stale-while-revalidate。
   - 對任何非 `GET` 請求或外部 API URL 直接略過，**不快取 API 回應**。
4. 在 `start.js` 註冊 Service Worker（僅在 `http` / `https` / `localhost` 環境註冊，失敗不影響 App 啟動）。
5. 驗證：`node tools/serve.mjs` 啟動後確認 `manifest.webmanifest` 可讀、`sw.js` 可註冊、Console 0 錯誤，並重跑 `node tools/e2e.mjs`。

**驗收標準**：
- 不影響既有更新與路由，無快取卡死問題，測試全數通過。

---

## [ ] 任務 4：金額計算層 BigInt 純整數規格評估與對齊

**影響檔案**：`model/money.js`、`model/split.js`、`model/expense.js`、`model/settle.js`、`tests/unit/model.test.mjs`

**需求**：
1. 先盤點目前所有使用 `Number` / `Math.round` 進行金額運算與分攤的地方，並簡短列出評估結果。
2. 在**不破壞既有畫面顯示**的前提下，將 `model/money.js` 的核心運算與最大餘數法 `allocate` 改寫為支援 `BigInt` 的純整數運算（JPY 以 0.1 日圓「角」為最小整數單位；TWD 以整數元為單位）。
3. 保留十進位整數字串轉換輔助函式（例如 `toChiString` / `fromChiString`），方便未來與 GAS 以字串傳輸避免精度遺失。
4. 補齊 BigInt 邊界單元測試（大金額、除不盡尾差、回饋扣除、零和核對）。
5. 執行 `node --test tests/unit/model.test.mjs` 與 `node tools/e2e.mjs`。

**驗收標準**：
- 所有分攤結果加總嚴格等於總額（零和無 1 元誤差）。
- 既有畫面與 E2E 測試全數通過。

---

## [ ] 任務 5：前端 V1 收尾檢查與跨裝置驗收

**影響檔案**：`screens/trip.js`、`screens/settle.js`、`screens/expense.js`、`README.md`

**需求**：
1. 檢查 `screens/settle.js` 的還款方案與分類占比、`screens/trip.js` 的個人花費／共同支出／各付各的／未結清指標，確認數字與計算模型一致且不出現 `NaN` 或 `undefined`。
2. 確認旅伴退出期間的提示文字清楚（目前為原型重算模式，標註正式版以 GAS 分攤快照為準）。
3. 確認右上角操作入口、編輯／刪除確認視窗、空狀態提示、表單驗證訊息皆為繁體中文且觸控高度 `>= 44px`。
4. 完整重跑：
   - `node --test tests/unit/model.test.mjs`
   - `node tools/e2e.mjs`
   - `node tools/shoot.mjs`
5. 更新 `README.md` 的最新測試數據與變更紀錄（**不要刪除既有說明**）。

**驗收標準**：
- 單元測試、E2E、360 / 390 / 768 / 1280 版面量測全數通過，無水平溢出、無 Console 錯誤。
