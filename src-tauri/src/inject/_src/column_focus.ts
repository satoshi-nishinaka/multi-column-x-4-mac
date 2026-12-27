// src-tauri/src/inject/_src/column_focus.ts
// macOS のカラムの X ページがフォーカスを得たことを Rust に知らせる（未読バッジを消すため）。
// Windows / Linux は OS 側のフォーカスイベントで同じ通知を出すので、ここでは何もしない（二重通知の防止）。
// カラム ID は送らない。Rust が呼び出し元の WebView から自分で引く。
const REPORT_COLUMN_FOCUS = "report_column_focus";

(function () {
  // Rust が macOS のときだけ window.__mcxIsMac = true を埋め込む
  if (window.__mcxIsMac !== true) return;
  // キャプチャしない。要素のフォーカスは window へキャプチャ段階で届くが、
  // 非キャプチャなら window 自体のフォーカスだけが届く。念のため要素・文書が対象のものも除く
  // （jsdom では e.target === window が成り立たないため、Node かどうかで判定する）
  window.addEventListener("focus", function (e: Event) {
    if (e.target instanceof Node) return;
    const invoke = window.__TAURI__?.core?.invoke ?? window.__TAURI__?.invoke;
    if (invoke) {
      invoke(REPORT_COLUMN_FOCUS).catch(function () {});
    }
  });
})();
