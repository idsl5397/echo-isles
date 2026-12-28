# Echo Isles｜迴音群島

## 預覽
- `npm install`
- `npm run dev`：本機預覽
- `npm run dev:lan`：同一個 Wi-Fi 的手機也能開（用終端機顯示的 Network 網址）
- `npm run share`：打包後分享給同網路的人（埠 4173，只提供成品；公司網域需另開防火牆）
- `npm run build && npm run verify`：用本機 Chrome 自動檢查並截圖到 `shots/`

網址參數：`?time=day|dusk|night` 切換日夜、`?idle=3` 讓 Ella 3 秒就睡著。
iPhone 邊緣填色測試頁：`/ios-test.html`（尚未套用到正式頁）。

## 改內容
文字、連結、場景長度、群島位置與介紹都在 `src/content.ts`。
世界觀原文在 `docs/世界觀設定.md`。

## 素材
- 圖：依角色設定圖，用 Codex（gpt-image）生成。原圖在 `art/source`，去背後在 `art/cut`。
  改圖後執行 `npm run images`。
- 音效：`src/sound.ts` 用 Web Audio 即時合成，沒有外部音檔。
- 字型（SIL OFL）：jf open 粉圓（Huninn）、Noto Sans TC、Fredoka。
