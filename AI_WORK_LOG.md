# AI 工作紀錄

## 2026-12-15

- **工作日期**：2026-12-15
- **專案名稱**：router_web（路由器管理後台改版）
- **需求與工作目的**：把「路由器管理後台改版：給 Claude 的試作包」記錄進 repo，作為後台改版用 Claude 試作 UI 的操作指引；並依試作包做出第一版風格方向與儀表板原型。
- **完成項目**：
  - 新增 `docs/router-admin-redesign-claude-kit.md`（工具選擇、資訊架構骨架、三段提示詞、成品檢查表、對老闆的說法）。
  - 新增 `docs/style-direction-graphite.md`：單一風格方向「石墨玻璃」與 design tokens（顏色、間距、圓角、四級字級）。
  - 新增 `router_web_index.html`：儀表板第一版，參考現況 GT-BN98 Pro 後台功能與 `router_web_pic/pic` 參考圖。
- **UE Flow 與互動原型成果**：儀表板 HTML 原型，1440×900 一屏內含狀態列（連線狀態、WAN IP、運行時間、韌體）、6 個 KPI（下載／上傳／裝置／CPU／記憶體／延遲）、每秒更新的即時流量圖、WAN 資訊、Wi-Fi 各頻段狀態與訪客網路開關、流量最高裝置、有線連接埠、AiMesh 節點；導覽分「常用／設定」兩層，危險操作（重新啟動、回復原廠）獨立於側欄底部並有確認對話框，回復原廠需輸入 RESET。
- **AI 協助的工作內容**：整理文件、分析現況截圖、制定風格方向與 tokens、撰寫 HTML/CSS/JS 原型、在瀏覽器以 1440×900 驗證版面與對話框互動、提交推送。
- **實際工作時間**：未紀錄
- **傳統作業預估工時**：約 2.5 天（依據：文件整理 0.5 小時；風格方向與 tokens 約 0.5 天；高保真儀表板設計稿約 1 天；可互動 HTML 原型含即時圖表與對話框約 1 天）
- **Issue / Commit / Figma 連結**：https://github.com/timyangasus/router_web
- **完成狀態**：儀表板第一版完成；Wi-Fi 設定頁（提示詞 3）尚未開始
- **Release 狀態**：不適用（原型）

### 同日追加 · 暖橘精簡版

- 依使用者提供的 Agenvolt 截圖精簡首頁，AI 協助重排四項指標、繪製頻寬儀表與流量圖、製作摘要視窗並檢查互動。
- 原型可切換模擬流量區間，點選查看 WAN、Wi-Fi、裝置排行、有線與 AiMesh，系統維護獨立開啟。
- 實際工時未紀錄。傳統作業追加預估 4 小時，依據為版面調整 1 小時、圖表與互動 2 小時、驗證 1 小時。
- 儀表板 v2 完成，未發行。沿用本日專案連結。

## 2026-12-16

- **工作日期**：2026-12-16
- **專案名稱**：router_web（路由器管理後台改版）
- **需求與工作目的**：依 ASUS 標準網頁 guide（DESIGN-asus、COMPONENTS-asus、DESIGN-asus.html）產生 router web 首頁與儀表板，讓後台跟官網設計系統一致。
- **完成項目**：
  - 新增 `asus/asus-ui.css`：把 guide 的顏色、字型、圓角、按鈕、toggle、tab、notification bar、dialog、text field、toast 轉成 CSS。
  - 新增 `asus/shell.js`：兩頁共用的 header、側欄、危險操作區、確認對話框與 toast。
  - 新增 `router_web_asus_home.html`（首頁）與 `router_web_asus_dashboard.html`（儀表板）。
- **UE Flow 與互動原型成果**：首頁含韌體更新通知、網路拓撲與即時速率、快速開關（Wi-Fi、訪客、暫停孩子上網、AiProtection、VPN）、常用功能捷徑、近期事件、Wi-Fi 與安全性摘要。儀表板在 1440×900 一屏內含 6 個 KPI、即時流量圖、系統資源、裝置流量排行（全部／有線／無線切換）、Wi-Fi 頻段、有線連接埠與 WAN。危險操作獨立在側欄底部，經確認對話框，回復原廠需輸入 RESET。
- **AI 協助的工作內容**：閱讀並整理三份 guide、將 tokens 與元件規格轉成 CSS、撰寫兩頁 HTML/JS、用本機伺服器在瀏覽器以 1440×900 檢查版面與互動、修正溢出、提交推送。
- **實際工作時間**：未紀錄
- **傳統作業預估工時**：約 3 天（依據：研讀 guide 並整理 tokens 0.5 天；首頁與儀表板高保真設計各 0.5 天；共用元件 CSS 0.5 天；兩頁可互動 HTML 原型 1 天）
- **Issue / Commit / Figma 連結**：https://github.com/timyangasus/router_web
- **完成狀態**：首頁與儀表板第一版完成；其他頁面尚未開始
- **Release 狀態**：不適用（原型）
