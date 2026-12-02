import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const REF_HTML = path.join(ROOT, "reference", "skaymax.html");
const OUT_PRODUCTS = path.join(ROOT, "public", "images", "products");
const OUT_LOGO = path.join(ROOT, "public", "images", "logo");
const OUT_WHY = path.join(ROOT, "public", "images", "why");
const OUT_MANIFEST = path.join(ROOT, "src", "server", "db", "reference-catalog.json");

function ensureDirs() {
  for (const dir of [OUT_PRODUCTS, OUT_LOGO, OUT_WHY, path.dirname(OUT_MANIFEST)]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function decodeDataUri(dataUri) {
  const match = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUri);
  if (!match) {
    throw new Error(`Invalid image data URI: ${dataUri.slice(0, 64)}`);
  }
  return {
    mimeExt: match[1].toLowerCase(),
    buffer: Buffer.from(match[2], "base64"),
  };
}

async function getSharp() {
  try {
    const mod = await import("sharp");
    return mod.default;
  } catch {
    return null;
  }
}

async function saveOptimizedImage(sharpFn, buffer, mimeExt, destBase, options = {}) {
  const { width, webpQuality = 84, avifQuality = 65 } = options;

  if (!sharpFn) {
    const fallbackExt = mimeExt === "jpeg" ? "jpg" : mimeExt;
    const filePath = `${destBase}.${fallbackExt}`;
    fs.writeFileSync(filePath, buffer);
    return {
      webp: null,
      avif: null,
      fallback: `/${path.relative(path.join(ROOT, "public"), filePath).replace(/\\/g, "/")}`,
      bytes: buffer.length,
    };
  }

  let pipeline = sharpFn(buffer);
  const meta = await pipeline.metadata();
  if (width && meta.width && meta.width > width) {
    pipeline = pipeline.resize({ width, withoutEnlargement: true });
  }

  const webpPath = `${destBase}.webp`;
  const avifPath = `${destBase}.avif`;

  const webpInfo = await pipeline.clone().webp({ quality: webpQuality, effort: 5 }).toFile(webpPath);
  const avifInfo = await pipeline.clone().avif({ quality: avifQuality, effort: 4 }).toFile(avifPath);

  return {
    webp: `/${path.relative(path.join(ROOT, "public"), webpPath).replace(/\\/g, "/")}`,
    avif: `/${path.relative(path.join(ROOT, "public"), avifPath).replace(/\\/g, "/")}`,
    width: webpInfo.width,
    height: webpInfo.height,
    webpBytes: webpInfo.size,
    avifBytes: avifInfo.size,
  };
}

function extractJsLiteral(html, varName) {
  const marker = `var ${varName} = `;
  const start = html.indexOf(marker);
  if (start === -1) throw new Error(`Could not find ${marker}`);
  const after = html.slice(start + marker.length);
  const lineEnd = after.indexOf(";\n");
  const expr = after.slice(0, lineEnd);
  return vm.runInNewContext(`(${expr})`);
}

function extractItemsArray(html) {
  const marker = "var ITEMS = [";
  const start = html.indexOf(marker);
  if (start === -1) throw new Error("Could not find var ITEMS");
  const end = html.indexOf("];", start);
  const expr = html.slice(start + "var ITEMS = ".length, end + 1);
  return vm.runInNewContext(`(${expr})`);
}

function extractWhyImages(html) {
  const sectionStart = html.indexOf('<div class="whyimg">');
  const sectionEnd = html.indexOf("</div>", sectionStart);
  const block = html.slice(sectionStart, sectionEnd);
  const imgs = [];
  const regex = /<img\s+class="([^"]+)"\s+src="(data:image\/[^"]+)"\s+alt="([^"]*)"/g;
  let m;
  while ((m = regex.exec(block)) !== null) {
    imgs.push({ className: m[1], dataUri: m[2], alt: m[3] });
  }
  return imgs;
}

async function main() {
  if (!fs.existsSync(REF_HTML)) {
    throw new Error(`Missing reference HTML at ${REF_HTML}`);
  }
  ensureDirs();
  const sharpFn = await getSharp();
  console.log(sharpFn ? "Using sharp for WebP/AVIF optimization." : "sharp not found; writing raw images.");

  const html = fs.readFileSync(REF_HTML, "utf8");

  const LOGO = extractJsLiteral(html, "LOGO");
  const ITEMS = extractItemsArray(html);
  const OOS = extractJsLiteral(html, "OOS");
  const IMG = extractJsLiteral(html, "IMG");
  const KW = extractJsLiteral(html, "KW");
  const TAGS = extractJsLiteral(html, "TAGS");
  const whyImgs = extractWhyImages(html);

  const logoLight = decodeDataUri(LOGO.l);
  const logoDark = decodeDataUri(LOGO.d);
  const savedLogos = {
    light: await saveOptimizedImage(sharpFn, logoLight.buffer, logoLight.mimeExt, path.join(OUT_LOGO, "skaymax-light"), {
      webpQuality: 90,
      avifQuality: 75,
    }),
    dark: await saveOptimizedImage(sharpFn, logoDark.buffer, logoDark.mimeExt, path.join(OUT_LOGO, "skaymax-dark"), {
      webpQuality: 90,
      avifQuality: 75,
    }),
  };

  const whyNames = ["collar-contrast", "cuff-detail", "fabric-texture"];
  const savedWhy = [];
  for (let i = 0; i < whyImgs.length; i++) {
    const decoded = decodeDataUri(whyImgs[i].dataUri);
    const saved = await saveOptimizedImage(
      sharpFn,
      decoded.buffer,
      decoded.mimeExt,
      path.join(OUT_WHY, whyNames[i] ?? `why-${i + 1}`)
    );
    savedWhy.push({
      key: whyNames[i] ?? `why-${i + 1}`,
      altBn: whyImgs[i].alt,
      ...saved,
    });
  }

  const catalog = [];
  for (const item of ITEMS) {
    const imgSet = IMG[item.k];
    if (!imgSet) throw new Error(`Missing IMG entry for ${item.k}`);

    const cardDecoded = decodeDataUri(imgSet.card);
    const fullDecoded = decodeDataUri(imgSet.full);

    const cardSaved = await saveOptimizedImage(
      sharpFn,
      cardDecoded.buffer,
      cardDecoded.mimeExt,
      path.join(OUT_PRODUCTS, `${item.k}-card`),
      { width: 720 }
    );
    const fullSaved = await saveOptimizedImage(
      sharpFn,
      fullDecoded.buffer,
      fullDecoded.mimeExt,
      path.join(OUT_PRODUCTS, `${item.k}-full`)
    );

    const isThobe = item.k.startsWith("t");
    const slugMap = {
      n1: "black-silver-grey-panjabi",
      n2: "denim-blue-panjabi",
      n3: "stone-grey-panjabi",
      n4: "sky-blue-navy-panjabi",
      n5: "silver-grey-black-panjabi",
      n6: "slate-grey-black-panjabi",
      t1: "charcoal-grey-emirati-thobe",
      t2: "silver-grey-emirati-thobe",
      t3: "navy-blue-emirati-thobe",
      t4: "white-emirati-thobe",
      t5: "coffee-brown-emirati-thobe",
    };

    catalog.push({
      key: item.k,
      slug: slugMap[item.k] ?? item.k,
      categorySlug: isThobe ? "emirati-thobe" : "panjabi",
      nameBn: item.n,
      descriptionBn: item.s,
      price: item.p,
      outOfStock: Boolean(OOS[item.k]),
      colorTags: TAGS[item.k] ?? [],
      searchKeywords: KW[item.k] ?? "",
      images: {
        card: cardSaved,
        full: fullSaved,
      },
    });
  }

  const manifest = {
    extractedAt: new Date().toISOString(),
    logos: savedLogos,
    whyImages: savedWhy,
    products: catalog,
  };

  fs.writeFileSync(OUT_MANIFEST, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(`Extracted ${catalog.length} products, 2 logos, ${savedWhy.length} why-us images.`);
  console.log(`Manifest written to ${path.relative(ROOT, OUT_MANIFEST)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
