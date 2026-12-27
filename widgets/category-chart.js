// u起分帳 — 分類占比圖（長條／圓餅切換，總覽與結算共用）

import { html } from "../shared/markup.js";
import { fmtTwd, pct } from "../shared/pretty.js";
import { CATEGORY_ICON, CATEGORY_LABEL } from "../model/expense.js";

export const PIE_COLORS = ["#e56b8c", "#3a9ad9", "#5da423", "#f2a93b", "#9b7ed9", "#0e9594", "#d64541", "#8a6d3b"];

export function chartToggle(mode) {
  return html`
    <div class="chart-toggle">
      <button class="chart-btn ${mode === "bar" ? "on" : ""}" data-act="chart" data-mode="bar">長條</button>
      <button class="chart-btn ${mode === "pie" ? "on" : ""}" data-act="chart" data-mode="pie">圓餅圖</button>
    </div>`;
}

export function categoryChart(categories, totalTwd, mode, limit = 0) {
  let entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return html`<p class="small muted">尚無支出資料。</p>`;
  if (limit > 0) entries = entries.slice(0, limit);

  if (mode === "pie") {
    let acc = 0;
    const slices = entries.map(([, value], i) => {
      const share = totalTwd ? (value / totalTwd) * 100 : 0;
      const start = acc;
      acc += share;
      return { color: PIE_COLORS[i % PIE_COLORS.length], start, end: acc, share };
    });
    const stops = slices.map((s) => `${s.color} ${s.start}% ${s.end}%`).join(", ");
    const labels = slices.map((s) => {
      if (s.share < 8) return "";
      const mid = ((s.start + s.end) / 2 / 100) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(mid) * 32;
      const y = 50 + Math.sin(mid) * 32;
      return html`<span class="pie-label" style="left:${x}%;top:${y}%">${Math.round(s.share)}%</span>`;
    });
    return html`
      <div class="pie-wrap">
        <div class="pie-chart" style="background:conic-gradient(${stops})" role="img" aria-label="支出分類圓餅圖">${labels}</div>
      </div>
      ${entries.map(([key, value], i) => html`
        <div class="cat-row">
          <div class="cat-top">
            <span><i class="pie-dot" style="background:${PIE_COLORS[i % PIE_COLORS.length]}"></i>${CATEGORY_ICON[key] ?? "📦"} ${CATEGORY_LABEL[key] ?? "其他"}</span>
            <span class="v num">${fmtTwd(value)}</span>
          </div>
        </div>
      `)}`;
  }

  return entries.map(([key, value]) => html`
    <div class="cat-row">
      <div class="cat-top">
        <span>${CATEGORY_ICON[key] ?? "📦"} ${CATEGORY_LABEL[key] ?? "其他"}</span>
        <span class="v num">${fmtTwd(value)}</span>
        <span class="pct num">${pct(value, totalTwd)}%</span>
      </div>
      <div class="bar"><i style="width:${pct(value, totalTwd)}%"></i></div>
    </div>
  `);
}
