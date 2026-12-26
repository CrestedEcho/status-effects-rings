/**
 * Procedural + texture-mapped curved-text ring canvas renderer.
 * Produces crisp offscreen HTML5 Canvases converted to PIXI.Textures,
 * with LRU caching so Foundry never re-draws unchanged ring pages per frame.
 */

const TEXTURE_CACHE_MAX = 128;
const ringCache = new Map();
const imageCache = new Map();

/**
 * Load an image URL once and cache it (resolves to HTMLImageElement or null if missing).
 */
export function loadTextureImage(url) {
  if (!url) return Promise.resolve(null);
  if (imageCache.has(url)) return imageCache.get(url);

  const promise = new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

/**
 * Parse a #rrggbb hex string into { r, g, b }.
 */
function hexToRgb(hex) {
  const clean = String(hex ?? "#2f7d4b").replace("#", "").trim();
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function shadeHex(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

/**
 * Draw uppercase text curved smoothly along a circular arc.
 * - bottomSide = true reads left-to-right along the bottom of the ring (upright facing viewer).
 * - bottomSide = false reads left-to-right along the top of the ring (upright facing viewer).
 */
function drawCurvedArcText(ctx, text, cx, cy, radius, centerAngle, maxSpanRad, fontSize, bottomSide = false) {
  const str = String(text ?? "").trim().toUpperCase();
  if (!str) return;

  ctx.save();
  ctx.font = `900 ${fontSize}px "Signika", "Cinzel", "Trebuchet MS", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Measure per-character widths with slight letter spacing for crisp curved readability
  const letterSpacing = fontSize * 0.08;
  const charWidths = [...str].map((ch) => ctx.measureText(ch).width + letterSpacing);
  let totalArcLen = charWidths.reduce((a, b) => a + b, 0) - letterSpacing;
  const maxArcLen = radius * maxSpanRad;

  // Auto-scale down font size if label is wider than the available arc
  let activeFontSize = fontSize;
  if (totalArcLen > maxArcLen && totalArcLen > 0) {
    const scale = Math.max(0.55, maxArcLen / totalArcLen);
    activeFontSize = Math.floor(fontSize * scale);
    ctx.font = `900 ${activeFontSize}px "Signika", "Cinzel", "Trebuchet MS", system-ui, sans-serif`;
    for (let i = 0; i < str.length; i++) {
      charWidths[i] = ctx.measureText(str[i]).width + activeFontSize * 0.06;
    }
    totalArcLen = charWidths.reduce((a, b) => a + b, 0) - activeFontSize * 0.06;
  }

  const totalAngle = totalArcLen / radius;

  // Draw a subtle darkened readability halo along the text span so patterned textures never reduce contrast
  ctx.save();
  ctx.beginPath();
  const haloPad = 0.09;
  const haloHalf = Math.min(maxSpanRad * 0.52, totalAngle * 0.5 + haloPad);
  ctx.arc(cx, cy, radius, centerAngle - haloHalf, centerAngle + haloHalf);
  ctx.strokeStyle = "rgba(5, 5, 10, 0.68)";
  ctx.lineWidth = activeFontSize * 1.24;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();

  // Position each character along the arc
  let cursor = -totalAngle / 2;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const chAngle = charWidths[i] / radius;
    const midOffset = cursor + chAngle / 2;
    const angle = bottomSide ? centerAngle - midOffset : centerAngle + midOffset;

    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(bottomSide ? angle - Math.PI / 2 : angle + Math.PI / 2);

    // Crisp black outline + soft drop shadow + pure white raised lettering
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(5, activeFontSize * 0.25);
    ctx.strokeStyle = "rgba(5, 5, 8, 0.96)";
    ctx.strokeText(ch, 0, 0);

    ctx.fillStyle = "#f9fafc";
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    cursor += chAngle;
  }

  ctx.restore();
}

/**
 * Draw a complete ring page (1, 2, or 3 arc segments) onto an offscreen canvas.
 */
export async function renderRingPageCanvas(pageEntries, size = 768) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.485;
  const innerR = size * 0.315;
  const midR = (outerR + innerR) / 2;
  const bandW = outerR - innerR;

  const count = Math.max(1, Math.min(3, pageEntries.length));
  const segSpan = (Math.PI * 2) / count;
  // Tiny dark bevel gap between multi-arc segments (snap-together tabletop ring look)
  const gapRad = count > 1 ? 0.045 : 0;

  // Preload textures for all entries on this page
  const images = await Promise.all(pageEntries.map((e) => loadTextureImage(e.texture)));

  // Soft outer drop shadow under the whole ring for tabletop physical depth
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = size * 0.025;
  ctx.shadowOffsetY = size * 0.01;
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fill("evenodd");
  ctx.restore();

  // Start angles arranged so 1-arc centers top & bottom, 2-arc splits top/bottom halves,
  // and 3-arc centers one segment right at the front/bottom for isometric readability!
  const startOffset = count === 1
    ? -Math.PI / 2
    : count === 2
      ? 0 // Segment 0 = bottom half (0..PI), Segment 1 = top half (PI..2PI)
      : Math.PI / 6; // Segment 0 = bottom third (30°..150°, centered at 90° bottom!)

  for (let i = 0; i < count; i++) {
    const entry = pageEntries[i];
    const img = images[i];
    const a0 = startOffset + i * segSpan + gapRad / 2;
    const a1 = startOffset + (i + 1) * segSpan - gapRad / 2;
    const aMid = (a0 + a1) / 2;

    // 1. Clip to arc wedge
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, a0, a1, false);
    ctx.arc(cx, cy, innerR, a1, a0, true);
    ctx.closePath();
    ctx.clip();

    // 2. Base metallic radial gradient fill
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, shadeHex(entry.color, 0.68));
    grad.addColorStop(0.22, entry.color);
    grad.addColorStop(0.75, shadeHex(entry.color, 1.12));
    grad.addColorStop(1, shadeHex(entry.color, 0.58));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 3. Optional seamless tiled texture overlay (from Game Artist or custom user path!)
    if (img) {
      const pattern = ctx.createPattern(img, "repeat");
      if (pattern) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }
    } else {
      // Subtle procedural beveled texture sheen when no custom image is loaded yet
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
      ctx.lineWidth = bandW * 0.16;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - bandW * 0.18, a0, a1);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Inner and outer crisp physical rim bevels
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 2, a0, a1);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 2, a0, a1);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // 5. Outer dark rim stroke
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, a0, a1, false);
    ctx.arc(cx, cy, innerR, a1, a0, true);
    ctx.closePath();
    ctx.strokeStyle = "rgba(10, 10, 14, 0.9)";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.restore();

    // 6. Curved uppercase label(s)
    const fontSize = Math.round(bandW * 0.66);
    if (count === 1) {
      // Full ring: print cleanly at bottom (front) AND top (back) just like tabletop rings!
      drawCurvedArcText(ctx, entry.label, cx, cy, midR, Math.PI / 2, Math.PI * 0.82, fontSize, true);
      drawCurvedArcText(ctx, entry.label, cx, cy, midR, -Math.PI / 2, Math.PI * 0.82, fontSize, false);
    } else {
      // Normalize midpoint angle into [0, 2PI) to decide whether upright text uses bottomSide
      const normMid = ((aMid % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const isBottomHalf = normMid > 0.05 && normMid < Math.PI - 0.05;
      const usableSpan = (a1 - a0) * 0.84;
      drawCurvedArcText(ctx, entry.label, cx, cy, midR, aMid, usableSpan, fontSize, isBottomHalf);
    }
  }

  return canvas;
}

/**
 * Get or build a cached PIXI.Texture for a given ring page signature.
 */
export async function getRingPageTexture(pageEntries, size = 768) {
  const key = JSON.stringify(
    pageEntries.map((e) => [e.label, e.color, e.texture ?? ""])
  ) + `@${size}`;

  if (ringCache.has(key)) {
    const tex = ringCache.get(key);
    // Refresh LRU order
    ringCache.delete(key);
    ringCache.set(key, tex);
    return tex;
  }

  const canvas = await renderRingPageCanvas(pageEntries, size);
  const texture = PIXI.Texture.from(canvas);

  if (ringCache.size >= TEXTURE_CACHE_MAX) {
    const oldestKey = ringCache.keys().next().value;
    const oldTex = ringCache.get(oldestKey);
    ringCache.delete(oldestKey);
    try { oldTex?.destroy(true); } catch { /* ignore */ }
  }
  ringCache.set(key, texture);
  return texture;
}

/**
 * Clear all cached ring textures (e.g., on settings/texture reload).
 */
export function clearRingTextureCache() {
  for (const tex of ringCache.values()) {
    try { tex?.destroy(true); } catch { /* ignore */ }
  }
  ringCache.clear();
  imageCache.clear();
}
