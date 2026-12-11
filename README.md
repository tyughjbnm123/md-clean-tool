# Markdown 格式清理

貼上 Markdown，清掉所見即所得編輯器留下的多餘格式（&nbsp;、多餘的 `<br />`、空的粗體、外露的 `**`、多餘跳脫字元、重疊清單符號等）。全部在瀏覽器內處理，不會上傳內容，也不需要連外網。

- `index.html`：使用者版，左邊貼原始資料、右邊即時顯示清理結果。
- `admin/index.html`：後端版，可開關 18 條規則、看處理次數與前後對照；輸入格式可切換 HTML（依規則表把編號轉標題、合併相鄰粗體、表格內換行轉 `<br />`，`lib/html2md.js`）。
- `lib/`：Vditor 3.10.9 的 Lute 渲染引擎與樣式（MIT 授權，見 `lib/LICENSE-vditor.txt`），本機載入。

## 轉換紀錄（選用）

按「儲存」時，會把時間、版本（user／admin）、原始內容、清理後內容與各規則處理次數記到 Firebase Firestore 的 `logs` 集合。`config.js` 的 `projectId`、`apiKey` 留空時不記錄；送不出去時直接略過，不影響工具使用。Firestore 規則見 `firestore.rules`（只能新增，不能讀取）。
