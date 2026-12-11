// 轉換紀錄設定（Firebase Firestore）。projectId 或 apiKey 空白時不記錄。
// Firebase 網頁版的 apiKey 本來就會出現在網頁裡，不是密碼；權限由 Firestore 規則控管（只能新增、不能讀取）。
window.MDCLEAN_LOG = {
  projectId: 'md-clean-tool',
  apiKey: 'AIzaSyDJQfGeC2ySe-HMC0Z5r-vn0feXAr_2XRo',
  collection: 'logs'
};
