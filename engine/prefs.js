// u起分帳_前端重製 — 外觀偏好（本機保存，不跨裝置）

const KEY = "uqsz2:prefs:v1";

export const DEFAULT_PREFS = Object.freeze({
  style: "clean",
  palette: "green",
  mode: "light",
  font: "normal"
});

export const STYLE_CATEGORIES = [
  { id: "default", label: "預設" },
  { id: "animal", label: "動物" },
  { id: "scene", label: "景色" }
];

export const STYLE_OPTIONS = [
  { category: "default", id: "clean", label: "清爽簡約", caption: "白底・細線", bg: "#ffffff", accent: "#2f6b4f" , palette: "green" },
  { category: "default", id: "life", label: "日系生活", caption: "暖米・圓潤", bg: "#faf6ee", accent: "#c96a12" , palette: "orange" },
  { category: "default", id: "tech", label: "科技深色", caption: "冷灰・緊湊", bg: "#eef1f6", accent: "#2563eb" , palette: "blue" },
  { category: "default", id: "bright", label: "亮綠友善", caption: "亮綠・大圓角", bg: "#f2f9e8", accent: "#5da423" , palette: "lime" },
  { category: "default", id: "warm", label: "暖白專注", caption: "暖白・紅色", bg: "#fffaf5", accent: "#d64541" , palette: "red" },
  { category: "default", id: "minimal", label: "溫暖極簡", caption: "手帳・紙感", bg: "#f3ead8", accent: "#8a6d3b" , palette: "ink" },
,
  { category: "animal", id: "cat", icon: "🐾", label: "貓貓", caption: "粉色・肉球", bg: "#fff0f4", accent: "#e56b8c", palette: "cat" },
  { category: "animal", id: "dog", icon: "🦴", label: "狗狗", caption: "奶茶・骨頭", bg: "#f7efe4", accent: "#a9744f", palette: "dog" },
  { category: "animal", id: "rabbit", icon: "🥕", label: "兔兔", caption: "薰衣草・蘿蔔", bg: "#f3eefc", accent: "#9b7ed9", palette: "rabbit" },
  { category: "scene", id: "sea", icon: "🌊", label: "海邊", caption: "海水・浪花", bg: "#e6f6f6", accent: "#0e9594", palette: "sea" },
  { category: "scene", id: "sky", icon: "☁️", label: "天空", caption: "晴空・白雲", bg: "#eaf4fd", accent: "#3a9ad9", palette: "azure" },
  { category: "scene", id: "mountain", icon: "⛰️", label: "山色", caption: "山林・松綠", bg: "#edf4ec", accent: "#4a7c59", palette: "pine" }
];

export const PALETTE_OPTIONS = [
  { id: "green", label: "奶油白＋深綠", color: "#2f6b4f" },
  { id: "blue", label: "白色＋藍色", color: "#2563eb" },
  { id: "orange", label: "米白＋橘色", color: "#c96a12" },
  { id: "purple", label: "黑灰＋紫色", color: "#6d4bc4" },
  { id: "lime", label: "亮綠＋萊姆綠", color: "#5da423" },
  { id: "red", label: "暖白＋紅色", color: "#d64541" },
  { id: "ink", label: "紙色＋棕金", color: "#8a6d3b" },
  { id: "cat", icon: "🐾", label: "粉白＋貓粉", color: "#e56b8c" },
  { id: "dog", icon: "🦴", label: "奶茶＋可可", color: "#a9744f" },
  { id: "rabbit", icon: "🥕", label: "薰衣草＋紫", color: "#9b7ed9" },
  { id: "sea", icon: "🌊", label: "海水＋青綠", color: "#0e9594" },
  { id: "azure", label: "晴空＋天藍", color: "#3a9ad9" },
  { id: "pine", label: "山林＋松綠", color: "#4a7c59" }
];

export const MODE_OPTIONS = [
  { id: "light", label: "淺色" },
  { id: "dark", label: "深色" },
  { id: "system", label: "跟隨系統" }
];

export const FONT_OPTIONS = [
  { id: "normal", label: "標準" },
  { id: "large", label: "大字" }
];

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_PREFS, ...parsed };
    if (!STYLE_OPTIONS.some((x) => x.id === merged.style)) merged.style = DEFAULT_PREFS.style;
    if (!PALETTE_OPTIONS.some((x) => x.id === merged.palette)) merged.palette = DEFAULT_PREFS.palette;
    return merged;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch (error) {
    console.warn("[uqsz2] 無法保存外觀偏好", error);
  }
}

export function applyPrefs(prefs) {
  const root = document.documentElement;
  root.dataset.style = prefs.style;
  root.dataset.palette = prefs.palette;
  root.dataset.mode = prefs.mode;
  root.dataset.font = prefs.font;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const dark =
      prefs.mode === "dark" ||
      (prefs.mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    meta.setAttribute("content", dark ? "#101512" : "#f4f6f3");
  }
}
