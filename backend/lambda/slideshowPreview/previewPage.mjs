const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".bmp"]);

export function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function isPreviewImage(name) {
  const lower = String(name || "").toLowerCase();
  const dot = lower.lastIndexOf(".");
  if (dot < 0) return false;
  return IMAGE_EXTS.has(lower.slice(dot));
}

export function expandPreviewOwner(owner) {
  const raw = String(owner || "").trim();
  const hex = raw.replaceAll("-", "");
  if (/^[0-9a-fA-F]{32}$/.test(hex)) {
    const clean = hex.toLowerCase();
    return `${clean.slice(0, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}-${clean.slice(16, 20)}-${clean.slice(20)}`;
  }
  if (!/^[A-Za-z0-9_-]{22}$/.test(raw)) return raw;
  try {
    const padded = raw.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((raw.length + 3) % 4);
    const bytes = Buffer.from(padded, "base64");
    if (bytes.length !== 16) return raw;
    const clean = bytes.toString("hex");
    return `${clean.slice(0, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}-${clean.slice(16, 20)}-${clean.slice(20)}`;
  } catch {
    return raw;
  }
}

export function familyOpenPath(album) {
  return `/?s=${encodeURIComponent(String(album || "").trim())}`;
}

export function usersOpenPath(owner, slug) {
  return `/?u=${encodeURIComponent(String(owner || "").trim())}/${encodeURIComponent(String(slug || "").trim())}`;
}

export function previewImageUrl(photos, coverPhoto) {
  const list = Array.isArray(photos) ? photos : [];
  const cover = String(coverPhoto || "").trim();
  if (cover) {
    const match = list.find((photo) => photo?.filename === cover);
    if (match?.url) return match.url;
  }
  return list[0]?.url || "";
}

export function previewHtml({ title, imageUrl, openPath }) {
  const name = escapeHtml(String(title || "").trim() || "Slideshow");
  const image = escapeHtml(String(imageUrl || "").trim());
  const href = escapeHtml(String(openPath || "/").trim() || "/");
  const imageTags = image
    ? `
  <meta property="og:image" content="${image}" />
  <meta name="twitter:image" content="${image}" />`
    : "";
  const imageBody = image ? `\n  <img src="${image}" alt="${name}" />` : "";
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${name}</title>
  <meta name="description" content="${name} on Dliv.com" />
  <meta property="og:title" content="${name}" />
  <meta property="og:description" content="on Dliv.com" />
  <meta property="og:site_name" content="DLIV" />
  <meta property="og:type" content="website" />${imageTags}
  <meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />
  <meta name="twitter:title" content="${name}" />
  <script>location.replace(${JSON.stringify(String(openPath || "/"))});</script>
</head>
<body>
  <p><a href="${href}">${name}</a></p>${imageBody}
</body>
</html>
`;
}

export function objectPublicGETUrl(bucket, region, key) {
  const pathEncodedKey = String(key || "")
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  if (String(bucket || "").includes(".")) {
    return `https://s3.${region}.amazonaws.com/${bucket}/${pathEncodedKey}`;
  }
  const legacyVirtualHostKey = encodeURIComponent(key).replace(/%2F/g, "/");
  return `https://${bucket}.s3.${region}.amazonaws.com/${legacyVirtualHostKey}`;
}
