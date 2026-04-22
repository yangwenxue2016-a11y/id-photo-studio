(function () {
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function mmToPx(mm, dpi) {
    return Math.round((Number(mm) / 25.4) * Number(dpi));
  }

  function sanitizeNumber(value, fallback) {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
  }

  function hexToRgb(hex) {
    const normalized = String(hex).replace('#', '').trim();
    const full = normalized.length === 3
      ? normalized.split('').map((c) => c + c).join('')
      : normalized;

    if (!/^[0-9a-fA-F]{6}$/.test(full)) {
      return { r: 255, g: 255, b: 255 };
    }

    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const parts = [r, g, b].map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0'));
    return `#${parts.join('')}`;
  }

  function buildFileName(baseName, sceneKey, format) {
    const safeBase = (baseName || 'id-photo')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9\u4e00-\u9fa5-_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'id-photo';

    const stamp = new Date();
    const yyyy = stamp.getFullYear();
    const mm = String(stamp.getMonth() + 1).padStart(2, '0');
    const dd = String(stamp.getDate()).padStart(2, '0');
    const hh = String(stamp.getHours()).padStart(2, '0');
    const mi = String(stamp.getMinutes()).padStart(2, '0');

    return `${safeBase}-${sceneKey}-${yyyy}${mm}${dd}-${hh}${mi}.${format}`;
  }

  function smoothstep(edge0, edge1, x) {
    if (edge0 === edge1) return x < edge0 ? 0 : 1;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function largestBy(items, accessor) {
    return items.reduce((best, item) => (accessor(item) > accessor(best) ? item : best), items[0]);
  }

  window.PhotoUtils = {
    clamp,
    mmToPx,
    sanitizeNumber,
    hexToRgb,
    rgbToHex,
    buildFileName,
    smoothstep,
    largestBy,
  };
})();
