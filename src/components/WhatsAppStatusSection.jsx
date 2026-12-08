import React, { useState, useEffect } from "react";
import { Download, Sparkles, Video, Image as ImageIcon, CheckCircle2, Loader2, X, Play } from "lucide-react";
import { getSiteInfo, getBasicAssets } from "../services/api";
import { getTenantSubdomain, getShopPrefix, resolveFullImageUrl } from "../services/apiClient";

// ==========================================
// CANVAS VECTOR EMBLEM & OVERLAY DRAWING HELPERS
// ==========================================

/**
 * Renders the Shop Logo and Shop Name as a single, perfectly unified, centered header block.
 * Eliminates empty gaps between logo and text, centering the combined unit horizontally across W.
 */
const drawCenteredHeaderLogoAndShopName = (ctx, W, topY, shopName, shopLogoImg, maxLogoW, maxLogoH, maxFontSize, sc, sx, sy, fillStyleStyle, accentColor = "#D4AF37") => {
  ctx.save();

  // 1. Calculate Logo Dimensions
  let logoW = 0;
  let logoH = 0;
  let hasImageLogo = false;

  if (shopLogoImg && shopLogoImg.complete && shopLogoImg.naturalWidth > 0) {
    hasImageLogo = true;
    const aspect = shopLogoImg.naturalWidth / shopLogoImg.naturalHeight;
    logoW = maxLogoW;
    logoH = logoW / aspect;
    if (logoH > maxLogoH) {
      logoH = maxLogoH;
      logoW = logoH * aspect;
    }
  } else if (shopName) {
    logoW = 140 * sc;
    logoH = 140 * sc;
  }

  const gap = hasImageLogo ? -16 * sx : shopName ? 1 * sx : 0;
  const maxAvailableTextW = Math.max(100, W - 80 * sx - logoW - gap);

  // 2. Determine Shop Name Wrapping & Line Formatting
  let lines = [];
  let fontSize = Math.round(maxFontSize * sc);
  ctx.font = `bold ${fontSize}px Georgia, serif`;

  if (shopName) {
    const singleLineWidth = ctx.measureText(shopName).width;

    if (singleLineWidth <= maxAvailableTextW) {
      lines = [shopName];
    } else {
      const getWrappedLines = (text, maxWidth) => {
        const words = text.trim().split(/\s+/);
        if (words.length <= 1) return [text];
        const resLines = [];
        let currentLine = words[0];
        for (let i = 1; i < words.length; i++) {
          const testLine = currentLine + " " + words[i];
          if (ctx.measureText(testLine).width <= maxWidth) {
            currentLine = testLine;
          } else {
            resLines.push(currentLine);
            currentLine = words[i];
          }
        }
        resLines.push(currentLine);
        return resLines;
      };

      lines = getWrappedLines(shopName, maxAvailableTextW);

      if (lines.length === 1) {
        fontSize = Math.max(Math.round(26 * sc), Math.floor(fontSize * (maxAvailableTextW / singleLineWidth)));
        ctx.font = `bold ${fontSize}px Georgia, serif`;
      } else {
        let maxLineW = 0;
        lines.forEach(l => {
          const w = ctx.measureText(l).width;
          if (w > maxLineW) maxLineW = w;
        });

        if (maxLineW > maxAvailableTextW) {
          fontSize = Math.max(Math.round(24 * sc), Math.floor(fontSize * (maxAvailableTextW / maxLineW)));
          ctx.font = `bold ${fontSize}px Georgia, serif`;
          lines = getWrappedLines(shopName, maxAvailableTextW);
        }
      }
    }
  }

  // Calculate text block width
  let textW = 0;
  lines.forEach(l => {
    const w = ctx.measureText(l).width;
    if (w > textW) textW = w;
  });

  const lineGap = fontSize * 1.15;

  // 3. Compute Group Positions (Center Logo + Gap + Text horizontally)
  const totalGroupW = logoW + (lines.length > 0 ? gap + textW : 0);
  const groupStartX = Math.max(30 * sx, (W - totalGroupW) / 2);
  const headerCenterY = topY + maxLogoH / 2;

  // 4. Draw Logo
  const logoX = groupStartX;
  const logoY = headerCenterY - logoH / 2;

  if (hasImageLogo) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 12 * sc;
    ctx.shadowOffsetY = 4 * sc;
    ctx.drawImage(shopLogoImg, logoX, logoY, logoW, logoH);
    ctx.shadowBlur = 0;
  } else if (shopName) {
    const shopInitial = shopName.trim().charAt(0).toUpperCase();
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12 * sc;
    ctx.fillStyle = accentColor;
    ctx.font = `bold ${Math.round(140 * sc)}px Georgia, serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(shopInitial, logoX, headerCenterY);
    ctx.shadowBlur = 0;
  }

  // 5. Draw Shop Name Text immediately next to logo (gap = 20px)
  if (lines.length > 0) {
    const textStartX = logoX + (logoW > 0 ? logoW + gap : 0);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
    ctx.shadowBlur = 14 * sc;

    if (lines.length === 1) {
      ctx.fillStyle = typeof fillStyleStyle === "function" ? fillStyleStyle(ctx, textStartX + textW / 2, headerCenterY) : fillStyleStyle;
      ctx.fillText(lines[0], textStartX, headerCenterY);
    } else {
      const startTextY = headerCenterY - ((lines.length - 1) * lineGap) / 2;
      lines.forEach((line, index) => {
        const lineY = startTextY + index * lineGap;
        ctx.fillStyle = typeof fillStyleStyle === "function" ? fillStyleStyle(ctx, textStartX + textW / 2, lineY) : fillStyleStyle;
        ctx.fillText(line, textStartX, lineY);
      });
    }
  }

  ctx.restore();
};

/**
 * Draws the Shop Logo inside a luxury metallic gold medallion badge or monogram emblem on Canvas
 */
const drawShopLogoBadge = (ctx, centerX, centerY, radius, shopLogoImg, shopName, scale = 1, style = "gold") => {
  ctx.save();

  // Outer Metallic Ring Gradient based on style
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 14 * scale;

  const outerGrad = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
  if (style === "navy") {
    outerGrad.addColorStop(0, "#7EB8FF");
    outerGrad.addColorStop(0.5, "#0A2568");
    outerGrad.addColorStop(1, "#D4AF37");
  } else if (style === "emerald") {
    outerGrad.addColorStop(0, "#6EE7B7");
    outerGrad.addColorStop(0.5, "#024E28");
    outerGrad.addColorStop(1, "#D4AF37");
  } else if (style === "rose") {
    outerGrad.addColorStop(0, "#F5E4C8");
    outerGrad.addColorStop(0.5, "#D4916A");
    outerGrad.addColorStop(1, "#A06040");
  } else {
    outerGrad.addColorStop(0, "#78590F");
    outerGrad.addColorStop(0.3, "#D4AF37");
    outerGrad.addColorStop(0.7, "#FFF6D4");
    outerGrad.addColorStop(1, "#9E7B15");
  }

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (shopLogoImg && shopLogoImg.complete && shopLogoImg.naturalWidth > 0) {
    // Inner Soft Ivory Background Badge for Clean Logo Visibility
    const innerRadius = radius - 3.5 * scale;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    ctx.fill();

    // Clip & Render Logo
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius - 2 * scale, 0, Math.PI * 2);
    ctx.clip();

    const aspect = shopLogoImg.naturalWidth / shopLogoImg.naturalHeight;
    let drawW = innerRadius * 1.68;
    let drawH = drawW / aspect;
    if (drawH > innerRadius * 1.68) {
      drawH = innerRadius * 1.68;
      drawW = drawH * aspect;
    }
    ctx.drawImage(shopLogoImg, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
    ctx.restore();

    // Subtle Inner Rim
    ctx.strokeStyle = style === "navy" ? "rgba(126, 184, 255, 0.85)" : style === "emerald" ? "rgba(110, 231, 183, 0.85)" : "rgba(212, 175, 55, 0.85)";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Luxury Shop Monogram Crest Medallion (Fallback when shop image logo is not set)
    const innerRadius = radius - 4 * scale;
    const innerGrad = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
    if (style === "navy") {
      innerGrad.addColorStop(0, "#061950");
      innerGrad.addColorStop(1, "#030C2D");
    } else if (style === "emerald") {
      innerGrad.addColorStop(0, "#00230F");
      innerGrad.addColorStop(1, "#001208");
    } else if (style === "rose") {
      innerGrad.addColorStop(0, "#231206");
      innerGrad.addColorStop(1, "#120803");
    } else {
      innerGrad.addColorStop(0, "#241804");
      innerGrad.addColorStop(1, "#0A0601");
    }
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = style === "navy" ? "#7EB8FF" : style === "emerald" ? "#6EE7B7" : "#FDE68A";
    ctx.lineWidth = 1.8 * scale;
    ctx.stroke();

    // Monogram Initial Letter
    const shopInitial = (shopName || "S").trim().charAt(0).toUpperCase();
    ctx.shadowColor = style === "navy" ? "rgba(126, 184, 255, 0.7)" : "rgba(212, 175, 55, 0.7)";
    ctx.shadowBlur = 8 * scale;
    ctx.fillStyle = style === "navy" ? "#7EB8FF" : style === "emerald" ? "#6EE7B7" : "#FDE68A";
    ctx.font = `bold ${Math.round(radius * 1.05)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(shopInitial, centerX, centerY + 2 * scale);
  }

  ctx.restore();
};

const loadSingleImage = (url) => {
  return new Promise(async (resolve) => {
    if (!url) return resolve(null);
    const fullUrl = resolveFullImageUrl(url);

    // If already a Data URL or Blob URL, it's 100% CORS-clean on canvas
    if (fullUrl.startsWith("data:") || fullUrl.startsWith("blob:")) {
      const img = new window.Image();
      img.onload = () => {
        img.isCorsClean = true;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = fullUrl;
      return;
    }

    // Stage 1: Try direct fetch to convert to Base64 Data URL (Data URLs NEVER taint canvas!)
    try {
      let blob = null;
      try {
        const res = await fetch(fullUrl, { mode: "cors" });
        if (res.ok) blob = await res.blob();
      } catch (e) { }

      if (!blob && fullUrl.startsWith("/")) {
        try {
          const res = await fetch(window.location.origin + fullUrl);
          if (res.ok) blob = await res.blob();
        } catch (e) { }
      }

      if (blob) {
        const dataUrl = await new Promise((resReader) => {
          const reader = new FileReader();
          reader.onloadend = () => resReader(reader.result);
          reader.onerror = () => resReader(null);
          reader.readAsDataURL(blob);
        });

        if (dataUrl) {
          const dataImg = new window.Image();
          const loaded = await new Promise((resImg) => {
            dataImg.onload = () => {
              dataImg.isCorsClean = true;
              resImg(dataImg);
            };
            dataImg.onerror = () => resImg(null);
            dataImg.src = dataUrl;
          });
          if (loaded) return resolve(loaded);
        }
      }
    } catch (e) { }

    // Stage 2: Try direct anonymous CORS image load
    try {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = fullUrl;
      const loadedImg = await new Promise((resImg) => {
        img.onload = () => {
          img.isCorsClean = true;
          resImg(img);
        };
        img.onerror = () => resImg(null);
      });
      if (loadedImg) return resolve(loadedImg);
    } catch (e) { }

    // Stage 3: Fetch via CORS proxies to convert to Base64 Data URL (with PNG format output)
    const cleanUrl = fullUrl.replace(/^https?:\/\//, "");
    const fullEncoded = encodeURIComponent(fullUrl);
    const proxyCandidates = [
      `https://wsrv.nl/?url=${fullEncoded}&output=png`,
      `https://images.weserv.nl/?url=${fullEncoded}&output=png`,
      `https://wsrv.nl/?url=${cleanUrl}&output=png`,
      `https://images.weserv.nl/?url=${cleanUrl}&output=png`,
      `https://api.codetabs.com/v1/proxy?quest=${fullEncoded}`,
      `https://corsproxy.io/?${fullEncoded}`,
      `https://api.allorigins.win/raw?url=${fullEncoded}`
    ];

    for (const pUrl of proxyCandidates) {
      try {
        const res = await fetch(pUrl);
        if (res.ok) {
          const blob = await res.blob();
          const dataUrl = await new Promise((resReader) => {
            const reader = new FileReader();
            reader.onloadend = () => resReader(reader.result);
            reader.onerror = () => resReader(null);
            reader.readAsDataURL(blob);
          });

          if (dataUrl) {
            const dataImg = new window.Image();
            const loaded = await new Promise((resImg) => {
              dataImg.onload = () => {
                dataImg.isCorsClean = true;
                resImg(dataImg);
              };
              dataImg.onerror = () => resImg(null);
              dataImg.src = dataUrl;
            });
            if (loaded) return resolve(loaded);
          }
        }
      } catch (e) { }
    }

    // Stage 4: Fallback direct load
    const fallbackImg = new window.Image();
    fallbackImg.onload = () => {
      fallbackImg.isCorsClean = true;
      resolve(fallbackImg);
    };
    fallbackImg.onerror = () => resolve(null);
    fallbackImg.src = fullUrl;
  });
};

/**
  * Robust logo loader that tries primary URL first and falls back to main site logo options
  */
const loadLogoWithFallback = async (primaryUrl) => {
  const candidates = [
    primaryUrl,
    "/logo_without_backround.png",
    "/aadagam-logo-icon.png",
    "/aadagam-logo.png",
    "/logo.png"
  ].filter(Boolean);

  for (const url of candidates) {
    const img = await loadSingleImage(url);
    if (img && img.complete && img.naturalWidth > 0) {
      return img;
    }
  }
  return null;
};

/**
 * Draws crisp, professional Vector Icon Badges (Phone & Pin) on Canvas — No OS Emoji reliance!
 */
const drawVectorIconBadge = (ctx, centerX, centerY, radius, type, scale, accentColor = "#D4AF37") => {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 8 * scale;

  // Outer Gold Pill / Circle Badge
  const goldGrad = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
  goldGrad.addColorStop(0, "#D4AF37");
  goldGrad.addColorStop(0.5, "#FFF6D4");
  goldGrad.addColorStop(1, "#8A6B0E");

  ctx.fillStyle = "rgba(18, 12, 5, 0.9)";
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = accentColor;
  ctx.strokeStyle = accentColor;

  if (type === "phone") {
    // Vector Phone Handset
    ctx.save();
    ctx.translate(centerX, centerY);
    const s = (radius * 0.9) / 24;
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.bezierCurveTo(-8, -9, -9, -7, -9, -5);
    ctx.bezierCurveTo(-9, 3, -3, 9, 5, 9);
    ctx.bezierCurveTo(7, 9, 9, 8, 9, 6);
    ctx.lineTo(7, 2);
    ctx.bezierCurveTo(6, 1, 4, 1, 3, 2);
    ctx.lineTo(1.5, 3.5);
    ctx.bezierCurveTo(-1.5, 1.5, -2.5, 0.5, -4.5, -2.5);
    ctx.lineTo(-3, -4);
    ctx.bezierCurveTo(-2, -5, -2, -6.5, -3, -7.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (type === "pin") {
    // Vector Location Map Pin Marker
    ctx.save();
    ctx.translate(centerX, centerY);
    const s = (radius * 0.9) / 24;
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(0, -3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(-5.5, -2);
    ctx.bezierCurveTo(-5.5, -5, 5.5, -5, 5.5, -2);
    ctx.closePath();
    ctx.fill();
    // Inner dot
    ctx.fillStyle = "rgba(18, 12, 5, 0.95)";
    ctx.beginPath();
    ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
};

/**
 * Draws the Authentic, Official Gold BIS 916 Hallmark Logo Image on Canvas
 */
const drawRealBIS916Hallmark = (ctx, centerX, centerY, scale = 1, style = "gold", hallmarkImg = null) => {
  ctx.save();

  if (hallmarkImg && hallmarkImg.complete && hallmarkImg.naturalWidth > 0 && hallmarkImg.isCorsClean !== false) {
    const aspect = hallmarkImg.naturalWidth / hallmarkImg.naturalHeight;
    const drawW = 210 * scale;
    const drawH = drawW / aspect;
    const drawX = centerX - drawW / 2;
    const drawY = centerY - drawH / 2;

    const padX = 14 * scale;
    const padY = 8 * scale;
    const badgeX = drawX - padX;
    const badgeY = drawY - padY;
    const badgeW = drawW + padX * 2;
    const badgeH = drawH + padY * 2;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 10 * scale;

    if (style === "emerald") {
      const grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
      grad.addColorStop(0, "rgba(4, 38, 28, 0.98)");
      grad.addColorStop(1, "rgba(2, 24, 18, 0.98)");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#D4AF37";
    } else if (style === "dark") {
      const grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
      grad.addColorStop(0, "rgba(22, 18, 12, 0.98)");
      grad.addColorStop(1, "rgba(8, 8, 8, 0.98)");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#F3E5AB";
    } else if (style === "glass") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
      ctx.strokeStyle = "#D4AF37";
    } else {
      const grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(1, "rgba(254, 243, 199, 0.96)");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#D4AF37";
    }

    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 14 * scale);
    } else {
      ctx.rect(badgeX, badgeY, badgeW, badgeH);
    }
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(hallmarkImg, drawX, drawY, drawW, drawH);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Pure Vector Fallback if Image is loading
  const w = 210 * scale;
  const h = 68 * scale;
  const left = centerX - w / 2;
  const top = centerY - h / 2;

  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 10 * scale;
  ctx.fillStyle = "rgba(24, 18, 10, 0.96)";
  ctx.strokeStyle = "#D4AF37";
  ctx.lineWidth = 2.5 * scale;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(left, top, w, h, 14 * scale);
  else ctx.rect(left, top, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // BIS Triangle mark
  const triCenterX = left + 36 * scale;
  const triCenterY = centerY - 1 * scale;
  const triSize = 18 * scale;

  ctx.fillStyle = "#D4AF37";
  ctx.beginPath();
  ctx.moveTo(triCenterX, triCenterY - triSize * 0.95);
  ctx.lineTo(triCenterX + triSize * 0.95, triCenterY + triSize * 0.75);
  ctx.lineTo(triCenterX - triSize * 0.95, triCenterY + triSize * 0.75);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#FFF6D4";
  ctx.font = `bold ${Math.round(28 * scale)}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.fillText("916", left + 68 * scale, centerY + 6 * scale);

  ctx.restore();
};

// ==========================================
// 4 DISTINCT ELEGANT FULL-CANVAS TEMPLATE RENDERERS
// ==========================================

/**
 * Helper to parse numeric gold price and calculate rates
 */
const getFormattedRates = (livePrices = {}) => {
  const parseNum = (str) => {
    if (!str) return 0;
    const clean = String(str).replace(/[^0-9.]/g, "");
    return parseFloat(clean) || 0;
  };

  const gold1gVal = parseNum(livePrices.gold22k) || 7195;
  const silver1gVal = parseNum(livePrices.silver999) || 94.50;
  const gold8gVal = gold1gVal * 8;

  const silverStr = silver1gVal % 1 === 0
    ? `\u20b9${silver1gVal.toLocaleString("en-IN")}`
    : `\u20b9${silver1gVal.toFixed(2)}`;

  return {
    gold1gVal,
    silver1gVal,
    gold8gVal,
    gold1gStr: `\u20b9${gold1gVal.toLocaleString("en-IN")}`,
    gold8gStr: `\u20b9${gold8gVal.toLocaleString("en-IN")}`,
    silver1gStr: silverStr,
  };
};

/** Draw a rounded rectangle helper */
const roundRect = (ctx, x, y, w, h, r) => {
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
};

/** Draw decorative horizontal rule with diamond in center */
const drawOrnamentalRule = (ctx, x, y, w, color, scale) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2 * scale;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w * 0.44, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.56, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();

  // Center Diamond Accents
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  const ds = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - ds);
  ctx.lineTo(x + w / 2 + ds, y);
  ctx.lineTo(x + w / 2, y + ds);
  ctx.lineTo(x + w / 2 - ds, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

/**
 * Helper to wrap and draw physical showroom address text on canvas dynamically without truncation.
 * Auto-scales font size and wraps cleanly across up to 3 lines to fit long addresses.
 */
const drawShowroomAddress = (ctx, addressText, startX, startY, maxWidth, sc, maxAllowedLines = 2) => {
  if (!addressText) return;
  const cleanText = String(addressText).replace(/[\r\n]+/g, ", ").replace(/\s+/g, " ").trim();
  if (!cleanText) return;

  const words = cleanText.split(" ").filter(Boolean);
  const baseFontSize = Math.round(54 * sc);
  const minFontSize = Math.round(36 * sc);

  const getLinesForFont = (size) => {
    ctx.font = `bold ${size}px "Inter", "Outfit", "Segoe UI", sans-serif`;
    const resLines = [];
    let curLine = "";

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width <= maxWidth) {
        curLine = test;
      } else {
        if (curLine) resLines.push(curLine);
        curLine = w;
      }
    }
    if (curLine) resLines.push(curLine);
    return resLines;
  };

  // Find optimal font size to fit all words within maxAllowedLines
  let currentFontSize = baseFontSize;
  let lines = getLinesForFont(currentFontSize);

  while (lines.length > maxAllowedLines && currentFontSize > minFontSize) {
    currentFontSize -= 2;
    lines = getLinesForFont(currentFontSize);
  }

  // Set final font and render lines
  ctx.font = `bold ${currentFontSize}px "Inter", "Outfit", "Segoe UI", sans-serif`;
  const lineHeight = Math.round(currentFontSize * 1.25);

  lines.forEach((line, index) => {
    ctx.fillText(line, startX, startY + index * lineHeight);
  });
};

/**
 * Helper to draw 2-line stacked footer address cleanly matching reference image (Line 1: Street, Line 2: City/State)
 */
const drawFooterAddressTwoLines = (ctx, fullAddress, startX, startY, lineHeight, scale, color = "#FFFFFF") => {
  if (!fullAddress) return;
  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 8 * scale;
  ctx.font = `bold ${Math.round(36 * scale)}px "Inter", "Segoe UI", Arial, sans-serif`;

  const cleanAddr = String(fullAddress).trim();
  let line1 = cleanAddr;
  let line2 = "";

  if (cleanAddr.includes(",")) {
    const parts = cleanAddr.split(",");
    line1 = parts[0].trim() + ",";
    line2 = parts.slice(1).join(",").trim();
  } else if (cleanAddr.length > 15) {
    const words = cleanAddr.split(" ");
    const mid = Math.ceil(words.length / 2);
    line1 = words.slice(0, mid).join(" ");
    line2 = words.slice(mid).join(" ");
  }

  ctx.fillText(line1, startX, startY);
  if (line2) {
    ctx.fillText(line2, startX, startY + lineHeight);
  }
  ctx.restore();
};

// ==============================
// TEMPLATE DRAWING HELPERS & SHIELD SHAPES
// ==============================

/**
 * Draws a Scalloped Luxury Gold Shield Card badge shape on canvas
 */
const drawScallopedShieldCard = (ctx, x, y, w, h, notchR) => {
  ctx.beginPath();
  ctx.moveTo(x + notchR, y);
  ctx.lineTo(x + w - notchR, y);
  ctx.arc(x + w, y, notchR, Math.PI, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - notchR);
  ctx.arc(x + w, y + h, notchR, Math.PI * 1.5, Math.PI, true);
  ctx.lineTo(x + notchR, y + h);
  ctx.arc(x, y + h, notchR, 0, Math.PI * 1.5, true);
  ctx.lineTo(x, y + notchR);
  ctx.arc(x, y, notchR, Math.PI / 2, 0, true);
  ctx.closePath();
};

/**
 * Draws the Authentic Scalloped Crest Badge (PTR / Royal Jewellers Badge Style matching reference image)
 * Rounded rectangle corners + 4 center outward pointed tips (N, S, E, W)
 */
const drawScallopedCrestBadge = (ctx, x, y, w, h, sc = 1) => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const right = x + w;
  const bottom = y + h;

  // Scaled dimensions for corner radius and tips
  const r = 38 * sc;
  const tipH = 18 * sc;
  const tipW = 32 * sc;

  ctx.beginPath();
  // 1. Top-Left Corner to Top Edge Tip Base Left
  ctx.moveTo(x + r, y);
  ctx.lineTo(cx - tipW, y);

  // Top Center Tip Pointing UP
  ctx.quadraticCurveTo(cx - tipW * 0.35, y - tipH * 0.95, cx, y - tipH);
  ctx.quadraticCurveTo(cx + tipW * 0.35, y - tipH * 0.95, cx + tipW, y);

  // Top Edge Tip Base Right to Top-Right Corner
  ctx.lineTo(right - r, y);
  ctx.arcTo(right, y, right, y + r, r);

  // Right Edge to Right Tip Base Top
  ctx.lineTo(right, cy - tipW);

  // Right Center Tip Pointing RIGHT
  ctx.quadraticCurveTo(right + tipH * 0.95, cy - tipW * 0.35, right + tipH, cy);
  ctx.quadraticCurveTo(right + tipH * 0.95, cy + tipW * 0.35, right, cy + tipW);

  // Right Edge Tip Base Bottom to Bottom-Right Corner
  ctx.lineTo(right, bottom - r);
  ctx.arcTo(right, bottom, right - r, bottom, r);

  // Bottom Edge to Bottom Tip Base Right
  ctx.lineTo(cx + tipW, bottom);

  // Bottom Center Tip Pointing DOWN
  ctx.quadraticCurveTo(cx + tipW * 0.35, bottom + tipH * 0.95, cx, bottom + tipH);
  ctx.quadraticCurveTo(cx - tipW * 0.35, bottom + tipH * 0.95, cx - tipW, bottom);

  // Bottom Edge Tip Base Left to Bottom-Left Corner
  ctx.lineTo(x + r, bottom);
  ctx.arcTo(x, bottom, x, bottom - r, r);

  // Left Edge to Left Tip Base Bottom
  ctx.lineTo(x, cy + tipW);

  // Left Center Tip Pointing LEFT
  ctx.quadraticCurveTo(x - tipH * 0.95, cy + tipW * 0.35, x - tipH, cy);
  ctx.quadraticCurveTo(x - tipH * 0.95, cy - tipW * 0.35, x, cy - tipW);

  // Left Edge Tip Base Top to Top-Left Corner
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);

  ctx.closePath();
};

/**
 * Draws the Scalloped Solid Gold or Silver Crest Rate Card
 */
const renderScallopedCrestCard = (ctx, x, y, w, h, titleStr, weightStr, priceStr, sc, sx, sy, cardType = "gold", royalStyle = false) => {
  ctx.save();
  const cxPos = x + w / 2;
  const badgeScale = sc * (w / 390);
  const isSilver = cardType === "silver";

  // 1. Floating Outer Metallic Thin Wireframe Border
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 12 * sc;
  ctx.shadowOffsetY = 3 * sc;

  const outerOffset = 7 * sc;
  const wireGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (isSilver) {
    wireGrad.addColorStop(0, "#FFFFFF");
    wireGrad.addColorStop(0.5, "#CBD5E1");
    wireGrad.addColorStop(1, "#94A3B8");
  } else {
    wireGrad.addColorStop(0, "#FFE875");
    wireGrad.addColorStop(0.5, "#D89B1B");
    wireGrad.addColorStop(1, "#A3750D");
  }

  ctx.strokeStyle = wireGrad;
  ctx.lineWidth = 1.8 * sc;
  drawScallopedCrestBadge(ctx, x - outerOffset, y - outerOffset, w + outerOffset * 2, h + outerOffset * 2, badgeScale * 1.04);
  ctx.stroke();
  ctx.restore();

  // 2. Main Badge Gradient Fill (Polished Silver Gradient or Rich Solid Gold Gradient)
  const badgeGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (isSilver) {
    badgeGrad.addColorStop(0.0, "#FFFFFF"); // Pure silver highlight
    badgeGrad.addColorStop(0.25, "#F1F5F9"); // Polished silver body
    badgeGrad.addColorStop(0.65, "#CBD5E1"); // Rich sterling silver body
    badgeGrad.addColorStop(1.0, "#94A3B8"); // Sleek silver metallic shadow
  } else {
    badgeGrad.addColorStop(0.0, "#FBE37B"); // Bright yellow gold top-left
    badgeGrad.addColorStop(0.3, "#F7CA3B"); // Warm gold body
    badgeGrad.addColorStop(0.7, "#D89B1B"); // Deep rich gold
    badgeGrad.addColorStop(1.0, "#A3750D"); // Polished gold shadow bottom-right
  }

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 10 * sc;
  ctx.fillStyle = badgeGrad;
  drawScallopedCrestBadge(ctx, x, y, w, h, badgeScale);
  ctx.fill();
  ctx.shadowBlur = 0;

  // 3. Crisp Dark Outline around Badge
  ctx.strokeStyle = isSilver ? "#0F172A" : "#1A0E03";
  ctx.lineWidth = 2.8 * sc;
  drawScallopedCrestBadge(ctx, x, y, w, h, badgeScale);
  ctx.stroke();

  // 4. Subtle Inner Hairline Stroke (Inset ~2.5px)
  ctx.strokeStyle = isSilver ? "rgba(255, 255, 255, 0.95)" : "rgba(255, 252, 235, 0.9)";
  ctx.lineWidth = 1.2 * sc;
  drawScallopedCrestBadge(ctx, x + 2.5 * sc, y + 2.5 * sc, w - 5 * sc, h - 5 * sc, badgeScale * 0.96);
  ctx.stroke();
  ctx.restore();

  // 5. TYPOGRAPHY & CONTENTS INSIDE BADGE
  const textColor = isSilver ? "#0F172A" : (royalStyle ? "#3D070C" : "#1C0D01");

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = textColor;

  if (royalStyle) {
    // Line 1: Title ("Gold Rate" / "Silver Rate")
    ctx.font = `bold ${Math.round(37 * sc)}px Georgia, "Playfair Display", serif`;
    ctx.fillText(titleStr, cxPos, y + 58 * sy);

    // Line 2: Weight & Purity ("(1GM - 22K)" / "(1GM)")
    ctx.font = `bold ${Math.round(28 * sc)}px "Plus Jakarta Sans", "Outfit", sans-serif`;
    ctx.fillText(weightStr, cxPos, y + 100 * sy);

    // Line 3: Royal Serif Price Display
    let priceFontSize = Math.round(82 * sc);
    ctx.font = `bold ${priceFontSize}px Georgia, "Playfair Display", serif`;
    const maxPriceW = w - 42 * sc;
    const priceW = ctx.measureText(priceStr).width;
    if (priceW > maxPriceW) {
      priceFontSize = Math.max(Math.round(52 * sc), Math.floor(priceFontSize * (maxPriceW / priceW)));
      ctx.font = `bold ${priceFontSize}px Georgia, "Playfair Display", serif`;
    }
    ctx.fillText(priceStr, cxPos, y + 196 * sy);

    // Line 4: Bottom Ornamental Flourish inside card
    const ornY = y + h - 32 * sy;
    const ornColor = isSilver ? "rgba(15, 23, 42, 0.72)" : "rgba(61, 7, 12, 0.72)";
    ctx.strokeStyle = ornColor;
    ctx.fillStyle = ornColor;
    ctx.lineWidth = 1.5 * sc;

    // Horizontal tapering lines
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(cxPos + dir * 24 * sx, ornY);
      ctx.lineTo(cxPos + dir * (w * 0.34), ornY);
      ctx.stroke();

      // Small curl loop near center
      ctx.beginPath();
      ctx.arc(cxPos + dir * 20 * sx, ornY - 4 * sy, 4 * sc, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Center twin small diamonds
    [-7 * sx, 7 * sx].forEach((dx) => {
      const ds = 4.5 * sc;
      ctx.beginPath();
      ctx.moveTo(cxPos + dx, ornY - ds);
      ctx.lineTo(cxPos + dx + ds, ornY);
      ctx.lineTo(cxPos + dx, ornY + ds);
      ctx.lineTo(cxPos + dx - ds, ornY);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    // Line 1: Title ("Gold Rate" / "Silver Rate")
    ctx.font = `bold ${Math.round(35 * sc)}px Georgia, serif`;
    ctx.fillText(titleStr, cxPos, y + 58 * sy);

    // Line 2: Weight & Purity ("1GM  22K" / "1GM")
    ctx.font = `bold ${Math.round(33 * sc)}px "Outfit", "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(weightStr, cxPos, y + 102 * sy);

    // Line 3: Price Display ("₹ 13,710" / "₹ 245")
    let priceFontSize = Math.round(76 * sc);
    ctx.font = `900 ${priceFontSize}px "Plus Jakarta Sans", "Outfit", sans-serif`;
    const maxPriceW = w - 36 * sc;
    const priceW = ctx.measureText(priceStr).width;
    if (priceW > maxPriceW) {
      priceFontSize = Math.max(Math.round(52 * sc), Math.floor(priceFontSize * (maxPriceW / priceW)));
      ctx.font = `900 ${priceFontSize}px "Plus Jakarta Sans", "Outfit", sans-serif`;
    }
    ctx.fillText(priceStr, cxPos, y + 202 * sy);
  }

  ctx.restore();
  ctx.restore();
};

const drawRoyalRibbonEndBracket = (ctx, edgeX, midY, dir, sc, color = "#F5D37E") => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2 * sc;
  ctx.lineCap = "round";

  // Upper & lower scroll curls extending outward
  [-1, 1].forEach((vy) => {
    ctx.beginPath();
    ctx.moveTo(edgeX, midY + vy * 12 * sc);
    ctx.bezierCurveTo(
      edgeX + dir * 24 * sc,
      midY + vy * 24 * sc,
      edgeX + dir * 36 * sc,
      midY + vy * 6 * sc,
      edgeX + dir * 20 * sc,
      midY + vy * 4 * sc
    );
    ctx.stroke();
  });

  // Center outward diamond tip
  const tipX = edgeX + dir * 38 * sc;
  const ds = 6 * sc;
  ctx.beginPath();
  ctx.moveTo(tipX, midY - ds * 0.75);
  ctx.lineTo(tipX + dir * ds * 1.4, midY);
  ctx.lineTo(tipX, midY + ds * 0.75);
  ctx.lineTo(tipX - dir * ds * 0.6, midY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawRoyalBottomFloralDivider = (ctx, cx, y, halfSpan, sc) => {
  ctx.save();

  // Horizontal tapering gold lines on both sides
  [-1, 1].forEach((dir) => {
    const startX = cx + dir * 48 * sc;
    const endX = cx + dir * halfSpan;
    const grad = ctx.createLinearGradient(startX, y, endX, y);
    grad.addColorStop(0, "#FFE566");
    grad.addColorStop(0.5, "rgba(212, 175, 55, 0.75)");
    grad.addColorStop(1, "rgba(212, 175, 55, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
    ctx.stroke();

    // Small flanking diamond
    const dx = cx + dir * 36 * sc;
    const ds = 5.5 * sc;
    ctx.fillStyle = "#F5D37E";
    ctx.beginPath();
    ctx.moveTo(dx, y - ds);
    ctx.lineTo(dx + ds, y);
    ctx.lineTo(dx, y + ds);
    ctx.lineTo(dx - ds, y);
    ctx.closePath();
    ctx.fill();
  });

  // Central 4-petal royal gold rosette
  const petalLen = 20 * sc;
  const petalW = 7.5 * sc;
  const petalGrad = ctx.createRadialGradient(cx, y, 2 * sc, cx, y, petalLen);
  petalGrad.addColorStop(0, "#FFF8DC");
  petalGrad.addColorStop(0.55, "#F5D37E");
  petalGrad.addColorStop(1, "#B8860B");

  ctx.fillStyle = petalGrad;
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((angle) => {
    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(petalW, -petalLen * 0.55, 0, -petalLen);
    ctx.quadraticCurveTo(-petalW, -petalLen * 0.55, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Diagonal mini petals
  ctx.fillStyle = "#D4AF37";
  [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((angle) => {
    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(petalW * 0.6, -petalLen * 0.35, 0, -petalLen * 0.62);
    ctx.quadraticCurveTo(-petalW * 0.6, -petalLen * 0.35, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
};

// ==============================
// TEMPLATE 1: Royal Heritage (Maroon & Gold PTR Shield)
// ==============================
const drawTemplate1_RoyalHeritage = (ctx, W, H, shopName, shopLogoImg, livePrices, shopInfo, _hallmarkImg = null, _rateNote = "") => {
  ctx.save();
  const sx = W / 1080, sy = H / 1920, sc = Math.min(sx, sy);
  const cx = W / 2;
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  const rates = getFormattedRates(livePrices);
  const phone = shopInfo?.phonePrimary || shopInfo?.phone || shopInfo?.whatsapp_no || "+91 99520 54493";
  const rawAddress = (shopInfo?.address || shopInfo?.fullAddress || shopInfo?.showroomAddress || "").trim();
  const rawCity = (shopInfo?.city || "").trim();
  let address = rawAddress;
  if (!address) {
    address = rawCity ? `${rawCity}, Tamil Nadu` : "Tuticorin, Tamil Nadu";
  } else if (rawCity && !address.toLowerCase().includes(rawCity.toLowerCase())) {
    address = `${address}, ${rawCity}`;
  }

  // Subtle top dark overlay & smooth lower maroon readability scrim
  ctx.fillStyle = "rgba(10, 2, 4, 0.18)";
  ctx.fillRect(0, 0, W, H);

  const bottomScrim = ctx.createLinearGradient(0, 1050 * sy, 0, H);
  bottomScrim.addColorStop(0, "rgba(20, 3, 6, 0)");
  bottomScrim.addColorStop(0.35, "rgba(22, 3, 6, 0.52)");
  bottomScrim.addColorStop(0.75, "rgba(16, 2, 5, 0.82)");
  bottomScrim.addColorStop(1, "rgba(12, 1, 4, 0.95)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 1050 * sy, W, H - 1050 * sy);

  // --- TOP HEADER LOGO & SHOP NAME (NO BACKGROUND COLOR) ---
  const topY = 25 * sy;
  const maxLogoW = 560 * sx, maxLogoH = 340 * sy;
  drawCenteredHeaderLogoAndShopName(ctx, W, topY, shopName, shopLogoImg, maxLogoW, maxLogoH, 68, sc, sx, sy, (c, cxPos) => {
    const nameGrad = c.createLinearGradient(cxPos - 180 * sx, 0, cxPos + 180 * sx, 0);
    nameGrad.addColorStop(0, "#FFE566");
    nameGrad.addColorStop(0.5, "#FFF6D4");
    nameGrad.addColorStop(1, "#D4AF37");
    return nameGrad;
  }, "#FFE566");

  // --- ORNATE HEADER RIBBON ("TODAY'S GOLD RATE - 18 DEC 2026") ---
  const ribbonText = `TODAY'S GOLD RATE - ${dateStr}`;
  ctx.save();
  ctx.font = `bold ${Math.round(32 * sc)}px Georgia, "Playfair Display", serif`;
  const ribbonTextW = ctx.measureText(ribbonText).width;
  const ribbonW = Math.min(W - 140 * sx, Math.max(760 * sx, ribbonTextW + 120 * sx));
  const ribbonH = 58 * sy;
  const ribbonX = cx - ribbonW / 2;
  const ribbonY = 1138 * sy;
  const ribbonMidY = ribbonY + ribbonH / 2;

  ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
  ctx.shadowBlur = 14 * sc;
  const ribbonBg = ctx.createLinearGradient(ribbonX, ribbonY, ribbonX + ribbonW, ribbonY);
  ribbonBg.addColorStop(0, "rgba(42, 8, 12, 0.90)");
  ribbonBg.addColorStop(0.5, "rgba(64, 12, 18, 0.94)");
  ribbonBg.addColorStop(1, "rgba(42, 8, 12, 0.90)");
  ctx.fillStyle = ribbonBg;
  ctx.beginPath();
  roundRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 10 * sc);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "#F5D37E";
  ctx.lineWidth = 2.4 * sc;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 244, 200, 0.45)";
  ctx.lineWidth = 1.2 * sc;
  ctx.beginPath();
  roundRect(ctx, ribbonX + 5 * sc, ribbonY + 5 * sy, ribbonW - 10 * sc, ribbonH - 10 * sy, 7 * sc);
  ctx.stroke();

  // Left & Right Gold Scrollwork Brackets on Ribbon
  drawRoyalRibbonEndBracket(ctx, ribbonX, ribbonMidY, -1, sc, "#F5D37E");
  drawRoyalRibbonEndBracket(ctx, ribbonX + ribbonW, ribbonMidY, 1, sc, "#F5D37E");

  ctx.fillStyle = "#FFF8E7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ribbonText, cx, ribbonMidY + 1);
  ctx.restore();

  // --- SIDE-BY-SIDE SCALLOPED CREST CARDS ---
  const cardW = 420 * sx, cardH = 290 * sy, cardY = 1228 * sy;
  const leftX = cx - cardW - 18 * sx;
  const rightX = cx + 18 * sx;

  renderScallopedCrestCard(ctx, leftX, cardY, cardW, cardH, "Gold Rate", "(1GM - 22K)", rates.gold1gStr, sc, sx, sy, "gold", true);
  renderScallopedCrestCard(ctx, rightX, cardY, cardW, cardH, "Silver Rate", "(1GM)", rates.silver1gStr, sc, sx, sy, "silver", true);

  // --- CENTERED PHONE CAPSULE PILL ---
  const phonePillH = 104 * sy;
  const phonePillY = 1564 * sy;
  const phonePillMidY = phonePillY + phonePillH / 2;

  ctx.save();
  ctx.font = `bold ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const phoneTextW = ctx.measureText(phone).width;
  const phonePillW = Math.min(W - 96 * sx, Math.max(640 * sx, phoneTextW + 200 * sx));
  const phonePillX = cx - phonePillW / 2;

  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 18 * sc;
  const phonePillBg = ctx.createLinearGradient(phonePillX, phonePillY, phonePillX, phonePillY + phonePillH);
  phonePillBg.addColorStop(0, "rgba(40, 8, 12, 0.90)");
  phonePillBg.addColorStop(1, "rgba(22, 4, 7, 0.94)");
  ctx.fillStyle = phonePillBg;
  ctx.beginPath();
  roundRect(ctx, phonePillX, phonePillY, phonePillW, phonePillH, phonePillH / 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "#F5D37E";
  ctx.lineWidth = 2.6 * sc;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 244, 200, 0.35)";
  ctx.lineWidth = 1.2 * sc;
  ctx.beginPath();
  roundRect(ctx, phonePillX + 5 * sc, phonePillY + 5 * sy, phonePillW - 10 * sc, phonePillH - 10 * sy, (phonePillH - 10 * sy) / 2);
  ctx.stroke();

  // Phone Icon Badge inside Left of Pill
  const phoneIconR = 34 * sc;
  const phoneIconX = phonePillX + 56 * sx;
  drawVectorIconBadge(ctx, phoneIconX, phonePillMidY, phoneIconR, "phone", sc * 1.2, "#F5D37E");

  // Phone Number inside Pill
  drawFittedSingleLineText(
    ctx,
    phone,
    phoneIconX + phoneIconR + 24 * sx,
    phonePillMidY + 20 * sy,
    phonePillW - (phoneIconR * 2 + 110 * sx),
    58 * sc,
    36 * sc,
    "800",
    '"Plus Jakarta Sans", "Inter", sans-serif',
    "#FFE566",
    "left"
  );
  ctx.restore();

  // --- CENTERED ADDRESS ROW BELOW PHONE PILL ---
  const addrRowCenterY = 1744 * sy;
  const pinR = 32 * sc;
  const pinGap = 24 * sx;
  const maxAddrRowW = Math.min(W - 140 * sx, Math.max(phonePillW - 44 * sx, 680 * sx));
  const addressMaxW = maxAddrRowW - (pinR * 2 + pinGap);

  const cleanAddr = String(address || "").replace(/[\r\n]+/g, ", ").replace(/\s+/g, " ").trim();
  if (cleanAddr) {
    ctx.save();
    const addrWords = cleanAddr.split(" ").filter(Boolean);
    const wrapAddrLines = (size) => {
      ctx.font = `500 ${size}px "Inter", "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      const res = [];
      let cur = "";
      for (let i = 0; i < addrWords.length; i++) {
        const w = addrWords[i];
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= addressMaxW) {
          cur = test;
        } else {
          if (cur) res.push(cur);
          cur = w;
        }
      }
      if (cur) res.push(cur);
      return res;
    };

    let addrFontSize = Math.round(34 * sc);
    let addrLines = wrapAddrLines(addrFontSize);
    while (addrLines.length > 2 && addrFontSize > Math.round(22 * sc)) {
      addrFontSize -= 2;
      addrLines = wrapAddrLines(addrFontSize);
    }
    if (addrLines.length > 2) addrLines = addrLines.slice(0, 2);

    ctx.font = `500 ${addrFontSize}px "Inter", "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    let maxLineW = 0;
    addrLines.forEach((line) => {
      const lw = ctx.measureText(line).width;
      if (lw > maxLineW) maxLineW = lw;
    });

    const totalAddrRowW = pinR * 2 + pinGap + maxLineW;
    const rowStartX = cx - totalAddrRowW / 2;
    const pinX = rowStartX + pinR;
    const addressStartX = rowStartX + pinR * 2 + pinGap;

    drawVectorIconBadge(ctx, pinX, addrRowCenterY - 2 * sy, pinR, "pin", sc * 1.15, "#F5D37E");

    ctx.fillStyle = "#FFF8E7";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 6;
    const lineH = Math.round(addrFontSize * 1.28);
    const firstY = addrRowCenterY - ((addrLines.length - 1) * lineH) / 2;
    addrLines.forEach((line, idx) => {
      ctx.fillText(line, addressStartX, firstY + idx * lineH);
    });
    ctx.restore();
  }

  // --- BOTTOM FLORAL GOLD ORNAMENTAL DIVIDER ---
  drawRoyalBottomFloralDivider(ctx, cx, 1862 * sy, 360 * sx, sc);

  ctx.restore();
};

// ==============================
// TEMPLATE 2: Midnight Navy & Sapphire PTR Shield
// ==============================
const drawTemplate2_ModernMinimalist = (ctx, W, H, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg = null, rateNote = "") => {
  ctx.save();
  const sx = W / 1080, sy = H / 1920, sc = Math.min(sx, sy);
  const cx = W / 2;
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  const rates = getFormattedRates(livePrices);
  const phone = shopInfo?.phonePrimary || shopInfo?.phone || shopInfo?.whatsapp_no || "+91 99520 54493";
  const rawAddress = (shopInfo?.address || shopInfo?.fullAddress || shopInfo?.showroomAddress || "").trim();
  const rawCity = (shopInfo?.city || "").trim();
  let address = rawAddress;
  if (!address) {
    address = rawCity ? `${rawCity}, Tamil Nadu` : "Tuticorin, Tamil Nadu";
  } else if (rawCity && !address.toLowerCase().includes(rawCity.toLowerCase())) {
    address = `${address}, ${rawCity}`;
  }

  ctx.fillStyle = "rgba(2, 6, 20, 0.22)";
  ctx.fillRect(0, 0, W, H);

  // --- TOP HEADER LOGO & SHOP NAME (NO BACKGROUND COLOR) ---
  const topY = 25 * sy;
  const maxLogoW = 560 * sx, maxLogoH = 340 * sy;
  drawCenteredHeaderLogoAndShopName(ctx, W, topY, shopName, shopLogoImg, maxLogoW, maxLogoH, 68, sc, sx, sy, "#FFFFFF", "#7EB8FF");

  // --- SIDE-BY-SIDE SCALLOPED CREST CARDS & RATES HEADER ---
  const cardW = 325 * sx, cardH = 285 * sy, cardY = 1240 * sy;
  const leftX = cx - cardW - 18 * sx;
  const rightX = cx + 18 * sx;

  // RATES HEADER LINE
  const headerY = 1200 * sy;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.95)"; ctx.shadowBlur = 14 * sc;
  ctx.textAlign = "left"; ctx.fillStyle = "#FFFFFF"; ctx.font = `bold ${Math.round(40 * sc)}px Georgia, "Playfair Display", serif`;
  ctx.fillText("TODAY'S GOLD RATE", leftX, headerY);
  ctx.textAlign = "right"; ctx.fillStyle = "#7EB8FF"; ctx.font = `bold ${Math.round(34 * sc)}px "Outfit", "Inter", sans-serif`;
  ctx.fillText(dateStr, rightX + cardW, headerY);
  ctx.restore();

  // SIDE-BY-SIDE CARDS
  renderScallopedCrestCard(ctx, leftX, cardY, cardW, cardH, "Gold Rate", "1GM  22K", rates.gold1gStr, sc, sx, sy, "gold");
  renderScallopedCrestCard(ctx, rightX, cardY, cardW, cardH, "Silver Rate", "1GM", rates.silver1gStr, sc, sx, sy, "silver");

  // FOOTER SECTION (PHONE ON TOP, FULL SIZE ADDRESS, SMALL 916 HALLMARK BELOW IN CORNER)
  const fY = 1575 * sy;
  ctx.fillStyle = "#020718";
  ctx.fillRect(0, fY, W, H - fY);

  ctx.strokeStyle = "rgba(126, 184, 255, 0.45)";
  ctx.lineWidth = 1.6 * sc;
  ctx.beginPath();
  ctx.moveTo(60 * sx, fY);
  ctx.lineTo(W - 60 * sx, fY);
  ctx.stroke();

  const footerLeftX = 70 * sx;

  // 1. TOP LINE: Phone
  const phoneY = fY + 54 * sy;
  drawVectorIconBadge(ctx, footerLeftX, phoneY, 28 * sc, "phone", sc, "#7EB8FF");

  ctx.save();
  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(126, 184, 255, 0.6)";
  ctx.shadowBlur = 10 * sc;
  ctx.fillStyle = "#7EB8FF";
  ctx.font = `bold ${Math.round(68 * sc)}px "Inter", "Outfit", "Segoe UI", sans-serif`;
  ctx.fillText(phone, footerLeftX + 54 * sx, phoneY + 20 * sy);
  ctx.restore();

  // 2. MIDDLE LINE: Address covering full width, increased size
  const pinY = fY + 128 * sy;
  drawVectorIconBadge(ctx, footerLeftX, pinY + 8 * sy, 24 * sc, "pin", sc, "#7EB8FF");

  const addressStartX = footerLeftX + 54 * sx;
  const addressMaxW = W - addressStartX - 70 * sx;

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = "#F8FAFC";
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 8 * sc;
  drawShowroomAddress(ctx, address, addressStartX, pinY + 14 * sy, addressMaxW, sc, 2);
  ctx.restore();

  // 3. BELOW ADDRESS: Small 916 Hallmark Logo in Bottom Corner
  const hallmarkCenterX = W - 110 * sx;
  const hallmarkCenterY = H - 52 * sy;
  drawRealBIS916Hallmark(ctx, hallmarkCenterX, hallmarkCenterY, sc * 0.48, "glass", hallmarkImg);

  const btmSlvGrad = ctx.createLinearGradient(0, 0, W, 0);
  btmSlvGrad.addColorStop(0, "rgba(180,200,255,0)"); btmSlvGrad.addColorStop(0.5, "rgba(220,235,255,0.9)"); btmSlvGrad.addColorStop(1, "rgba(180,200,255,0)");
  ctx.fillStyle = btmSlvGrad; ctx.fillRect(0, H - 6 * sy, W, 6 * sy);
  ctx.restore();
};

// ==============================
// SHARED HELPERS FOR TEMPLATES 3 & 4
// ==============================
const getTenantFooterDetails = (shopInfo) => {
  const phone = shopInfo?.phonePrimary || shopInfo?.phone || shopInfo?.whatsapp_no || "+91 99520 54493";
  const rawAddress = (shopInfo?.address || shopInfo?.fullAddress || shopInfo?.showroomAddress || "").trim();
  const rawCity = (shopInfo?.city || "").trim();
  let address = rawAddress;
  if (!address) {
    address = rawCity ? `${rawCity}, Tamil Nadu` : "Tuticorin, Tamil Nadu";
  } else if (rawCity && !address.toLowerCase().includes(rawCity.toLowerCase())) {
    address = `${address}, ${rawCity}`;
  }
  return { phone, address };
};

const drawPillLabel = (ctx, x, y, w, h, r, fillStyle, strokeStyle, strokeWidth, text, textColor, font) => {
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
  ctx.fillStyle = textColor;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
};

const drawFittedSingleLineText = (ctx, text, x, y, maxW, baseSize, minSize, fontPrefix, fontSuffix, color, align = "left") => {
  ctx.save();
  let size = Math.round(baseSize);
  ctx.font = `${fontPrefix} ${size}px ${fontSuffix}`;
  let measured = ctx.measureText(text).width;
  if (measured > maxW && measured > 0) {
    size = Math.max(Math.round(minSize), Math.floor(size * (maxW / measured)));
    ctx.font = `${fontPrefix} ${size}px ${fontSuffix}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
};

const drawWrappedFooterAddress = (ctx, addressText, startX, centerY, maxWidth, baseSize, minSize, maxLines, color = "#F8FAFC") => {
  if (!addressText) return;
  const cleanText = String(addressText).replace(/[\r\n]+/g, ", ").replace(/\s+/g, " ").trim();
  if (!cleanText) return;

  const words = cleanText.split(" ").filter(Boolean);
  const getLinesForSize = (size) => {
    ctx.font = `500 ${size}px "Inter", "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    const resLines = [];
    let curLine = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width <= maxWidth) {
        curLine = test;
      } else {
        if (curLine) resLines.push(curLine);
        curLine = w;
      }
    }
    if (curLine) resLines.push(curLine);
    return resLines;
  };

  let fontSize = Math.round(baseSize);
  let lines = getLinesForSize(fontSize);
  while (lines.length > maxLines && fontSize > Math.round(minSize)) {
    fontSize -= 2;
    lines = getLinesForSize(fontSize);
  }
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
  }

  ctx.save();
  ctx.font = `500 ${fontSize}px "Inter", "Plus Jakarta Sans", "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 6;
  const lineH = Math.round(fontSize * 1.28);
  const firstY = centerY - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, startX, firstY + idx * lineH);
  });
  ctx.restore();
};

const drawHorizontalThreePartFooter = (ctx, W, H, fY, phone, address, hallmarkImg, sc, sx, sy, bgColor = "#090B0C") => {
  const footerH = H - fY;
  const footerCenterY = fY + footerH / 2;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, fY, W, footerH);

  // Top Gold Line
  ctx.strokeStyle = "#D4AF37";
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(0, fY);
  ctx.lineTo(W, fY);
  ctx.stroke();

  // Left: BIS 916 Hallmark
  drawRealBIS916Hallmark(ctx, 118 * sx, footerCenterY, sc * 0.56, "dark", hallmarkImg);

  // Center: Phone Icon + Phone Number
  const phoneIconX = 258 * sx;
  drawVectorIconBadge(ctx, phoneIconX, footerCenterY, 22 * sc, "phone", sc, "#FFFFFF");

  drawFittedSingleLineText(
    ctx,
    phone,
    phoneIconX + 34 * sx,
    footerCenterY + 14 * sy,
    330 * sx,
    42 * sc,
    26 * sc,
    "700",
    '"Inter", "Plus Jakarta Sans", sans-serif',
    "#FFFFFF",
    "left"
  );

  // Right: Wrapped Address
  const addrStartX = 640 * sx;
  const addrMaxW = W - addrStartX - 32 * sx;
  drawWrappedFooterAddress(ctx, address, addrStartX, footerCenterY, addrMaxW, 28 * sc, 20 * sc, 3, "#F1F5F9");
};

const drawCalendarVectorIcon = (ctx, centerX, centerY, size, color = "#F5D37E") => {
  ctx.save();
  ctx.translate(centerX, centerY);
  const half = size / 2;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.085);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Outer calendar body
  ctx.beginPath();
  roundRect(ctx, -half, -half * 0.82, size, size * 0.92, size * 0.16);
  ctx.stroke();

  // Top header separator line
  ctx.beginPath();
  ctx.moveTo(-half, -half * 0.34);
  ctx.lineTo(half, -half * 0.34);
  ctx.stroke();

  // Top binder rings
  ctx.beginPath();
  ctx.moveTo(-half * 0.45, -half * 1.02);
  ctx.lineTo(-half * 0.45, -half * 0.65);
  ctx.moveTo(half * 0.45, -half * 1.02);
  ctx.lineTo(half * 0.45, -half * 0.65);
  ctx.stroke();

  // Date grid dots (3x2)
  const dotR = Math.max(1.3, size * 0.068);
  const cols = [-half * 0.48, 0, half * 0.48];
  const rows = [half * 0.02, half * 0.44];
  rows.forEach((ry) => {
    cols.forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, ry, dotR, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();
};

const drawSolidMapPinIcon = (ctx, centerX, centerY, size, color = "#F5D37E", innerColor = "#090B0C") => {
  ctx.save();
  ctx.translate(centerX, centerY);
  const r = size * 0.34;
  const topY = -size * 0.14;
  const tipY = size * 0.48;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, topY, r, Math.PI * 0.82, Math.PI * 0.18, false);
  ctx.quadraticCurveTo(r * 0.92, topY + r * 1.1, 0, tipY);
  ctx.quadraticCurveTo(-r * 0.92, topY + r * 1.1, -r * Math.cos(Math.PI * 0.18), topY + r * Math.sin(Math.PI * 0.18));
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = innerColor;
  ctx.beginPath();
  ctx.arc(0, topY, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const drawFooterDiamondFlourish = (ctx, cx, y, halfSpan, sc, color = "#D4AF37") => {
  ctx.save();
  const ds = 10 * sc;

  // Center open diamond
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2 * sc;
  ctx.beginPath();
  ctx.moveTo(cx, y - ds);
  ctx.lineTo(cx + ds, y);
  ctx.lineTo(cx, y + ds);
  ctx.lineTo(cx - ds, y);
  ctx.closePath();
  ctx.stroke();

  // Symmetrical curved gold filigree wings fading outward
  [-1, 1].forEach((dir) => {
    const startX = cx + dir * (ds + 10 * sc);
    const endX = cx + dir * halfSpan;
    const grad = ctx.createLinearGradient(startX, y, endX, y);
    grad.addColorStop(0, "rgba(245, 211, 126, 0.9)");
    grad.addColorStop(0.55, "rgba(212, 175, 55, 0.65)");
    grad.addColorStop(1, "rgba(212, 175, 55, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.bezierCurveTo(
      cx + dir * (ds + halfSpan * 0.25),
      y - 10 * sc,
      cx + dir * (halfSpan * 0.65),
      y + 7 * sc,
      endX,
      y - 1 * sc
    );
    ctx.stroke();
  });
  ctx.restore();
};

const getDayOrdinalSuffix = (day) => {
  if (day >= 11 && day <= 13) return "th";
  switch (day % 10) {
    case 1: return "st";
    case 2: return "nd";
    case 3: return "rd";
    default: return "th";
  }
};

const drawRateCircleMedallion = (ctx, cxPos, cyPos, radius, topLabel, priceStr, bottomLabel, sc, isBig = false) => {
  ctx.save();

  // Circle Shadow & Radial Emerald Fill
  ctx.shadowColor = "rgba(0, 0, 0, 0.68)";
  ctx.shadowBlur = 22 * sc;
  ctx.shadowOffsetY = 8 * sc;

  const radGrad = ctx.createRadialGradient(cxPos, cyPos - radius * 0.15, radius * 0.1, cxPos, cyPos, radius);
  radGrad.addColorStop(0, "#08421A");
  radGrad.addColorStop(0.68, "#04260E");
  radGrad.addColorStop(1, "#021306");

  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cxPos, cyPos, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Metallic Gold Border
  const ringGrad = ctx.createLinearGradient(cxPos - radius, cyPos - radius, cxPos + radius, cyPos + radius);
  ringGrad.addColorStop(0, "#FFE680");
  ringGrad.addColorStop(0.5, "#D4AF37");
  ringGrad.addColorStop(1, "#9E7B15");

  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = (isBig ? 3.5 : 2.8) * sc;
  ctx.beginPath();
  ctx.arc(cxPos, cyPos, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Typography Inside Circle
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";

  const topSize = Math.round((isBig ? 40 : 30) * sc);
  ctx.font = `500 ${topSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(topLabel, cxPos, cyPos - radius * 0.48);

  const basePriceSize = isBig ? 58 : 44;
  const minPriceSize = isBig ? 36 : 28;
  drawFittedSingleLineText(
    ctx,
    priceStr,
    cxPos,
    cyPos + (isBig ? 4 : 2) * sc,
    radius * 1.64,
    basePriceSize * sc,
    minPriceSize * sc,
    "800",
    '"Plus Jakarta Sans", "Inter", sans-serif',
    "#FFFFFF",
    "center"
  );

  const btmSize = Math.round((isBig ? 42 : 30) * sc);
  ctx.font = `${bottomLabel === "SILVER" ? 800 : 600} ${btmSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(bottomLabel, cxPos, cyPos + radius * 0.50);

  ctx.restore();
};

// ==============================
// TEMPLATE 2 (Image Box 2): Emerald Orbit Showcase (Floating Rate Circles & Lower Brand Block)
// ==============================
const drawTemplate2_CircularOrbit = (ctx, W, H, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg = null, _rateNote = "") => {
  ctx.save();
  const sx = W / 1080, sy = H / 1920, sc = Math.min(sx, sy);
  const cx = W / 2;
  const now = new Date();
  const dayNum = now.getDate();
  const dayStr = String(dayNum).padStart(2, "0");
  const ordinal = getDayOrdinalSuffix(dayNum);
  const monthFull = now.toLocaleDateString("en-IN", { month: "long" }).toUpperCase();
  const yearStr = String(now.getFullYear());
  const rates = getFormattedRates(livePrices);
  const { phone, address } = getTenantFooterDetails(shopInfo);

  // Subtle top & bottom readability scrims
  const topScrim = ctx.createLinearGradient(0, 0, 0, 420 * sy);
  topScrim.addColorStop(0, "rgba(10, 6, 3, 0.56)");
  topScrim.addColorStop(0.65, "rgba(10, 6, 3, 0.22)");
  topScrim.addColorStop(1, "rgba(10, 6, 3, 0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 420 * sy);

  const bottomScrim = ctx.createLinearGradient(0, 1180 * sy, 0, 1755 * sy);
  bottomScrim.addColorStop(0, "rgba(10, 6, 3, 0)");
  bottomScrim.addColorStop(0.45, "rgba(10, 6, 3, 0.45)");
  bottomScrim.addColorStop(1, "rgba(10, 6, 3, 0.85)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 1180 * sy, W, 575 * sy);

  // --- TOP HEADER: "TODAY'S GOLD RATE" & "03rd DECEMBER 2026" ---
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
  ctx.shadowBlur = 12 * sc;
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 ${Math.round(35 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText("TODAY'S GOLD RATE", cx, 92 * sy);

  // Ordinal Date centered as a single crisp line
  const restDateStr = ` ${monthFull} ${yearStr}`;
  ctx.font = `700 ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const dayW = ctx.measureText(dayStr).width;
  const restW = ctx.measureText(restDateStr).width;
  ctx.font = `700 ${Math.round(34 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const ordW = ctx.measureText(ordinal).width;

  const totalDateW = dayW + ordW + restW;
  const maxDateW = W - 80 * sx;
  const dateScale = totalDateW > maxDateW ? maxDateW / totalDateW : 1;

  const dateY = 160 * sy;
  const startDateX = cx - (totalDateW * dateScale) / 2;
  ctx.textAlign = "left";

  ctx.font = `700 ${Math.round(58 * sc * dateScale)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(dayStr, startDateX, dateY);

  ctx.font = `700 ${Math.round(34 * sc * dateScale)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(ordinal, startDateX + dayW * dateScale, dateY - 4 * sy);

  ctx.font = `700 ${Math.round(58 * sc * dateScale)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(restDateStr, startDateX + (dayW + ordW) * dateScale, dateY);
  ctx.restore();

  // --- 2 SIDE-BY-SIDE CIRCULAR RATE MEDALLIONS (1GM Gold & 1GM Silver) ---
  drawRateCircleMedallion(ctx, cx - 200 * sx, 445 * sy, 172 * sc, "1GM", rates.gold1gStr, "22K", sc, true);
  drawRateCircleMedallion(ctx, cx + 200 * sx, 445 * sy, 172 * sc, "1GM", rates.silver1gStr, "SILVER", sc, true);

  // --- LOWER-MIDDLE CENTERED SHOWROOM LOGO & NAME ---
  drawCenteredHeaderLogoAndShopName(ctx, W, 1280 * sy, shopName, shopLogoImg, 480 * sx, 280 * sy, 62, sc, sx, sy, (c, cxPos) => {
    const nameGrad = c.createLinearGradient(cxPos - 180 * sx, 0, cxPos + 180 * sx, 0);
    nameGrad.addColorStop(0, "#FFE566");
    nameGrad.addColorStop(0.5, "#FFF6D4");
    nameGrad.addColorStop(1, "#D4AF37");
    return nameGrad;
  }, "#FFE566");

  // --- HORIZONTAL 3-PART FOOTER ---
  drawHorizontalThreePartFooter(ctx, W, H, 1755 * sy, phone, address, hallmarkImg, sc, sx, sy, "#120B07");

  ctx.restore();
};

// ==============================
// TEMPLATE 3: Emerald Gold Rate Banner (Bottom Date & 2-Column Dashed Rate Strip)
// ==============================
const drawTemplate3_BridalEmerald = (ctx, W, H, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg = null, rateNote = "") => {
  ctx.save();
  const sx = W / 1080, sy = H / 1920, sc = Math.min(sx, sy);
  const now = new Date();
  const dayStr = String(now.getDate()).padStart(2, "0");
  const monthStr = now.toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
  const yearStr = String(now.getFullYear());
  const rates = getFormattedRates(livePrices);
  const { phone, address } = getTenantFooterDetails(shopInfo);

  // Subtle top & bottom readability scrims so the middle background image stays vivid
  const topScrim = ctx.createLinearGradient(0, 0, 0, 420 * sy);
  topScrim.addColorStop(0, "rgba(1, 24, 16, 0.62)");
  topScrim.addColorStop(0.65, "rgba(1, 24, 16, 0.25)");
  topScrim.addColorStop(1, "rgba(1, 24, 16, 0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 420 * sy);

  const bottomScrim = ctx.createLinearGradient(0, 1260 * sy, 0, H);
  bottomScrim.addColorStop(0, "rgba(1, 18, 12, 0)");
  bottomScrim.addColorStop(0.35, "rgba(1, 18, 12, 0.52)");
  bottomScrim.addColorStop(0.7, "rgba(1, 18, 12, 0.78)");
  bottomScrim.addColorStop(1, "rgba(1, 14, 10, 0.92)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 1260 * sy, W, H - 1260 * sy);

  // --- TOP HEADER LOGO & SHOP NAME ---
  const topY = 25 * sy;
  const maxLogoW = 480 * sx, maxLogoH = 280 * sy;
  drawCenteredHeaderLogoAndShopName(ctx, W, topY, shopName, shopLogoImg, maxLogoW, maxLogoH, 64, sc, sx, sy, (c, cxPos) => {
    const nameGrad = c.createLinearGradient(cxPos - 180 * sx, 0, cxPos + 180 * sx, 0);
    nameGrad.addColorStop(0, "#FFE566");
    nameGrad.addColorStop(0.5, "#FFF6D4");
    nameGrad.addColorStop(1, "#D4AF37");
    return nameGrad;
  }, "#FFE566");

  // --- DATE & "Today's GOLD RATE" ROW (Positioned below showcase, above footer) ---
  const rowBaseY = 1460 * sy;
  const leftMargin = 62 * sx;
  const rightMargin = W - 62 * sx;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
  ctx.shadowBlur = 12 * sc;
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Left: Big Day + Stacked Month & Year
  ctx.font = `900 ${Math.round(134 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(dayStr, leftMargin, rowBaseY);
  const dayW = ctx.measureText(dayStr).width;

  const stackX = leftMargin + dayW + 14 * sx;
  ctx.font = `800 ${Math.round(46 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(monthStr, stackX, rowBaseY - 52 * sy);
  ctx.fillText(yearStr, stackX, rowBaseY - 4 * sy);

  // Right: "Today's" over "GOLD RATE"
  ctx.font = `800 ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const goldWordW = ctx.measureText("GOLD").width;
  ctx.font = `300 ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const rateWordW = ctx.measureText(" RATE").width;
  const titleBlockStartX = rightMargin - (goldWordW + rateWordW);

  ctx.font = `400 ${Math.round(44 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText("Today's", titleBlockStartX, rowBaseY - 62 * sy);

  ctx.font = `800 ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText("GOLD", titleBlockStartX, rowBaseY - 4 * sy);

  ctx.font = `300 ${Math.round(58 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(" RATE", titleBlockStartX + goldWordW, rowBaseY - 4 * sy);
  ctx.restore();

  // --- 2-COLUMN GOLD-BORDERED RATE BAR ---
  const boxX = 60 * sx;
  const boxY = 1496 * sy;
  const boxW = W - 120 * sx;
  const boxH = 166 * sy;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 18 * sc;
  ctx.shadowOffsetY = 6 * sc;

  const boxBgGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  boxBgGrad.addColorStop(0, "rgba(4, 38, 28, 0.80)");
  boxBgGrad.addColorStop(0.5, "rgba(2, 26, 19, 0.86)");
  boxBgGrad.addColorStop(1, "rgba(4, 34, 24, 0.80)");
  ctx.fillStyle = boxBgGrad;
  ctx.beginPath();
  roundRect(ctx, boxX, boxY, boxW, boxH, 22 * sc);
  ctx.fill();
  ctx.shadowBlur = 0;

  const borderGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  borderGrad.addColorStop(0, "#FDE68A");
  borderGrad.addColorStop(0.5, "#D4AF37");
  borderGrad.addColorStop(1, "#F5E6B3");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2.6 * sc;
  ctx.stroke();
  ctx.restore();

  // Vertical Dashed Divider (2-Column Layout)
  const colW = boxW / 2;
  const divX = boxX + colW;
  ctx.save();
  ctx.strokeStyle = "rgba(245, 230, 179, 0.85)";
  ctx.lineWidth = 4.5 * sc;
  ctx.setLineDash([7 * sc, 7 * sc]);
  ctx.beginPath();
  ctx.moveTo(divX, boxY + 18 * sy);
  ctx.lineTo(divX, boxY + boxH - 18 * sy);
  ctx.stroke();
  ctx.restore();

  // 2 Rate Columns (1GM 22K Gold & 1GM Silver)
  const cols = [
    { pill: "1GM", pillBg: "#F3D3AD", pillColor: "#1A0E03", sub: "22K", price: rates.gold1gStr, priceColor: "#FDE047" },
    { pill: "1GM", pillBg: "#E2E0EA", pillColor: "#0F172A", sub: "SILVER", price: rates.silver1gStr, priceColor: "#FFFFFF" },
  ];

  cols.forEach((col, i) => {
    const colStartX = boxX + i * colW + 48 * sx;
    const pillW = 88 * sx;
    const pillH = 38 * sy;
    const pillY = boxY + 22 * sy;

    drawPillLabel(
      ctx,
      colStartX,
      pillY,
      pillW,
      pillH,
      10 * sc,
      col.pillBg,
      null,
      0,
      col.pill,
      col.pillColor,
      `700 ${Math.round(24 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`
    );

    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = col.sub === "SILVER"
      ? `700 ${Math.round(28 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`
      : `800 ${Math.round(33 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(col.sub, colStartX + pillW + 16 * sx, pillY + pillH / 2 + 1);
    ctx.restore();

    drawFittedSingleLineText(
      ctx,
      col.price,
      colStartX,
      boxY + 132 * sy,
      colW - 52 * sx,
      56 * sc,
      34 * sc,
      "700",
      '"Plus Jakarta Sans", "Inter", sans-serif',
      col.priceColor,
      "left"
    );
  });

  // --- BOTTOM FOOTER (PHONE, ADDRESS LEFT; BIS 916 HALLMARK RIGHT) ---
  const footerLeftX = 56 * sx;
  const phoneY = 1730 * sy;
  drawVectorIconBadge(ctx, footerLeftX, phoneY, 22 * sc, "phone", sc, "#FFE566");

  drawFittedSingleLineText(
    ctx,
    phone,
    footerLeftX + 42 * sx,
    phoneY + 14 * sy,
    W - (footerLeftX + 42 * sx) - 260 * sx,
    44 * sc,
    30 * sc,
    "700",
    '"Inter", "Plus Jakarta Sans", sans-serif',
    "#FFFFFF",
    "left"
  );

  const pinY = 1796 * sy;
  drawVectorIconBadge(ctx, footerLeftX, pinY + 8 * sy, 22 * sc, "pin", sc, "#D4AF37");

  const addrStartX = footerLeftX + 42 * sx;
  const addrMaxW = W - addrStartX - 265 * sx;
  drawWrappedFooterAddress(ctx, address, addrStartX, pinY + 26 * sy, addrMaxW, 34 * sc, 24 * sc, 2, "#F8FAFC");

  // Bottom-Right BIS 916 Hallmark
  drawRealBIS916Hallmark(ctx, W - 122 * sx, H - 64 * sy, sc * 0.52, "emerald", hallmarkImg);

  ctx.restore();
};

// ==============================
// TEMPLATE 4: Obsidian Glass Showcase (Bottom Pill Date + Centered 2-Col Rate Box + 2-Part Footer)
// ==============================
const drawTemplate4_SolitaireDark = (ctx, W, H, shopName, shopLogoImg, livePrices, shopInfo, _hallmarkImg = null, _rateNote = "") => {
  ctx.save();
  const sx = W / 1080, sy = H / 1920, sc = Math.min(sx, sy);
  const cx = W / 2;
  const now = new Date();
  const dayStr = String(now.getDate()).padStart(2, "0");
  const fullMonth = now.toLocaleDateString("en-IN", { month: "long" });
  const yearStr = String(now.getFullYear());
  const formattedFullDate = `${dayStr} - ${fullMonth} - ${yearStr}`;
  const rates = getFormattedRates(livePrices);
  const { phone, address } = getTenantFooterDetails(shopInfo);

  // Top readability scrim
  const topScrim = ctx.createLinearGradient(0, 0, 0, 420 * sy);
  topScrim.addColorStop(0, "rgba(6, 10, 10, 0.62)");
  topScrim.addColorStop(0.65, "rgba(6, 10, 10, 0.25)");
  topScrim.addColorStop(1, "rgba(6, 10, 10, 0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 420 * sy);

  // Lower readability scrim above footer
  const midBottomScrim = ctx.createLinearGradient(0, 1280 * sy, 0, 1738 * sy);
  midBottomScrim.addColorStop(0, "rgba(5, 10, 9, 0)");
  midBottomScrim.addColorStop(0.5, "rgba(5, 10, 9, 0.45)");
  midBottomScrim.addColorStop(1, "rgba(5, 10, 9, 0.80)");
  ctx.fillStyle = midBottomScrim;
  ctx.fillRect(0, 1280 * sy, W, 458 * sy);

  // --- TOP HEADER LOGO & SHOP NAME ---
  const topY = 25 * sy;
  const maxLogoW = 480 * sx, maxLogoH = 280 * sy;
  drawCenteredHeaderLogoAndShopName(ctx, W, topY, shopName, shopLogoImg, maxLogoW, maxLogoH, 64, sc, sx, sy, (c, cxPos) => {
    const nameGrad = c.createLinearGradient(cxPos - 180 * sx, 0, cxPos + 180 * sx, 0);
    nameGrad.addColorStop(0, "#FFE566");
    nameGrad.addColorStop(0.5, "#FFF6D4");
    nameGrad.addColorStop(1, "#D4AF37");
    return nameGrad;
  }, "#FDE68A");

  // --- FLOATING DATE PILL WITH CALENDAR ICON & FLANKING GOLD LINES ---
  const dateTabW = 500 * sx;
  const dateTabH = 54 * sy;
  const dateTabX = cx - dateTabW / 2;
  const dateTabY = 1386 * sy;
  const dateMidY = dateTabY + dateTabH / 2;

  // Flanking fading gold lines extending from pill sides
  ctx.save();
  const leftPillLine = ctx.createLinearGradient(96 * sx, dateMidY, dateTabX - 4 * sx, dateMidY);
  leftPillLine.addColorStop(0, "rgba(212, 175, 55, 0)");
  leftPillLine.addColorStop(1, "rgba(245, 224, 155, 0.85)");
  ctx.strokeStyle = leftPillLine;
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(96 * sx, dateMidY);
  ctx.lineTo(dateTabX - 4 * sx, dateMidY);
  ctx.stroke();

  const rightPillLine = ctx.createLinearGradient(dateTabX + dateTabW + 4 * sx, dateMidY, W - 96 * sx, dateMidY);
  rightPillLine.addColorStop(0, "rgba(245, 224, 155, 0.85)");
  rightPillLine.addColorStop(1, "rgba(212, 175, 55, 0)");
  ctx.strokeStyle = rightPillLine;
  ctx.beginPath();
  ctx.moveTo(dateTabX + dateTabW + 4 * sx, dateMidY);
  ctx.lineTo(W - 96 * sx, dateMidY);
  ctx.stroke();

  // Capsule pill container
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 14 * sc;
  ctx.fillStyle = "rgba(12, 22, 18, 0.88)";
  ctx.beginPath();
  roundRect(ctx, dateTabX, dateTabY, dateTabW, dateTabH, dateTabH / 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  const pillBorderGrad = ctx.createLinearGradient(dateTabX, dateTabY, dateTabX + dateTabW, dateTabY);
  pillBorderGrad.addColorStop(0, "rgba(212, 175, 55, 0.7)");
  pillBorderGrad.addColorStop(0.5, "#F5E6B3");
  pillBorderGrad.addColorStop(1, "rgba(212, 175, 55, 0.7)");
  ctx.strokeStyle = pillBorderGrad;
  ctx.lineWidth = 1.8 * sc;
  ctx.stroke();

  // Calendar icon + Date text centered inside pill
  const calSize = 30 * sc;
  const calGap = 20 * sx;
  ctx.font = `500 ${Math.round(28 * sc)}px Georgia, "Playfair Display", serif`;
  const dateTextW = ctx.measureText(formattedFullDate).width;
  const totalContentW = calSize + calGap + dateTextW;
  const contentStartX = cx - totalContentW / 2;

  drawCalendarVectorIcon(ctx, contentStartX + calSize / 2, dateMidY, calSize, "#F5D37E");

  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(formattedFullDate, contentStartX + calSize + calGap, dateMidY + 1);
  ctx.restore();

  // --- FLOATING 2-COLUMN GLASS RATE BOX ---
  const boxX = 92 * sx;
  const boxY = 1460 * sy;
  const boxW = W - 184 * sx;
  const boxH = 238 * sy;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 22 * sc;
  ctx.shadowOffsetY = 8 * sc;
  const boxBg = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
  boxBg.addColorStop(0, "rgba(16, 28, 23, 0.82)");
  boxBg.addColorStop(1, "rgba(8, 15, 12, 0.90)");
  ctx.fillStyle = boxBg;
  ctx.beginPath();
  roundRect(ctx, boxX, boxY, boxW, boxH, 26 * sc);
  ctx.fill();
  ctx.shadowBlur = 0;

  const boxBorderGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  boxBorderGrad.addColorStop(0, "#FFF3C4");
  boxBorderGrad.addColorStop(0.35, "#D4AF37");
  boxBorderGrad.addColorStop(0.7, "#F5E6B3");
  boxBorderGrad.addColorStop(1, "#B58926");
  ctx.strokeStyle = boxBorderGrad;
  ctx.lineWidth = 2.4 * sc;
  ctx.stroke();
  ctx.restore();

  // Box Header: Flanking Gold Lines + "TODAY'S GOLD RATE"
  ctx.save();
  const hdrY = boxY + 46 * sy;
  ctx.font = `600 ${Math.round(28 * sc)}px Georgia, "Playfair Display", serif`;
  const hdrText = "TODAY'S GOLD RATE";
  const hdrW = ctx.measureText(hdrText).width;
  const hdrLineY = hdrY - 9 * sy;

  const leftHdrLine = ctx.createLinearGradient(boxX + 44 * sx, hdrLineY, cx - hdrW / 2 - 22 * sx, hdrLineY);
  leftHdrLine.addColorStop(0, "rgba(212, 175, 55, 0)");
  leftHdrLine.addColorStop(1, "rgba(245, 224, 155, 0.8)");
  ctx.strokeStyle = leftHdrLine;
  ctx.lineWidth = 1.6 * sc;
  ctx.beginPath();
  ctx.moveTo(boxX + 44 * sx, hdrLineY);
  ctx.lineTo(cx - hdrW / 2 - 22 * sx, hdrLineY);
  ctx.stroke();

  const rightHdrLine = ctx.createLinearGradient(cx + hdrW / 2 + 22 * sx, hdrLineY, boxX + boxW - 44 * sx, hdrLineY);
  rightHdrLine.addColorStop(0, "rgba(245, 224, 155, 0.8)");
  rightHdrLine.addColorStop(1, "rgba(212, 175, 55, 0)");
  ctx.strokeStyle = rightHdrLine;
  ctx.beginPath();
  ctx.moveTo(cx + hdrW / 2 + 22 * sx, hdrLineY);
  ctx.lineTo(boxX + boxW - 44 * sx, hdrLineY);
  ctx.stroke();

  ctx.fillStyle = "#F8F1DC";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(hdrText, cx, hdrY);
  ctx.restore();

  // Solid Vertical Gold Divider (2-Column Layout)
  const colW = boxW / 2;
  const divX = boxX + colW;
  ctx.save();
  const divGrad = ctx.createLinearGradient(divX, boxY + 74 * sy, divX, boxY + boxH - 24 * sy);
  divGrad.addColorStop(0, "rgba(212, 175, 55, 0.2)");
  divGrad.addColorStop(0.5, "rgba(245, 224, 155, 0.82)");
  divGrad.addColorStop(1, "rgba(212, 175, 55, 0.2)");
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(divX, boxY + 74 * sy);
  ctx.lineTo(divX, boxY + boxH - 24 * sy);
  ctx.stroke();
  ctx.restore();

  // 2 Centered Rate Columns inside Glass Box (1GM 22K Gold & 1GM Silver)
  const leftColCx = boxX + colW / 2;
  const rightColCx = boxX + colW + colW / 2;
  const labelY = boxY + 106 * sy;

  // Left Column Header: Centered "1GM" + "22K" Gold Pill
  ctx.save();
  ctx.font = `700 ${Math.round(27 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const gmLabelW = ctx.measureText("1GM").width;
  const pillW = 68 * sx;
  const pillH = 32 * sy;
  const pillGap = 12 * sx;
  const leftHeaderStartX = leftColCx - (gmLabelW + pillGap + pillW) / 2;

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("1GM", leftHeaderStartX, labelY);

  const pillGrad = ctx.createLinearGradient(leftHeaderStartX + gmLabelW + pillGap, labelY - pillH / 2, leftHeaderStartX + gmLabelW + pillGap, labelY + pillH / 2);
  pillGrad.addColorStop(0, "#9E7628");
  pillGrad.addColorStop(1, "#5C4012");
  drawPillLabel(
    ctx,
    leftHeaderStartX + gmLabelW + pillGap,
    labelY - pillH / 2,
    pillW,
    pillH,
    8 * sc,
    pillGrad,
    "rgba(245, 211, 126, 0.75)",
    1.5 * sc,
    "22K",
    "#FFF8E1",
    `700 ${Math.round(20 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`
  );
  ctx.restore();

  // Left Column Price (Centered)
  drawFittedSingleLineText(
    ctx,
    rates.gold1gStr,
    leftColCx,
    boxY + 190 * sy,
    colW - 48 * sx,
    62 * sc,
    36 * sc,
    "800",
    '"Plus Jakarta Sans", "Inter", sans-serif',
    "#FFFFFF",
    "center"
  );

  // Right Column Header: Centered "1GM SILVER"
  ctx.save();
  ctx.fillStyle = "rgba(248, 250, 252, 0.94)";
  ctx.font = `600 ${Math.round(27 * sc)}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("1GM SILVER", rightColCx, labelY);
  ctx.restore();

  // Right Column Price (Centered)
  drawFittedSingleLineText(
    ctx,
    rates.silver1gStr,
    rightColCx,
    boxY + 190 * sy,
    colW - 48 * sx,
    62 * sc,
    36 * sc,
    "800",
    '"Plus Jakarta Sans", "Inter", sans-serif',
    "#FFFFFF",
    "center"
  );

  // --- OBSIDIAN 2-PART FOOTER BAR (Phone Left | Divider | Pin + Address Right + Bottom Flourish) ---
  const fY = 1738 * sy;
  const footerH = H - fY;
  const rowCenterY = fY + 70 * sy;

  ctx.fillStyle = "#090B0C";
  ctx.fillRect(0, fY, W, footerH);

  const footerTopGrad = ctx.createLinearGradient(0, fY, W, fY);
  footerTopGrad.addColorStop(0, "rgba(212, 175, 55, 0.15)");
  footerTopGrad.addColorStop(0.5, "#F5D37E");
  footerTopGrad.addColorStop(1, "rgba(212, 175, 55, 0.15)");
  ctx.strokeStyle = footerTopGrad;
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(0, fY);
  ctx.lineTo(W, fY);
  ctx.stroke();

  // Left: Large Gold Phone Icon + White Phone Number
  const phoneIconRadius = 34 * sc;
  const phoneIconX = 86 * sx;
  drawVectorIconBadge(ctx, phoneIconX, rowCenterY, phoneIconRadius, "phone", sc * 1.25, "#F5D37E");

  drawFittedSingleLineText(
    ctx,
    phone,
    phoneIconX + phoneIconRadius + 20 * sx,
    rowCenterY + 14 * sy,
    354 * sx,
    42 * sc,
    26 * sc,
    "700",
    '"Inter", "Plus Jakarta Sans", sans-serif',
    "#FFFFFF",
    "left"
  );

  // Center Vertical Divider
  ctx.save();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.lineWidth = 2.2 * sc;
  ctx.beginPath();
  ctx.moveTo(516 * sx, rowCenterY - 40 * sy);
  ctx.lineTo(516 * sx, rowCenterY + 40 * sy);
  ctx.stroke();
  ctx.restore();

  // Right: Gold Map Pin + Wrapped Address
  drawSolidMapPinIcon(ctx, 560 * sx, rowCenterY - 2 * sy, 34 * sc, "#F5D37E", "#090B0C");

  const addrStartX = 594 * sx;
  const addrMaxW = W - addrStartX - 42 * sx;
  drawWrappedFooterAddress(ctx, address, addrStartX, rowCenterY, addrMaxW, 27 * sc, 19 * sc, 3, "#F1F5F9");

  // Bottom Ornamental Diamond Flourish
  drawFooterDiamondFlourish(ctx, cx, H - 28 * sy, 190 * sx, sc, "#D4AF37");

  ctx.restore();
};

/**
 * Renders the Festival Poster Overlay:
 * Overlays Showroom Logo & Name in the exact header location as WhatsApp status cards,
 * and overlays Showroom Contact & BIS 916 Hallmark emblem at the bottom.
 */
const drawFestivalPosterOverlay = (ctx, W, H, shopName, shopLogoImg = null, shopInfo = {}, hallmarkImg = null) => {
  ctx.save();
  const sc = W / 1080;
  const sx = W / 1080;
  const sy = H / 1920;

  // 1. Center Top Header Logo & Shop Name (NO BACKGROUND COLOR)
  const topY = 25 * sy;
  const maxLogoW = 560 * sx;
  const maxLogoH = 340 * sy;
  const maxFontSize = 68;

  drawCenteredHeaderLogoAndShopName(
    ctx,
    W,
    topY,
    shopName,
    shopLogoImg,
    maxLogoW,
    maxLogoH,
    maxFontSize,
    sc,
    sx,
    sy,
    "#FFFFFF",
    "#D4AF37"
  );

  // 2. Bottom Footer Section with Showroom Details & Hallmark Badge
  const fY = 1575 * sy;
  const footerH = H - fY;

  // Dark Luxury Scrim
  const bottomScrim = ctx.createLinearGradient(0, fY - 140 * sy, 0, H);
  bottomScrim.addColorStop(0, "rgba(0, 0, 0, 0)");
  bottomScrim.addColorStop(0.35, "rgba(8, 4, 2, 0.88)");
  bottomScrim.addColorStop(1, "rgba(5, 2, 1, 0.98)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, fY - 140 * sy, W, footerH + 140 * sy);

  // Gold Divider Line
  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(60 * sx, fY);
  ctx.lineTo(W - 60 * sx, fY);
  ctx.stroke();

  const footerLeftX = 70 * sx;

  // Contact Info
  const phone = shopInfo?.whatsapp_no || shopInfo?.phone || "";
  let address = shopInfo?.address || shopInfo?.city || "Tamil Nadu";
  if (shopInfo?.city && !address.toLowerCase().includes(shopInfo.city.toLowerCase())) {
    address = `${address}, ${shopInfo.city}`;
  }

  // 2A. Phone line
  if (phone) {
    const phoneY = fY + 54 * sy;
    drawVectorIconBadge(ctx, footerLeftX, phoneY, 28 * sc, "phone", sc, "#FEF08A");

    ctx.save();
    ctx.textAlign = "left";
    ctx.shadowColor = "rgba(254, 240, 138, 0.6)";
    ctx.shadowBlur = 10 * sc;
    ctx.fillStyle = "#FEF08A";
    ctx.font = `bold ${Math.round(68 * sc)}px "Inter", "Outfit", "Segoe UI", sans-serif`;
    ctx.fillText(phone, footerLeftX + 54 * sx, phoneY + 20 * sy);
    ctx.restore();
  }

  // 2B. Address line (Cover full size width, increased size)
  const pinY = fY + 128 * sy;
  drawVectorIconBadge(ctx, footerLeftX, pinY + 8 * sy, 24 * sc, "pin", sc, "#D4AF37");

  const addressStartX = footerLeftX + 54 * sx;
  const addressMaxW = W - addressStartX - 70 * sx;

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = "#F8FAFC";
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 8 * sc;
  drawShowroomAddress(ctx, address, addressStartX, pinY + 14 * sy, addressMaxW, sc, 2);
  ctx.restore();

  // 2C. Hallmark Badge below address in bottom corner (reduced very small)
  const hallmarkCenterX = W - 110 * sx;
  const hallmarkCenterY = H - 52 * sy;
  drawRealBIS916Hallmark(ctx, hallmarkCenterX, hallmarkCenterY, sc * 0.48, "gold", hallmarkImg);

  ctx.restore();
};

/**
 * Dispatcher function for drawing the selected overlay template
 */
const drawStatusOverlay = (ctx, canvasWidth, canvasHeight, shopName, templateId = 1, shopLogoImg = null, livePrices = {}, shopInfo = {}, hallmarkImg = null, rateNote = "") => {
  if (templateId === "festival" || templateId === 99 || String(templateId).includes("festival")) {
    drawFestivalPosterOverlay(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, shopInfo, hallmarkImg);
    return;
  }
  if (templateId === "video_2") {
    drawTemplate2_ModernMinimalist(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
    return;
  }
  switch (Number(templateId)) {
    case 1:
      drawTemplate1_RoyalHeritage(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      break;
    case 2:
      drawTemplate2_CircularOrbit(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      break;
    case 3:
      drawTemplate3_BridalEmerald(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      break;
    case 4:
      drawTemplate4_SolitaireDark(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      break;
    default:
      drawTemplate1_RoyalHeritage(ctx, canvasWidth, canvasHeight, shopName, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      break;
  }
};

// ==========================================
function ImageCanvasPreview({ imageUrl, shopName, templateId, drawOverlay, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote }) {
  const canvasRef = React.useRef(null);
  const [isLoaded, setIsLoaded] = React.useState(false);

  React.useEffect(() => {
    let isSubscribed = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");

    const render = async () => {
      let bgImg = null;
      if (imageUrl) {
        bgImg = await loadSingleImage(imageUrl);
      }
      if (!isSubscribed) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasAspect = canvas.width / canvas.height;
        let drawW, drawH, drawX, drawY;
        if (imgAspect > canvasAspect) {
          drawH = canvas.height;
          drawW = drawH * imgAspect;
          drawX = (canvas.width - drawW) / 2;
          drawY = 0;
        } else {
          drawW = canvas.width;
          drawH = drawW / imgAspect;
          drawX = 0;
          drawY = (canvas.height - drawH) / 2;
        }
        try {
          ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
        } catch (err) {
          console.warn("Canvas image draw exception caught:", err);
        }
      } else {
        const fallbackGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        fallbackGrad.addColorStop(0, "#1A0008");
        fallbackGrad.addColorStop(0.5, "#2D000F");
        fallbackGrad.addColorStop(1, "#0D0006");
        ctx.fillStyle = fallbackGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      drawOverlay(ctx, canvas.width, canvas.height, shopName, templateId, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
      setIsLoaded(true);
    };

    render();

    return () => {
      isSubscribed = false;
    };
  }, [imageUrl, shopName, templateId, drawOverlay, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote]);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl bg-stone-900 flex items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full object-cover" />
      {!isLoaded && (
        <div className="absolute inset-0 bg-stone-950/70 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
          <span className="text-xs text-amber-200/90 font-medium">Generating HD Card...</span>
        </div>
      )}
    </div>
  );
}

function VideoCanvasPreview({ videoUrl, shopName, templateId, drawOverlay, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote }) {
  const canvasRef = React.useRef(null);
  const videoRef = React.useRef(null);
  const [isPlaying, setIsPlaying] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    let videoBlobUrl = null;
    const video = document.createElement("video");
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    videoRef.current = video;

    const fullUrl = resolveFullImageUrl(videoUrl);
    fetch(fullUrl)
      .then((res) => res.blob())
      .then((blob) => {
        videoBlobUrl = URL.createObjectURL(blob);
        if (isMounted) {
          video.src = videoBlobUrl;
        }
      })
      .catch(() => {
        if (isMounted) {
          video.crossOrigin = "anonymous";
          video.src = fullUrl;
        }
      });

    let animId;
    let lastRenderTime = 0;
    const fpsInterval = 1000 / 30; // Throttle to 30 FPS for mobile smoothness & RAM efficiency

    const startAnimation = () => {
      const canvas = canvasRef.current;
      if (!canvas || !isMounted) return;

      // Optimally sized preview canvas resolution for mobile preview
      canvas.width = 540;
      canvas.height = 960;
      const ctx = canvas.getContext("2d");

      video.play().catch(() => { });

      const render = (currentTime) => {
        if (!isMounted) return;
        animId = requestAnimationFrame(render);

        const delta = currentTime - lastRenderTime;
        if (delta > fpsInterval) {
          lastRenderTime = currentTime - (delta % fpsInterval);
          if (ctx && canvas && video.readyState >= 2) {
            try {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              drawOverlay(ctx, canvas.width, canvas.height, shopName, templateId, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote);
            } catch (err) {
              console.warn("Video canvas render warning:", err);
            }
          }
        }
      };
      animId = requestAnimationFrame(render);
    };

    video.onloadeddata = startAnimation;

    return () => {
      isMounted = false;
      if (animId) cancelAnimationFrame(animId);
      if (video) {
        video.pause();
        video.onloadeddata = null;
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [videoUrl, shopName, templateId, drawOverlay, shopLogoImg, livePrices, shopInfo, hallmarkImg, rateNote]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  return (
    <div className="relative w-full h-full cursor-pointer overflow-hidden rounded-2xl" onClick={togglePlay}>
      <canvas ref={canvasRef} className="w-full h-full object-cover" />
      {!isPlaying && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-[#D4AF37] text-stone-950 flex items-center justify-center shadow-lg">
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </div>
        </div>
      )}
    </div>
  );
}

class StatusSectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.warn("WhatsAppStatusSection Error Boundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section id="status" className="py-16 bg-[#FAF9F5] text-stone-800 border-t border-stone-200 text-center">
          <div className="max-w-xl mx-auto p-8 bg-white border border-[#D4AF37]/40 rounded-3xl shadow-xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-[#B8860B] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold text-stone-900">WhatsApp Status & Media Studio</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Media rendering control refreshed safely. Click below to reload the studio.
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-6 py-2.5 bg-stone-950 text-[#D4AF37] font-bold text-xs rounded-xl hover:bg-stone-800 transition-colors shadow-md"
            >
              Reload Studio
            </button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}

// ==========================================
// MAIN SECTION COMPONENT
// ==========================================

function WhatsAppStatusSectionInner({ shopInfo }) {
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [successInfo, setSuccessInfo] = useState(null);
  const [loadedShopLogo, setLoadedShopLogo] = useState(null);
  const [loadedHallmarkLogo, setLoadedHallmarkLogo] = useState(null);

  // Daily Rate Note / Change Text (e.g. Tamil price drop note from PTR poster)
  const [rateNote, setRateNote] = useState("தங்கத்தின் விலை கிராமுக்கு 15 ரூபாய் குறைந்தது.");

  const [basicAssets, setBasicAssets] = useState({
    images: [],
    videos: [
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam1.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam2.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam3.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam4.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam5.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam6.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam7.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam8.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam9.mp4',
      'https://s3.in-west3.purestore.io/aadagam/images/aadagam10.mp4',
    ],
    specialImages: [],
    specialVideos: [],
  });

  const [livePrices, setLivePrices] = useState({
    gold22k: "₹7,195",
    silver999: "₹94.50",
  });

  // Preload Official Golden BIS 916 Hallmark Logo Image
  useEffect(() => {
    loadSingleImage("/bis_916_hallmark.png").then((img) => {
      if (img) setLoadedHallmarkLogo(img);
    });
  }, []);

  // Preload Shop Logo Image whenever shopInfo.logo changes or localStorage updates
  useEffect(() => {
    const activeSubdomain = getTenantSubdomain();
    const shopPrefix = getShopPrefix(activeSubdomain);
    let cachedLogo = "";
    try {
      const c1 = localStorage.getItem(`aadagam_contact_info_${shopPrefix}`);
      const c2 = localStorage.getItem(`aadagam_site_info_${shopPrefix}`);
      const parsed1 = c1 ? JSON.parse(c1) : null;
      const parsed2 = c2 ? JSON.parse(c2) : null;
      cachedLogo =
        parsed1?.logo ||
        parsed1?.logoUrl ||
        parsed2?.logo ||
        parsed2?.logoUrl ||
        parsed2?.siteInfoData?.logo ||
        parsed2?.siteInfoData?.logoUrl ||
        "";
    } catch (e) { }

    const rawLogoUrl = shopInfo?.logo || shopInfo?.logoUrl || cachedLogo;
    loadLogoWithFallback(rawLogoUrl).then((loadedImg) => {
      if (loadedImg) setLoadedShopLogo(loadedImg);
    });
  }, [shopInfo?.logo, shopInfo?.logoUrl, shopInfo]);

  useEffect(() => {
    async function loadData() {
      try {
        const [siteRes, assetsRes] = await Promise.all([
          getSiteInfo(),
          getBasicAssets(),
        ]);

        if (siteRes && siteRes.success === 1) {
          if (Array.isArray(siteRes.priceData)) {
            let goldVal = "₹7,195";
            let silverVal = "₹94.50";
            siteRes.priceData.forEach((item) => {
              const mat = (item.material || "").toLowerCase();
              const purity = (item.purity || "").toLowerCase();
              const price = Number(item.price);
              if (!isNaN(price) && price > 0) {
                if (mat === "gold" && purity.includes("22")) {
                  goldVal = `₹${price.toLocaleString("en-IN")}`;
                }
                if (mat === "silver" && (purity.includes("24") || purity.includes("925"))) {
                  silverVal = `₹${price.toLocaleString("en-IN")}`;
                }
              }
            });
            setLivePrices({ gold22k: goldVal, silver999: silverVal });
          }

          // Extract shop logo directly from API siteInfoData response
          const apiLogo = siteRes.siteInfoData?.logo || siteRes.siteInfoData?.logoUrl;
          const targetLogo = apiLogo || shopInfo?.logo || shopInfo?.logoUrl;
          if (targetLogo) {
            loadLogoWithFallback(targetLogo).then((img) => {
              if (img) setLoadedShopLogo(img);
            });
          }
        }

        if (assetsRes && assetsRes.status === 1) {
          const rawSpecialImages = assetsRes.specialImage?.data || [];
          const rawSpecialVideos = assetsRes.specialVideo?.data || [];
          setBasicAssets({
            images: assetsRes.image?.data || [],
            videos: assetsRes.video?.data || [],
            // Reverse so newest uploaded assets appear first
            specialImages: [...rawSpecialImages].reverse(),
            specialVideos: [...rawSpecialVideos].reverse(),
          });
        }
      } catch (err) {
        console.warn("Error loading WhatsApp status assets/prices:", err);
      }
    }
    loadData();
  }, []);

  const statusButtons = [
    {
      id: 1,
      label: "Royal Maroon & Gold",
      desc: "Deep Burgundy & Scalloped PTR Shield",
      theme: {
        bg: "bg-gradient-to-br from-[#6B0014] via-[#950020] to-[#3D0010] hover:from-[#950020] hover:to-[#6B0014]",
        border: "border-[#D4AF37]/60 hover:border-[#FFFFFF]",
        shadow: "shadow-lg shadow-amber-950/40 hover:shadow-xl hover:shadow-amber-900/60",
        iconWrapper: "bg-red-950/80 border border-[#D4AF37]/50 text-[#FEF08A]",
        titleColor: "text-white font-serif",
        actionColor: "text-[#FEF08A] group-hover:text-white",
        accentDot: "bg-[#D4AF37]",
      },
    },
    {
      id: 2,
      label: "Emerald Orbit Showcase",
      desc: "Floating Rate Circles & Lower Brand",
      theme: {
        bg: "bg-gradient-to-br from-[#073A18] via-[#1B431E] to-[#041D0B] hover:from-[#1B431E] hover:to-[#073A18]",
        border: "border-[#D4AF37]/60 hover:border-[#FFE680]",
        shadow: "shadow-lg shadow-emerald-950/40 hover:shadow-xl hover:shadow-emerald-900/60",
        iconWrapper: "bg-emerald-950/80 border border-[#D4AF37]/50 text-[#FFE680]",
        titleColor: "text-white font-serif",
        actionColor: "text-[#FFE680] group-hover:text-white",
        accentDot: "bg-[#FFE680]",
      },
    },
    {
      id: 3,
      label: "Emerald Gold Rate Banner",
      desc: "Bottom Date & 2-Column Rate Strip",
      theme: {
        bg: "bg-gradient-to-br from-[#013018] via-[#024E28] to-[#000D06] hover:from-[#024E28] hover:to-[#013018]",
        border: "border-emerald-400/50 hover:border-[#D4AF37]",
        shadow: "shadow-lg shadow-emerald-950/40 hover:shadow-xl hover:shadow-emerald-900/60",
        iconWrapper: "bg-emerald-950/80 border border-emerald-400/40 text-emerald-200",
        titleColor: "text-white font-serif",
        actionColor: "text-emerald-200 group-hover:text-white",
        accentDot: "bg-emerald-300",
      },
    },
    {
      id: 4,
      label: "Obsidian Glass Showcase",
      desc: "Bottom Glass Rate Card & Strip Footer",
      theme: {
        bg: "bg-gradient-to-br from-[#121C18] via-[#1C2822] to-[#080D0B] hover:from-[#1C2822] hover:to-[#121C18]",
        border: "border-[#D4AF37]/50 hover:border-amber-200",
        shadow: "shadow-lg shadow-stone-950/50 hover:shadow-xl hover:shadow-stone-900/70",
        iconWrapper: "bg-stone-900/90 border border-[#D4AF37]/40 text-[#FDE68A]",
        titleColor: "text-white font-serif",
        actionColor: "text-[#FDE68A] group-hover:text-white",
        accentDot: "bg-[#FDE68A]",
      },
    },
  ];

  const statusVideos = [
    {
      id: 1,
      label: "Royal Heritage Reel",
      desc: "Regal Gold Shield Reel",
      theme: {
        bg: "bg-gradient-to-br from-[#881337] via-[#BE123C] to-[#4C0519] hover:from-[#BE123C] hover:to-[#881337]",
        border: "border-rose-400/60 hover:border-white",
        shadow: "shadow-lg shadow-rose-950/40 hover:shadow-xl hover:shadow-rose-900/60",
        iconWrapper: "bg-rose-950/80 border border-rose-400/50 text-rose-200",
        titleColor: "text-white font-serif",
        actionColor: "text-rose-200 group-hover:text-white",
        accentDot: "bg-rose-300",
      },
    },
    {
      id: 2,
      overlayTemplateId: "video_2",
      label: "Minimalist Glass Reel",
      desc: "Frosted Glass Shield Reel",
      theme: {
        bg: "bg-gradient-to-br from-[#0E7490] via-[#0891B2] to-[#155E75] hover:from-[#0891B2] hover:to-[#0E7490]",
        border: "border-cyan-300/60 hover:border-white",
        shadow: "shadow-lg shadow-cyan-950/40 hover:shadow-xl hover:shadow-cyan-900/60",
        iconWrapper: "bg-cyan-950/80 border border-cyan-300/40 text-cyan-200",
        titleColor: "text-white font-serif",
        actionColor: "text-cyan-100 group-hover:text-white",
        accentDot: "bg-cyan-200",
      },
    },
  ];

  const [previewData, setPreviewData] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  /**
   * Generates a high-resolution 1080x1920 9:16 Status Card PNG using binary Blob URLs
   */
  const generateImageCardBlobUrl = (label, cardNum, templateId = 1, bgImageUrl = null, customRateNote = "") => {
    return new Promise(async (resolve) => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        if (!ctx) return resolve(null);

        const activeSubdomain = getTenantSubdomain();
        const shopPrefix = getShopPrefix(activeSubdomain);
        const shopNameStr = (shopInfo?.name || "").trim().toUpperCase();

        let cachedLogo = "";
        try {
          const c1 = localStorage.getItem(`aadagam_contact_info_${shopPrefix}`);
          const c2 = localStorage.getItem(`aadagam_site_info_${shopPrefix}`);
          const parsed1 = c1 ? JSON.parse(c1) : null;
          const parsed2 = c2 ? JSON.parse(c2) : null;
          cachedLogo =
            parsed1?.logo ||
            parsed1?.logoUrl ||
            parsed2?.logo ||
            parsed2?.logoUrl ||
            parsed2?.siteInfoData?.logo ||
            parsed2?.siteInfoData?.logoUrl ||
            "";
        } catch (e) { }

        const targetShopLogoUrl = shopInfo?.logo || shopInfo?.logoUrl || cachedLogo;
        let activeShopLogo = loadedShopLogo || null;
        if (!activeShopLogo) {
          activeShopLogo = await loadLogoWithFallback(targetShopLogoUrl);
        }

        let activeHallmarkLogo = loadedHallmarkLogo || null;
        if (!activeHallmarkLogo) {
          activeHallmarkLogo = await loadSingleImage("/bis_916_hallmark.png");
        }

        if (bgImageUrl) {
          const bgImg = await loadSingleImage(bgImageUrl);
          if (bgImg && bgImg.complete && bgImg.naturalWidth > 0 && bgImg.isCorsClean !== false) {
            const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
            const canvasAspect = canvas.width / canvas.height;
            let drawW, drawH, drawX, drawY;
            if (imgAspect > canvasAspect) {
              drawH = canvas.height;
              drawW = drawH * imgAspect;
              drawX = (canvas.width - drawW) / 2;
              drawY = 0;
            } else {
              drawW = canvas.width;
              drawH = drawW / imgAspect;
              drawX = 0;
              drawY = (canvas.height - drawH) / 2;
            }
            try {
              ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
            } catch (err) {
              console.warn("Background image draw exception:", err);
            }
          } else {
            const fallbackGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            fallbackGrad.addColorStop(0, "#1A0008");
            fallbackGrad.addColorStop(0.5, "#2D000F");
            fallbackGrad.addColorStop(1, "#0D0006");
            ctx.fillStyle = fallbackGrad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        } else {
          const fallbackGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
          fallbackGrad.addColorStop(0, "#1A0008");
          fallbackGrad.addColorStop(0.5, "#2D000F");
          fallbackGrad.addColorStop(1, "#0D0006");
          ctx.fillStyle = fallbackGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        drawStatusOverlay(ctx, canvas.width, canvas.height, shopNameStr, templateId, activeShopLogo, livePrices, shopInfo, activeHallmarkLogo, customRateNote || rateNote);

        const exportCanvas = () => {
          return new Promise((resExp) => {
            try {
              if (canvas.toBlob) {
                canvas.toBlob((blob) => {
                  if (blob) {
                    resExp(URL.createObjectURL(blob));
                  } else {
                    try {
                      resExp(canvas.toDataURL("image/png"));
                    } catch (e) {
                      resExp(null);
                    }
                  }
                }, "image/png");
              } else {
                resExp(canvas.toDataURL("image/png"));
              }
            } catch (e) {
              resExp(null);
            }
          });
        };

        let resultUrl = await exportCanvas();

        if (resultUrl) {
          resolve({ blobUrl: resultUrl, shopName: shopNameStr, cardNum });
        } else {
          resolve(null);
        }
      } catch (e) {
        console.warn("Canvas blob error:", e);
        resolve(null);
      }
    });
  };

  const handleOpenImagePreview = (btn) => {
    const shopName = (shopInfo?.name || "").trim().toUpperCase();

    let selectedAssetUrl = "";
    if (basicAssets.images && basicAssets.images.length > 0) {
      const randIdx = Math.floor(Math.random() * basicAssets.images.length);
      const imgObj = basicAssets.images[randIdx];
      selectedAssetUrl = typeof imgObj === "string" ? imgObj : (imgObj?.url || imgObj?.image || imgObj?.src || "");
    }
    const randomImageNumber = Math.floor(Math.random() * 30) + 1;
    const finalImgUrl = selectedAssetUrl || `/aadagam (${randomImageNumber}).png`;

    setPreviewData({
      type: "image",
      title: btn.label,
      subtitle: `Daily Rates Card - Template ${btn.id}`,
      previewUrl: finalImgUrl,
      cardNum: randomImageNumber,
      templateId: btn.id,
      shopName: shopName,
      item: btn,
    });
  };

  const handleOpenVideoPreview = (vid) => {
    const shopName = (shopInfo?.name || "").trim().toUpperCase();

    let selectedVideoUrl = "";
    if (basicAssets.videos && basicAssets.videos.length > 0) {
      const randIdx = Math.floor(Math.random() * basicAssets.videos.length);
      const vidObj = basicAssets.videos[randIdx];
      selectedVideoUrl = typeof vidObj === "string" ? vidObj : (vidObj?.url || vidObj?.video || vidObj?.src || "");
    }
    const randomVideoNumber = Math.floor(Math.random() * 10) + 1;
    const fallbackFile = `aadagam${randomVideoNumber}.mp4`;
    const finalVidUrl = selectedVideoUrl || `/status_videos/${fallbackFile}`;

    setPreviewData({
      type: "video",
      title: vid.label,
      subtitle: `WhatsApp Status Reel - Template ${vid.id}`,
      previewUrl: finalVidUrl,
      fileName: fallbackFile,
      videoNumber: randomVideoNumber,
      templateId: vid.id,
      overlayTemplateId: vid.overlayTemplateId || vid.id,
      shopName: shopName,
      item: vid,
    });
  };

  const triggerImageDownloadFromBlobUrl = (blobUrl, label, cardNum, templateId = 1) => {
    const shopName = (shopInfo?.name || "").trim().toUpperCase();
    const cleanName = (shopName || "aadagam").toLowerCase().replace(/\s+/g, "_");

    const link = document.createElement("a");
    link.download = `${cleanName}_template${templateId}_${label.toLowerCase().replace(/\s+/g, "_")}_card_${cardNum}.png`;
    link.href = blobUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (blobUrl && blobUrl.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    }

    setSuccessInfo({
      title: `${label} Downloaded Successfully!`,
      desc: `Template #${templateId} Card${shopName ? ` for ${shopName}` : ""} saved with Live Rates & Official Gold BIS 916 Hallmark!`,
      type: "image",
    });

    setTimeout(() => {
      setSuccessInfo((prev) => (prev?.title?.startsWith(label) ? null : prev));
    }, 5000);
  };

  const handleVideoDownloadItem = async (videoNumber, label, fileName, templateId = 1, overlayTemplateId = null) => {
    const activeOverlayId = overlayTemplateId || templateId;
    setDownloadingId(`video-${videoNumber}`);
    setDownloadProgress(2);
    setSuccessInfo(null);

    const activeSubdomain = getTenantSubdomain();
    const shopNameStr = (shopInfo?.name || "").trim().toUpperCase();
    const cleanName = (shopNameStr || "aadagam").toLowerCase().replace(/\s+/g, "_");

    const videoPath = previewData?.previewUrl || `/status_videos/${fileName || `aadagam${videoNumber}.mp4`}`;
    const fullVideoUrl = resolveFullImageUrl(videoPath);

    try {
      const shopPrefix = getShopPrefix(activeSubdomain);
      let cachedLogo = "";
      try {
        const c1 = localStorage.getItem(`aadagam_contact_info_${shopPrefix}`);
        const c2 = localStorage.getItem(`aadagam_site_info_${shopPrefix}`);
        const parsed1 = c1 ? JSON.parse(c1) : null;
        const parsed2 = c2 ? JSON.parse(c2) : null;
        cachedLogo =
          parsed1?.logo ||
          parsed1?.logoUrl ||
          parsed2?.logo ||
          parsed2?.logoUrl ||
          parsed2?.siteInfoData?.logo ||
          parsed2?.siteInfoData?.logoUrl ||
          "";
      } catch (e) { }

      const targetShopLogoUrl = shopInfo?.logo || shopInfo?.logoUrl || cachedLogo;
      let activeShopLogo = loadedShopLogo || null;
      if (!activeShopLogo) {
        activeShopLogo = await loadLogoWithFallback(targetShopLogoUrl);
      }
      let activeHallmarkLogo = loadedHallmarkLogo || null;
      if (!activeHallmarkLogo) {
        activeHallmarkLogo = await loadSingleImage("/bis_916_hallmark.png");
      }

      setDownloadProgress(10);

      const video = document.createElement("video");
      video.muted = false;
      video.volume = 1.0;
      video.playsInline = true;

      let videoBlobUrl = null;
      try {
        const vRes = await fetch(fullVideoUrl);
        if (vRes.ok) {
          const vBlob = await vRes.blob();
          videoBlobUrl = URL.createObjectURL(vBlob);
        }
      } catch (e) {
        console.warn("Could not fetch video as blob, using direct URL:", e);
      }

      const targetVideoSrc = videoBlobUrl || fullVideoUrl;

      const loadVideoWithFallback = (url) => {
        return new Promise((resolve) => {
          let hasAttemptedFallback = false;
          if (!url.startsWith("blob:")) {
            video.crossOrigin = "anonymous";
          }
          video.src = url;

          const handleLoaded = () => resolve(true);
          const handleError = () => {
            if (!hasAttemptedFallback && !url.startsWith("blob:")) {
              hasAttemptedFallback = true;
              video.removeAttribute("crossOrigin");
              video.src = url;
              video.load();
            } else {
              resolve(false);
            }
          };

          video.onloadeddata = handleLoaded;
          video.onerror = handleError;
        });
      };

      await loadVideoWithFallback(targetVideoSrc);

      setDownloadProgress(20);

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 1280;
      const ctx = canvas.getContext("2d");

      if (!ctx || !canvas.captureStream || typeof MediaRecorder === "undefined") {
        throw new Error("MediaRecorder streaming not supported on this browser");
      }

      const videoLogoOverlay = activeShopLogo || null;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      drawStatusOverlay(ctx, canvas.width, canvas.height, shopNameStr, activeOverlayId, videoLogoOverlay, livePrices, shopInfo, activeHallmarkLogo, rateNote);

      const canvasStream = canvas.captureStream(30);
      const compositeStream = new MediaStream();

      const canvasVideoTrack = canvasStream.getVideoTracks()[0];
      if (canvasVideoTrack) {
        compositeStream.addTrack(canvasVideoTrack);
      }

      let audioCtx = null;
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          audioCtx = new AudioContextClass();
          if (audioCtx.state === "suspended") {
            await audioCtx.resume();
          }
          const source = audioCtx.createMediaElementSource(video);
          const audioDest = audioCtx.createMediaStreamDestination();
          source.connect(audioDest);

          if (audioDest.stream && audioDest.stream.getAudioTracks().length > 0) {
            audioDest.stream.getAudioTracks().forEach((track) => compositeStream.addTrack(track));
          }
        }
      } catch (audioErr) {
        console.warn("Could not route silent audio stream:", audioErr);
      }

      let mimeType = "video/webm";
      let ext = "webm";

      if (MediaRecorder.isTypeSupported("video/mp4;codecs=avc1.42E01E,mp4a.40.2")) {
        mimeType = "video/mp4;codecs=avc1.42E01E,mp4a.40.2";
        ext = "mp4";
      } else if (MediaRecorder.isTypeSupported("video/mp4;codecs=avc1")) {
        mimeType = "video/mp4;codecs=avc1";
        ext = "mp4";
      } else if (MediaRecorder.isTypeSupported("video/mp4")) {
        mimeType = "video/mp4";
        ext = "mp4";
      } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")) {
        mimeType = "video/webm;codecs=vp9,opus";
        ext = "webm";
      } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")) {
        mimeType = "video/webm;codecs=vp8,opus";
        ext = "webm";
      } else if (MediaRecorder.isTypeSupported("video/webm")) {
        mimeType = "video/webm";
        ext = "webm";
      }

      const recorderOptions = { mimeType };
      if (MediaRecorder.isTypeSupported(mimeType)) {
        recorderOptions.videoBitsPerSecond = 3500000;
      }

      const mediaRecorder = new MediaRecorder(compositeStream, recorderOptions);
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      const recordPromise = new Promise((resolve) => {
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `${cleanName}_template${templateId}_branded_whatsapp_reel_${videoNumber}.${ext}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          resolve();
        };
      });

      mediaRecorder.start();
      await video.play();

      let animId;
      const duration = video.duration || 10;

      const renderFrame = () => {
        if (video.paused || video.ended) {
          cancelAnimationFrame(animId);
          setDownloadProgress(100);
          if (mediaRecorder.state !== "inactive") {
            mediaRecorder.stop();
          }
          return;
        }

        const pct = Math.min(99, Math.round((video.currentTime / duration) * 100));
        setDownloadProgress(pct);

        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          drawStatusOverlay(ctx, canvas.width, canvas.height, shopNameStr, activeOverlayId, videoLogoOverlay, livePrices, shopInfo, activeHallmarkLogo, rateNote);
        } catch (e) {
          console.warn("Canvas overlay render frame error:", e);
        }
        animId = requestAnimationFrame(renderFrame);
      };

      renderFrame();
      await recordPromise;

      if (audioCtx) {
        audioCtx.close().catch(() => { });
      }

      setDownloadingId(null);
      setDownloadProgress(0);
      setSuccessInfo({
        title: `${label || `Status Video ${videoNumber}`} Branded & Saved!`,
        desc: `Custom Template #${templateId} Video for ${shopNameStr} branded with Live Rates, Logo & Showroom Emblem!`,
        type: "video",
      });
    } catch (err) {
      console.warn("Video branding fallback to direct MP4 download:", err);
      setDownloadProgress(90);
      try {
        const response = await fetch(fullVideoUrl, { mode: "cors" });
        if (!response.ok) throw new Error("Fetch failed");
        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `${cleanName}_template${templateId}_whatsapp_status_video_${videoNumber}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 3000);
      } catch (e) {
        const link = document.createElement("a");
        link.href = fullVideoUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.download = `${cleanName}_template${templateId}_whatsapp_status_video_${videoNumber}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setDownloadingId(null);
      setDownloadProgress(0);
      setSuccessInfo({
        title: `${label || `Status Video ${videoNumber}`} Downloaded!`,
        desc: `WhatsApp Status Video #${videoNumber} (${label}) saved successfully!`,
        type: "video",
      });
    }

    setTimeout(() => {
      setSuccessInfo((prev) => (prev?.title?.includes(`Status Video ${videoNumber}`) ? null : prev));
    }, 5000);
  };

  const handleVideoDownload = () => {
    const randomIdx = Math.floor(Math.random() * statusVideos.length);
    const target = statusVideos[randomIdx] || statusVideos[0];
    handleOpenVideoPreview(target);
  };

  const handleOpenFestivalPoster = (index = 0) => {
    const shopName = (shopInfo?.name || "").trim().toUpperCase();

    const specialList = basicAssets.specialImages || [];
    const validIdx = typeof index === "number" && index >= 0 && index < specialList.length ? index : 0;

    let targetUrl = "";
    if (specialList.length > 0) {
      const item = specialList[validIdx];
      targetUrl = typeof item === "string" ? item : (item?.url || item?.image || item?.src || "");
    }
    const finalUrl = targetUrl ? resolveFullImageUrl(targetUrl) : "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1080&q=80";

    setPreviewData({
      type: "image",
      title: "Festival Special Poster",
      subtitle: `Festival Creative with Showroom Logo Branding${specialList.length > 1 ? ` (${validIdx + 1} of ${specialList.length})` : ""}`,
      previewUrl: finalUrl,
      cardNum: 1,
      templateId: "festival",
      shopName: shopName,
      festivalIdx: validIdx,
      totalFestivals: specialList.length,
    });
  };

  return (
    <section id="status" className="py-16 sm:py-20 bg-gradient-to-b from-[#FAF9F5] via-stone-100/60 to-[#FAF9F5] text-stone-800 border-t border-stone-200 relative overflow-hidden">
      {/* Background Decorative Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-64 bg-[#D4AF37]/5 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        {/* Section Header */}
        <div className="max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-[#25D366]/15 text-emerald-800 border border-[#25D366]/30 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp Status & Media Studio</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900">
            Luxury Branded Templates for Status & Reels
          </h2>
          <p className="text-stone-600 text-xs sm:text-sm font-light leading-relaxed">
            Choose from 4 elegant image templates and 2 video reel templates stamped with live 22K Gold (1GM) & Silver (1GM) rates, official BIS 916 Hallmark logo, and your showroom emblem.
          </p>
        </div>

        {/* Action Container Card */}
        <div className="bg-white border border-[#D4AF37]/30 rounded-3xl p-6 sm:p-10 shadow-xl max-w-4xl mx-auto space-y-8 relative">

          {/* Row 1: 4 Status Image Templates */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="block text-[11px] font-bold text-stone-500 uppercase tracking-widest text-left">
                Image Status Templates (Live Rates & Official BIS 916 Hallmark)
              </span>
              <span className="text-[10px] font-mono text-[#B8860B] bg-[#D4AF37]/10 px-2 py-0.5 rounded-full border border-[#D4AF37]/20">
                4 Unique Luxury Templates
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {statusButtons.map((btn) => {
                const isLoading = isPreviewLoading && previewData === null;
                const { theme } = btn;
                return (
                  <button
                    key={btn.id}
                    onClick={() => handleOpenImagePreview(btn)}
                    disabled={isPreviewLoading}
                    className={`group relative flex flex-col items-center justify-center gap-2.5 sm:gap-3 ${theme.bg} border ${theme.border} ${theme.shadow} p-4 sm:p-5 rounded-2xl sm:rounded-3xl transition-all duration-300 hover:-translate-y-1.5 disabled:opacity-60 cursor-pointer overflow-hidden text-center`}
                  >
                    <span className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full ${theme.accentDot} opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all`} />

                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl ${theme.iconWrapper} flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3 duration-300 shadow-sm`}>
                      {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-current" />
                      ) : (
                        <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <span className={`font-serif font-bold text-xs sm:text-sm tracking-wide block truncate ${theme.titleColor}`}>
                        {btn.label}
                      </span>
                      <span className="text-[10px] text-stone-400 font-light block truncate">
                        Template {btn.id}
                      </span>
                    </div>

                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold font-mono transition-colors ${theme.actionColor}`}>
                      <Sparkles className="w-3 h-3 animate-pulse" />
                      <span>Preview Card</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-stone-200 w-full" />
            <span className="bg-white px-3 text-[10px] uppercase tracking-wider font-bold text-stone-400 absolute">
              HD Video Status Templates (2 Reel Styles)
            </span>
          </div>

          {/* Row 2: 2 Status Video Templates */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-w-xl mx-auto">
              {statusVideos.map((vid) => {
                const { theme } = vid;
                return (
                  <button
                    key={vid.id}
                    onClick={() => handleOpenVideoPreview(vid)}
                    className={`group relative flex flex-col items-center justify-center gap-2.5 sm:gap-3 ${theme.bg} border ${theme.border} ${theme.shadow} p-4 sm:p-5 rounded-2xl sm:rounded-3xl transition-all duration-300 hover:-translate-y-1.5 cursor-pointer overflow-hidden text-center`}
                  >
                    <span className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full ${theme.accentDot} opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all`} />

                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl ${theme.iconWrapper} flex items-center justify-center transition-transform group-hover:scale-110 group-hover:-rotate-3 duration-300 shadow-sm`}>
                      <Video className="w-5 h-5" />
                    </div>

                    <div className="space-y-0.5">
                      <span className={`font-serif font-bold text-xs sm:text-sm tracking-wide block truncate ${theme.titleColor}`}>
                        {vid.label}
                      </span>
                      <span className="text-[10px] text-stone-300/80 font-light block truncate">
                        Template {vid.id}
                      </span>
                    </div>

                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold font-mono transition-colors ${theme.actionColor}`}>
                      <Sparkles className="w-3 h-3 animate-pulse" />
                      <span>Preview Reel</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Action: Preview & Download Video & Festive Announcement */}
          <div className="pt-2 flex flex-col items-center justify-center gap-5">
            <button
              onClick={handleVideoDownload}
              className="w-full sm:w-auto min-w-[280px] inline-flex items-center justify-center gap-3 bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white font-bold py-3.5 px-8 rounded-2xl text-xs sm:text-sm tracking-wider uppercase shadow-lg shadow-emerald-900/15 hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer"
            >
              <Video className="w-4 h-4 text-emerald-200" />
              <span>Preview & Download Branded Video Reel</span>
            </button>

            {/* Grand, Styled & Catchy Festival Posters Button */}
            <div className="w-full sm:w-auto">
              <button
                onClick={handleOpenFestivalPoster}
                className="relative group inline-flex items-center justify-center w-full sm:w-auto cursor-pointer"
              >
                {/* Ambient Festive Luxury Glow */}
                <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-[#F59E0B] to-yellow-400 rounded-3xl blur-md opacity-60 group-hover:opacity-100 transition duration-500 animate-pulse" />

                {/* Grand Announcement Container */}
                <div className="relative w-full sm:w-auto inline-flex items-center justify-center gap-3.5 sm:gap-5 bg-gradient-to-r from-[#1C1205] via-[#331C04] to-[#1C1205] text-[#FAF9F5] border-2 border-[#FDE047] py-3.5 sm:py-4 px-6 sm:px-10 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden hover:scale-[1.02] transition-transform">
                  {/* Subtle Shimmer Ray */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />

                  {/* Left Blinking Ball & Sparkles Icon */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F59E0B]"></span>
                    </span>
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-500 text-stone-950 flex items-center justify-center shadow-md">
                      <Sparkles className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-stone-950" />
                    </div>
                  </div>

                  {/* Catchy Content */}
                  <div className="text-center px-1 sm:px-2">
                    <span className="font-serif font-bold text-base sm:text-lg md:text-xl tracking-wider text-white drop-shadow-sm block">
                      Festival Posters
                    </span>
                  </div>

                  {/* Right Blinking Ball & Sparkles Icon */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-500 text-stone-950 flex items-center justify-center shadow-md">
                      <Sparkles className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-stone-950" />
                    </div>
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F59E0B]"></span>
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Success Alert Toast */}
          {successInfo && (
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300/80 rounded-2xl p-4 text-left flex items-start justify-between gap-3 shadow-md animate-fade-in">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-serif font-bold text-stone-900 text-sm sm:text-base">
                    {successInfo.title}
                  </h4>
                  <p className="text-xs text-stone-600 font-light leading-relaxed">
                    {successInfo.desc}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSuccessInfo(null)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-lg transition-colors shrink-0"
                aria-label="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================
       * PREVIEW MODAL PANEL (FOR TEMPLATES & FESTIVAL POSTERS)
       * =================================================================== */}
      {previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-stone-950 border border-[#D4AF37]/40 rounded-3xl max-w-3xl w-full text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row gap-6 p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => setPreviewData(null)}
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left: 9:16 Smartphone Preview Frame */}
            <div className="w-full md:w-1/2 flex flex-col items-center justify-center">
              <div className="relative aspect-[9/16] w-full max-w-[280px] sm:max-w-[300px] rounded-2xl overflow-hidden shadow-2xl border-2 border-[#D4AF37]/60 bg-stone-900 group">
                {previewData.type === "image" ? (
                  <ImageCanvasPreview
                    imageUrl={previewData.previewUrl}
                    shopName={previewData.shopName}
                    templateId={previewData.templateId || 1}
                    drawOverlay={drawStatusOverlay}
                    shopLogoImg={loadedShopLogo}
                    livePrices={livePrices}
                    shopInfo={shopInfo}
                    hallmarkImg={loadedHallmarkLogo}
                    rateNote={rateNote}
                  />
                ) : (
                  <VideoCanvasPreview
                    videoUrl={previewData.previewUrl}
                    shopName={previewData.shopName}
                    templateId={previewData.overlayTemplateId || previewData.templateId || 1}
                    drawOverlay={drawStatusOverlay}
                    shopLogoImg={loadedShopLogo}
                    livePrices={livePrices}
                    shopInfo={shopInfo}
                    hallmarkImg={loadedHallmarkLogo}
                    rateNote={rateNote}
                  />
                )}
              </div>
              <span className="text-[11px] text-stone-400 font-mono mt-2">
                {previewData.templateId === "festival"
                  ? "Branded 9:16 HD Festival Poster Format"
                  : `9:16 HD WhatsApp Status Format (Template #${previewData.templateId || 1})`}
              </span>
            </div>

            {/* Right: Info & Download Actions */}
            <div className="w-full md:w-1/2 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {previewData.templateId === "festival"
                      ? "Festival Creative Preview"
                      : `Template ${previewData.templateId || 1} Preview`}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-2xl font-bold text-white">
                    {previewData.title}
                  </h3>
                  <p className="text-xs text-stone-400 font-light mt-1">
                    {previewData.subtitle}
                  </p>
                  {previewData.templateId === "festival" && previewData.totalFestivals > 1 && (
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => {
                          const prevIdx = (previewData.festivalIdx - 1 + previewData.totalFestivals) % previewData.totalFestivals;
                          handleOpenFestivalPoster(prevIdx);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer border border-stone-700"
                      >
                        ← Previous Poster
                      </button>
                      <span className="text-xs text-stone-400 font-mono">
                        {previewData.festivalIdx + 1} / {previewData.totalFestivals}
                      </span>
                      <button
                        onClick={() => {
                          const nextIdx = (previewData.festivalIdx + 1) % previewData.totalFestivals;
                          handleOpenFestivalPoster(nextIdx);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold cursor-pointer border border-amber-500/40"
                      >
                        Next Poster →
                      </button>
                    </div>
                  )}
                </div>

                {/* Rates & Branding Badge Box */}
                <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs border-b border-stone-800 pb-2">
                    <span className="text-stone-400">Showroom Name:</span>
                    <span className="font-bold text-[#D4AF37]">{previewData.shopName}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs border-b border-stone-800 pb-2">
                    <span className="text-stone-400">Showroom Logo:</span>
                    <span className="font-bold text-emerald-400">
                      {loadedShopLogo ? "Loaded (Custom Showroom Logo)" : "Default Luxury Emblem"}
                    </span>
                  </div>

                  {previewData.templateId !== "festival" && (
                    <>
                      <div className="flex items-center justify-between text-xs border-b border-stone-800 pb-2">
                        <span className="text-stone-400">Live Silver Rate (999 1g):</span>
                        <span className="font-number font-bold text-stone-200 text-sm">{livePrices.silver999}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs border-b border-stone-800 pb-2">
                        <span className="text-stone-400">Live Gold Rate (22K 1g):</span>
                        <span className="font-number font-bold text-amber-300 text-sm">{livePrices.gold22k}</span>
                      </div>
                    </>
                  )}

                  <div className="flex items-start justify-between text-xs pt-0.5 gap-2">
                    <span className="text-stone-400 shrink-0">Showroom Address:</span>
                    <span className="font-medium text-stone-300 text-right truncate max-w-[200px]">
                      {shopInfo?.address || shopInfo?.city || "Tamil Nadu"}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-stone-400 font-light leading-relaxed">
                  {previewData.templateId === "festival"
                    ? "Stamped with your official showroom logo and name in the exact header location, physical showroom address, contact number, and 100% BIS Hallmarked 916 gold emblem."
                    : previewData.type === "image" && (previewData.templateId === 2 || previewData.templateId === 3 || previewData.templateId === 4)
                      ? "Stamped with live 1GM 22K Gold & 1GM Silver rate display, official 100% BIS Hallmarked 916 gold emblem, showroom logo, contact phone number, and physical showroom address."
                      : "Stamped with official 100% BIS Hallmarked 916 gold emblem, scalloped gold & silver rate shield cards, showroom logo, contact phone number, and physical showroom address."}
                </p>
              </div>

              {/* Download & Close Actions */}
              <div className="space-y-3 pt-2">
                {previewData.type === "image" ? (
                  <button
                    onClick={async () => {
                      const res = await generateImageCardBlobUrl(
                        previewData.title,
                        previewData.cardNum,
                        previewData.templateId,
                        previewData.previewUrl,
                        rateNote
                      );
                      if (res?.blobUrl) {
                        triggerImageDownloadFromBlobUrl(
                          res.blobUrl,
                          previewData.title,
                          previewData.cardNum,
                          previewData.templateId
                        );
                      }
                      setPreviewData(null);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-stone-950 font-bold py-3.5 px-6 rounded-2xl text-xs sm:text-sm tracking-wider uppercase shadow-lg shadow-amber-500/20 hover:scale-[1.01] transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-stone-950" />
                    <span>
                      {previewData.templateId === "festival"
                        ? "Download Festival Poster with Logo"
                        : `Download Template #${previewData.templateId} Image`}
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      handleVideoDownloadItem(
                        previewData.videoNumber,
                        previewData.title,
                        previewData.fileName,
                        previewData.templateId,
                        previewData.overlayTemplateId
                      );
                    }}
                    disabled={downloadingId !== null}
                    className="w-full relative overflow-hidden inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white font-bold py-3.5 px-6 rounded-2xl text-xs sm:text-sm tracking-wider uppercase shadow-lg shadow-emerald-900/20 hover:scale-[1.01] transition-all disabled:opacity-90 cursor-pointer"
                  >
                    {downloadingId ? (
                      <>
                        <div
                          className="absolute left-0 top-0 bottom-0 bg-emerald-500/40 transition-all duration-200"
                          style={{ width: `${downloadProgress}%` }}
                        />
                        <div className="relative z-10 flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-200" />
                          <span>Downloading... {downloadProgress}%</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 text-emerald-200" />
                        <span>Download Template #{previewData.templateId} Video (Branded Reel)</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={() => setPreviewData(null)}
                  className="w-full py-2.5 px-4 rounded-xl border border-stone-800 hover:border-stone-700 text-stone-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default function WhatsAppStatusSection(props) {
  return (
    <StatusSectionErrorBoundary>
      <WhatsAppStatusSectionInner {...props} />
    </StatusSectionErrorBoundary>
  );
}
