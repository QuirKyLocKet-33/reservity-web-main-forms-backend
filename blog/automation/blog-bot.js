#!/usr/bin/env node

const fs = require("node:fs/promises");
const path = require("node:path");
const dotenv = require("dotenv");
const cheerio = require("cheerio");
const OpenAI = require("openai");

dotenv.config({ path: path.resolve(process.cwd(), ".env.blogbot") });
dotenv.config();

const ROOT_DIR = process.cwd();
const BLOG_INDEX_FILE = path.join(ROOT_DIR, "blog", "index.html");
const BLOG_POSTS_DIR = path.join(ROOT_DIR, "blog", "posts");
const BLOG_GENERATED_IMAGES_DIR = path.join(ROOT_DIR, "blog", "assets", "generated");
const DEFAULT_SOURCES_FILE = path.join(ROOT_DIR, "automation", "default-sources.json");
const GENERATED_RUN_FILE = path.join(ROOT_DIR, "automation", "generated-topics.json");

const SOURCE_LIMIT = Number.parseInt(process.env.SOURCE_LIMIT || "6", 10);
const CANDIDATE_LIMIT = Number.parseInt(process.env.CANDIDATE_LIMIT || "8", 10);
const MAX_LIST_POSTS = Number.parseInt(process.env.MAX_LIST_POSTS || "8", 10);
const MAX_GENERATION_ATTEMPTS = Number.parseInt(process.env.MAX_GENERATION_ATTEMPTS || "3", 10);
const BLOG_TIMEZONE = process.env.BLOG_TIMEZONE || "America/Mexico_City";
const BLOG_AUTHOR = process.env.BLOG_AUTHOR || "Equipo Reservity Bot";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const OPENAI_IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
const IMAGE_PROVIDER = (process.env.BLOG_IMAGE_PROVIDER || "google").toLowerCase();
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || "";
const GOOGLE_CSE_ID = process.env.GOOGLE_CSE_ID || "";
const GOOGLE_IMAGE_RIGHTS = process.env.GOOGLE_IMAGE_RIGHTS || "cc_publicdomain|cc_attribute|cc_sharealike";
const DRY_RUN = process.env.DRY_RUN === "1";
const DRY_RUN_WRITE_METADATA = process.env.DRY_RUN_WRITE_METADATA === "1";

const STOPWORDS = new Set([
  "para", "como", "desde", "sobre", "entre", "este", "esta", "estos", "estas", "that", "with",
  "your", "from", "into", "their", "they", "them", "ours", "ourselves", "hotel", "hoteles",
  "restaurant", "restaurante", "restaurantes", "blog", "guide", "guia", "tips", "best", "more",
  "will", "have", "been", "were", "about", "when", "where", "what", "why", "which", "and",
  "the", "for", "you", "una", "uno", "unos", "unas", "que", "los", "las", "del", "por",
  "con", "sin", "their", "our", "your", "are", "not", "but", "its", "their", "than",
  "cada", "todo", "toda", "todos", "todas", "esta", "esto", "ese", "esa", "esos", "esas",
  "this", "week", "latest", "today", "news", "update", "episode", "industry", "hospitality"
]);

function normalizeSpace(input) {
  return input.replace(/\s+/g, " ").trim();
}

function stripAccents(input) {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function stripHtmlTags(input) {
  return String(input || "").replace(/<[^>]*>/g, " ");
}

function slugify(value) {
  const normalized = stripAccents(value.toLowerCase())
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return normalized || "nuevo-articulo";
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDateSpanish(date) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: BLOG_TIMEZONE
  }).format(date);
}

function isoDateInTimezone(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BLOG_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

async function readSources() {
  if (process.env.BLOG_SOURCES) {
    return process.env.BLOG_SOURCES.split(",").map((item) => item.trim()).filter(Boolean).slice(0, SOURCE_LIMIT);
  }
  const file = await fs.readFile(DEFAULT_SOURCES_FILE, "utf8");
  const list = JSON.parse(file);
  return list.slice(0, SOURCE_LIMIT);
}

async function ensureDirectory(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function fetchHtml(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ReservityBlogBot/1.0; +https://reservity.ai)",
        "Accept-Language": "es-MX,es;q=0.9,en;q=0.8"
      },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

function resolveUrl(base, href) {
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

function extractCardsFromListing(listingHtml, sourceUrl) {
  const $ = cheerio.load(listingHtml);
  const seen = new Set();
  const cards = [];

  $("article a, h2 a, h3 a, .post a, .entry a, a").each((_, anchor) => {
    if (cards.length >= CANDIDATE_LIMIT) {
      return;
    }

    const href = $(anchor).attr("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:")) {
      return;
    }

    const absoluteUrl = resolveUrl(sourceUrl, href);
    if (!absoluteUrl || seen.has(absoluteUrl)) {
      return;
    }

    const lower = absoluteUrl.toLowerCase();
    const likelyArticle = /blog|post|article|news|insight|trend|resource|guide/.test(lower);
    if (!likelyArticle) {
      return;
    }

    const text = normalizeSpace($(anchor).text() || "");
    if (text.length < 18) {
      return;
    }

    seen.add(absoluteUrl);
    cards.push({
      title: text,
      url: absoluteUrl
    });
  });

  return cards;
}

async function scrapeArticleBody(articleUrl) {
  try {
    const html = await fetchHtml(articleUrl);
    const $ = cheerio.load(html);

    const title = normalizeSpace(
      $("meta[property='og:title']").attr("content")
        || $("h1").first().text()
        || $("title").first().text()
        || ""
    );

    const paragraphTexts = [];
    $("article p, main p, .post-content p, .entry-content p, p").each((_, paragraph) => {
      if (paragraphTexts.length >= 6) {
        return;
      }
      const text = normalizeSpace($(paragraph).text() || "");
      if (text.length >= 90 && !/subscribe|cookie|privacy|copyright/i.test(text)) {
        paragraphTexts.push(text);
      }
    });

    return {
      url: articleUrl,
      title,
      summary: paragraphTexts.join(" ").slice(0, 1200)
    };
  } catch {
    return {
      url: articleUrl,
      title: "",
      summary: ""
    };
  }
}

function extractKeywords(text) {
  return stripAccents(text.toLowerCase())
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 4 && !STOPWORDS.has(word));
}

function tokenizeForSimilarity(text) {
  return new Set(extractKeywords(text));
}

function titleSimilarityScore(left, right) {
  const leftTokens = tokenizeForSimilarity(left);
  const rightTokens = tokenizeForSimilarity(right);
  if (leftTokens.size === 0 || rightTokens.size === 0) {
    return 0;
  }

  let intersection = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) {
      intersection += 1;
    }
  }

  const union = new Set([...leftTokens, ...rightTokens]).size;
  return union > 0 ? intersection / union : 0;
}

function isGeneratedArticleTooSimilar(article, existingTitles) {
  const candidateTitle = article?.title || "";
  if (!candidateTitle) {
    return true;
  }
  return existingTitles.some((existingTitle) => titleSimilarityScore(candidateTitle, existingTitle) >= 0.58);
}

async function readExistingPostTitles() {
  const entries = await fs.readdir(BLOG_POSTS_DIR, { withFileTypes: true });
  const titles = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".html") || entry.name === "sample-post.html") {
      continue;
    }

    const filePath = path.join(BLOG_POSTS_DIR, entry.name);
    try {
      const html = await fs.readFile(filePath, "utf8");
      const $ = cheerio.load(html);
      const h1 = normalizeSpace(stripHtmlTags($("h1").first().text() || ""));
      const titleTag = normalizeSpace(stripHtmlTags($("title").first().text() || ""));
      const resolvedTitle = h1 || titleTag.replace(/\|\s*blog reservity/i, "").trim();
      if (resolvedTitle) {
        titles.push(resolvedTitle);
      }
    } catch {
      // Ignora posts con HTML invalido; no deben bloquear la generación.
    }
  }

  return titles;
}

function detectTopic(candidates) {
  const frequencies = new Map();
  const examples = [];

  for (const candidate of candidates) {
    const text = `${candidate.title} ${candidate.summary}`;
    const tokens = extractKeywords(text);

    for (let index = 0; index < tokens.length - 1; index += 1) {
      const phrase = `${tokens[index]} ${tokens[index + 1]}`;
      const count = frequencies.get(phrase) || 0;
      frequencies.set(phrase, count + 1);
    }

    if (candidate.title) {
      examples.push({ title: candidate.title, url: candidate.url });
    }
  }

  const ranked = [...frequencies.entries()].sort((left, right) => right[1] - left[1]);
  const top = ranked.slice(0, 5).map(([phrase, count]) => ({ phrase, count }));

  const bestTopic = top[0]?.phrase || "optimizar reservas en temporada media";
  return { bestTopic, top, examples: examples.slice(0, 6) };
}

async function writePngFromBase64(base64Png, outputFilePath) {
  const buffer = Buffer.from(base64Png, "base64");
  await fs.writeFile(outputFilePath, buffer);
}

function buildSvgFallbackMarkup(post) {
  const title = escapeXml(post.title || "Reservity Blog");
  const caption = escapeXml(post.featuredCaption || "Guia automatica para restaurantes y hoteles");
  const topic = escapeXml((post.featuredImagePrompt || "restaurant hotel operations").slice(0, 80));

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700" role="img" aria-labelledby="t d">
  <title id="t">${title}</title>
  <desc id="d">${caption}</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#312e81"/>
      <stop offset="100%" stop-color="#164e63"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="700" fill="url(#bg)"/>
  <circle cx="980" cy="120" r="180" fill="rgba(255,255,255,0.08)"/>
  <circle cx="170" cy="580" r="130" fill="rgba(255,255,255,0.08)"/>
  <rect x="72" y="92" width="1056" height="516" rx="28" fill="rgba(8,12,24,0.35)" stroke="rgba(255,255,255,0.18)"/>
  <text x="120" y="210" fill="#c7d2fe" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="600">Reservity Blog</text>
  <text x="120" y="280" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="52" font-weight="800">${title.slice(0, 40)}</text>
  <text x="120" y="350" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="500">${topic}</text>
  <text x="120" y="430" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="28">${caption.slice(0, 60)}</text>
</svg>
`;
}

function buildInlineSvgDataUrl(post) {
  const svg = buildSvgFallbackMarkup(post);
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

async function writeSvgFallbackImage(post) {
  const fileName = `${post.slug}.svg`;
  const filePath = path.join(BLOG_GENERATED_IMAGES_DIR, fileName);
  const urlPath = `/blog/assets/generated/${fileName}`;
  const svg = buildSvgFallbackMarkup(post);

  await fs.writeFile(filePath, svg, "utf8");
  return urlPath;
}

async function downloadImageToFile(url, outputFilePath) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ReservityBlogBot/1.0; +https://reservity.ai)"
    }
  });
  if (!response.ok) {
    throw new Error(`No se pudo descargar imagen (${response.status})`);
  }
  const arrayBuffer = await response.arrayBuffer();
  await fs.writeFile(outputFilePath, Buffer.from(arrayBuffer));
}

async function readUsedFeaturedImageNames() {
  const used = new Set();
  const entries = await fs.readdir(BLOG_POSTS_DIR, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".html") || entry.name === "sample-post.html") {
      continue;
    }

    const filePath = path.join(BLOG_POSTS_DIR, entry.name);
    try {
      const html = await fs.readFile(filePath, "utf8");
      const $ = cheerio.load(html);
      const source = ($("figure.featured-image img").first().attr("src") || "").trim();
      if (!source) {
        continue;
      }
      const normalized = source.split("?")[0];
      const baseName = path.posix.basename(normalized).toLowerCase();
      if (baseName) {
        used.add(baseName);
      }
    } catch {
      // Ignora archivos con errores.
    }
  }

  return used;
}

async function reuseLocalPhotoFallback(targetFilePath, excludedSlug, usedImageNames = new Set()) {
  const entries = await fs.readdir(BLOG_GENERATED_IMAGES_DIR, { withFileTypes: true });
  const candidates = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(jpg|jpeg|png|webp)$/i.test(name))
    .filter((name) => !name.startsWith(`${excludedSlug}.`))
    .filter((name) => !usedImageNames.has(name.toLowerCase()))
    .sort((left, right) => left.localeCompare(right));

  if (candidates.length === 0) {
    return false;
  }

  const sourcePath = path.join(BLOG_GENERATED_IMAGES_DIR, candidates[0]);
  await fs.copyFile(sourcePath, targetFilePath);
  return true;
}

function unescapeGoogleString(value) {
  return value
    .replace(/\\u003d/g, "=")
    .replace(/\\u0026/g, "&")
    .replace(/\\\//g, "/");
}

async function fetchGoogleImageUrl(imagePrompt) {
  if (!GOOGLE_API_KEY || !GOOGLE_CSE_ID) {
    console.warn("[blog-bot] Google image unavailable: configura GOOGLE_API_KEY y GOOGLE_CSE_ID.");
    return null;
  }

  try {
    const url = new URL("https://www.googleapis.com/customsearch/v1");
    url.searchParams.set("key", GOOGLE_API_KEY);
    url.searchParams.set("cx", GOOGLE_CSE_ID);
    url.searchParams.set("q", imagePrompt);
    url.searchParams.set("searchType", "image");
    url.searchParams.set("num", "5");
    url.searchParams.set("imgType", "photo");
    url.searchParams.set("safe", "active");
    url.searchParams.set("rights", GOOGLE_IMAGE_RIGHTS);

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ReservityBlogBot/1.0; +https://reservity.ai)"
      }
    });

    const data = await response.json();
    if (!response.ok) {
      const apiMessage = data?.error?.message || `HTTP ${response.status}`;
      console.warn(`[blog-bot] Google image API error: ${apiMessage}`);
      return null;
    }

    const first = (data.items || []).find((item) => typeof item.link === "string" && item.link.startsWith("http"));
    return first ? unescapeGoogleString(first.link) : null;
  } catch (error) {
    console.warn(`[blog-bot] Google image API error: ${error.message}`);
    return null;
  }
}

async function fetchOpenverseImageUrl(imagePrompt) {
  const fetchQuery = async (query) => {
    const url = new URL("https://api.openverse.org/v1/images/");
    url.searchParams.set("q", query);
    url.searchParams.set("page_size", "20");
    url.searchParams.set("license_type", "commercial");

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ReservityBlogBot/1.0; +https://reservity.ai)"
      }
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const preferred = (data.results || []).find((item) => {
      const candidateUrl = typeof item.url === "string" ? item.url : "";
      return /^https?:\/\//i.test(candidateUrl)
        && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(candidateUrl)
        && !/\.tiff?(\?|$)/i.test(candidateUrl);
    });

    if (preferred) {
      return preferred.url;
    }

    const fallback = (data.results || []).find((item) => {
      const candidateUrl = typeof item.url === "string" ? item.url : "";
      return /^https?:\/\//i.test(candidateUrl)
        && !/\.svg(\?|$)/i.test(candidateUrl)
        && !/\.tiff?(\?|$)/i.test(candidateUrl);
    });

    return fallback ? fallback.url : null;
  };

  try {
    const simplifiedQuery = imagePrompt
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 10)
      .join(" ");

    const primary = await fetchQuery(simplifiedQuery || "restaurant hotel interior");
    if (primary) {
      return primary;
    }

    return await fetchQuery("restaurant dining interior");
  } catch (error) {
    console.warn(`[blog-bot] Openverse API error: ${error.message}`);
    return null;
  }
}

async function resolveFeaturedImage(post, client, options = {}) {
  const dryRun = Boolean(options.dryRun);

  if (dryRun) {
    // In dry-run, avoid network and file writes while still returning a valid preview image source.
    return buildInlineSvgDataUrl(post);
  }

  await ensureDirectory(BLOG_GENERATED_IMAGES_DIR);

  const pngFileName = `${post.slug}.png`;
  const jpgFileName = `${post.slug}.jpg`;
  const localPngPath = path.join(BLOG_GENERATED_IMAGES_DIR, pngFileName);
  const localJpgPath = path.join(BLOG_GENERATED_IMAGES_DIR, jpgFileName);
  const localPngUrl = `/blog/assets/generated/${pngFileName}`;
  const localJpgUrl = `/blog/assets/generated/${jpgFileName}`;
  const imagePrompt = (post.featuredImagePrompt || `${post.title}, restaurant and hotel operations, editorial style photo`).slice(0, 400);

  if (IMAGE_PROVIDER === "google" || IMAGE_PROVIDER === "auto") {
    try {
      const googleImageUrl = await fetchGoogleImageUrl(imagePrompt);
      if (googleImageUrl) {
        await downloadImageToFile(googleImageUrl, localJpgPath);
        return localJpgUrl;
      }
    } catch (error) {
      console.warn(`[blog-bot] Google image fallback: ${error.message}`);
    }
  }

  if (IMAGE_PROVIDER === "openai" && client) {
    try {
      const imageResponse = await client.images.generate({
        model: OPENAI_IMAGE_MODEL,
        prompt: imagePrompt,
        size: "1024x1024"
      });

      const firstImage = imageResponse?.data?.[0];
      if (firstImage?.b64_json) {
        await writePngFromBase64(firstImage.b64_json, localPngPath);
        return localPngUrl;
      }

      if (firstImage?.url) {
        await downloadImageToFile(firstImage.url, localJpgPath);
        return localJpgUrl;
      }
    } catch (error) {
      console.warn(`[blog-bot] OpenAI image fallback: ${error.message}`);
    }
  }

  if (IMAGE_PROVIDER !== "openai" && client) {
    try {
      const imageResponse = await client.images.generate({
        model: OPENAI_IMAGE_MODEL,
        prompt: imagePrompt,
        size: "1024x1024"
      });

      const firstImage = imageResponse?.data?.[0];
      if (firstImage?.b64_json) {
        await writePngFromBase64(firstImage.b64_json, localPngPath);
        return localPngUrl;
      }

      if (firstImage?.url) {
        await downloadImageToFile(firstImage.url, localJpgPath);
        return localJpgUrl;
      }
    } catch (error) {
      console.warn(`[blog-bot] OpenAI image fallback: ${error.message}`);
    }
  }

  try {
    const openverseImageUrl = await fetchOpenverseImageUrl(imagePrompt);
    if (openverseImageUrl) {
      await downloadImageToFile(openverseImageUrl, localJpgPath);
      return localJpgUrl;
    }
  } catch (error) {
    console.warn(`[blog-bot] Openverse fallback failed: ${error.message}`);
  }

  try {
    const query = encodeURIComponent(imagePrompt);
    const unsplashUrl = `https://source.unsplash.com/1200x700/?${query}`;
    await downloadImageToFile(unsplashUrl, localJpgPath);
    return localJpgUrl;
  } catch (error) {
    console.warn(`[blog-bot] Unsplash fallback failed: ${error.message}`);
  }

  try {
    const usedImageNames = await readUsedFeaturedImageNames();
    const reused = await reuseLocalPhotoFallback(localJpgPath, post.slug, usedImageNames);
    if (reused) {
      return localJpgUrl;
    }
  } catch (error) {
    console.warn(`[blog-bot] Local image fallback failed: ${error.message}`);
  }

  return writeSvgFallbackImage(post);
}

async function gatherInsights() {
  const sources = await readSources();
  const listingSummaries = [];
  const candidates = [];

  for (const source of sources) {
    try {
      const listingHtml = await fetchHtml(source);
      const listingCards = extractCardsFromListing(listingHtml, source);
      listingSummaries.push({ source, cards: listingCards.length });

      for (const card of listingCards) {
        candidates.push(card);
      }
    } catch (error) {
      listingSummaries.push({ source, cards: 0, error: error.message });
    }
  }

  const uniqueCandidates = [];
  const seen = new Set();
  for (const candidate of candidates) {
    if (seen.has(candidate.url)) {
      continue;
    }
    seen.add(candidate.url);
    uniqueCandidates.push(candidate);
  }

  const enriched = [];
  for (const candidate of uniqueCandidates.slice(0, CANDIDATE_LIMIT)) {
    const details = await scrapeArticleBody(candidate.url);
    enriched.push({
      ...candidate,
      title: details.title || candidate.title,
      summary: details.summary
    });
  }

  const insight = detectTopic(enriched);
  return {
    sourceStats: listingSummaries,
    topic: insight.bestTopic,
    topKeywords: insight.top,
    references: insight.examples,
    candidates: enriched
  };
}

function validateGeneratedArticle(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Respuesta invalida de GPT: objeto vacio.");
  }
  if (!payload.title || !payload.excerpt || !Array.isArray(payload.sections) || payload.sections.length < 3) {
    throw new Error("Respuesta invalida de GPT: faltan campos obligatorios.");
  }
  for (const section of payload.sections) {
    if (!section.heading || !Array.isArray(section.paragraphs) || section.paragraphs.length === 0) {
      throw new Error("Respuesta invalida de GPT: secciones incompletas.");
    }
  }
}

async function generateArticleWithGpt(insights, now, options = {}) {
  const forbiddenTitles = Array.isArray(options.forbiddenTitles) ? options.forbiddenTitles.slice(0, 12) : [];

  if (!process.env.OPENAI_API_KEY) {
    console.warn("[blog-bot] OPENAI_API_KEY ausente. Se usara fallback de contenido local.");
    return generateArticleFallback(insights, now, { forbiddenTitles });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const humanDate = formatDateSpanish(now);

  const prompt = {
    topic: insights.topic,
    topKeywords: insights.topKeywords,
    references: insights.references,
    forbiddenTitles,
    date: humanDate,
    tone: "editorial directo y practico para managers de restaurantes y hoteles",
    constraints: {
      language: "es",
      originality: "No copies frases literales de referencias. Usa informacion general y redacta original.",
      style: "parrafos cortos, accionables, sin relleno",
      novelty: "Evita temas repetidos o equivalentes a articulos previos del blog.",
      structure: "titulo, extracto, resumen breve y 4 secciones"
    }
  };

  try {
    const completion = await client.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.8,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Eres editor senior de un blog B2B de restaurantes y hoteles. Devuelves JSON valido, sin markdown."
        },
        {
          role: "user",
          content: [
            "Genera un nuevo articulo original con esta estructura JSON exacta:",
            "{",
            '  "title": "...",',
            '  "slug": "...",',
            '  "excerpt": "...",',
            '  "seoDescription": "...",',
            '  "readMinutes": 5,',
            '  "quickSummary": ["...", "..."],',
            '  "featuredCaption": "...",',
            '  "featuredImagePrompt": "...",',
            '  "sections": [',
            '    { "heading": "...", "paragraphs": ["...", "..."] }',
            "  ]",
            "}",
            "Asegura 4 secciones exactas y cada seccion con 2 parrafos.",
            "Incluye un campo 'featuredImagePrompt' con una descripcion breve en ingles de una imagen relevante, sin personas, para ilustrar el articulo (ejemplo: 'modern restaurant interior, sunlight, food on table').",
            forbiddenTitles.length > 0
              ? `Titulos prohibidos por ser repetitivos: ${forbiddenTitles.join(" | ")}`
              : "",
            "Contexto detectado:",
            JSON.stringify(prompt)
          ].join("\n")
        }
      ]
    });

    const text = completion.choices?.[0]?.message?.content || "{}";
    const payload = JSON.parse(text);
    validateGeneratedArticle(payload);

    const cleanSlug = slugify(payload.slug || payload.title);
    return {
      ...payload,
      slug: cleanSlug,
      readMinutes: Number.parseInt(String(payload.readMinutes || 5), 10) || 5,
      quickSummary: Array.isArray(payload.quickSummary) && payload.quickSummary.length > 0
        ? payload.quickSummary.slice(0, 3)
        : ["Ajusta operacion y pricing por segmento de demanda.", "Conecta calendario local con disponibilidad y promociones."]
    };
  } catch (error) {
    console.warn(`[blog-bot] GPT fallback de contenido: ${error.message}`);
    return generateArticleFallback(insights, now, { forbiddenTitles });
  }
}

function buildSection(topic, heading, focus) {
  return {
    heading,
    paragraphs: [
      `El tema "${topic}" exige revisar ${focus} con datos simples y accionables cada semana para evitar decisiones reactivas.`,
      `Define un indicador base, ejecuta un ajuste pequeno por turno y documenta el resultado para iterar rapido sin afectar la operacion diaria.`
    ]
  };
}

function generateArticleFallback(insights, now, options = {}) {
  const topicRaw = normalizeSpace(insights?.topic || "optimizacion operativa en restaurantes y hoteles");
  const topicReadable = topicRaw.length > 4 ? topicRaw : "optimizacion operativa en restaurantes y hoteles";
  const dateLabel = new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: BLOG_TIMEZONE
  }).format(now);
  const baseTitle = `Guia practica para aplicar ${topicReadable} en tu operacion`;
  const forbidden = new Set((options.forbiddenTitles || []).map((title) => normalizeSpace(String(title || "")).toLowerCase()));
  const title = forbidden.has(baseTitle.toLowerCase()) ? `${baseTitle} (${dateLabel})` : baseTitle;

  const excerpt = `Aprende como aterrizar ${topicReadable} con acciones concretas para mejorar experiencia de cliente y eficiencia operativa.`;
  const seoDescription = `Implementa ${topicReadable} con un plan simple: medicion, ejecucion y mejora continua en restaurantes y hoteles.`;

  return {
    title,
    slug: slugify(title),
    excerpt,
    seoDescription,
    readMinutes: 5,
    quickSummary: [
      "Prioriza cambios pequenos con impacto medible.",
      "Define responsables por turno y revisa resultados semanalmente.",
      "Escala solo lo que demuestre mejora real."
    ],
    featuredCaption: "Ejecucion operativa basada en datos reales del negocio.",
    featuredImagePrompt: "modern restaurant operations dashboard, no people, warm ambient lighting",
    sections: [
      buildSection(topicReadable, "1. Diagnostico rapido del punto de partida", "la trazabilidad de ventas, reservas y tiempos de respuesta"),
      buildSection(topicReadable, "2. Estandarizacion de procesos clave", "checklists operativos en apertura, servicio y cierre"),
      buildSection(topicReadable, "3. Automatizacion sin friccion", "mensajeria, confirmaciones y seguimiento post-visita"),
      buildSection(topicReadable, "4. Cadencia de mejora continua", "una reunion breve de retrospectiva con acciones concretas")
    ]
  };
}

async function ensureUniqueSlug(baseSlug) {
  let slug = baseSlug;
  let suffix = 2;
  while (true) {
    const candidate = path.join(BLOG_POSTS_DIR, `${slug}.html`);
    try {
      await fs.access(candidate);
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    } catch {
      return slug;
    }
  }
}

function renderArticleHtml(article, publishedAt) {
  const headline = escapeHtml(article.title);
  const excerpt = escapeHtml(article.excerpt);
  const seoDescription = escapeHtml(article.seoDescription || article.excerpt);
  const articlePath = `/blog/posts/${article.slug}.html`;

  const summaryItems = article.quickSummary
    .map((item) => `            <li>${escapeHtml(item)}</li>`)
    .join("\n");

  const sectionsHtml = article.sections
    .map((section) => {
      const paragraphs = section.paragraphs
        .map((paragraph) => `          <p>${escapeHtml(paragraph)}</p>`)
        .join("\n\n");
      return [
        `        <h2>${escapeHtml(section.heading)}</h2>`,
        paragraphs
      ].join("\n");
    })
    .join("\n\n");

  // Imagen destacada
  const featuredImage = article.featuredImageUrl
    ? `<figure class="featured-image"><img src="${article.featuredImageUrl}" alt="Imagen ilustrativa del tema" loading="lazy" style="width:100%;max-height:340px;object-fit:cover;border-radius:14px;margin-bottom:1.2rem;"><figcaption style="color:#a3afc2;font-size:0.98rem;margin-top:0.2rem;">${escapeHtml(article.featuredCaption || "Imagen generada automáticamente")}</figcaption></figure>`
    : "";

  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${headline} | Blog Reservity</title>
    <meta
      name="description"
      content="${seoDescription}"
    />
    <meta property="og:title" content="${headline}" />
    <meta
      property="og:description"
      content="${seoDescription}"
    />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${articlePath}" />
    <meta name="theme-color" content="#07070e" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/blog/blog.css?v=20260515-8" />
  </head>
  <body>
    <a class="skip-link" href="#contenido">Saltar al contenido principal</a>

    <header class="site-header">
      <div class="nav-shell">
        <a href="/" class="nav-logo" aria-label="Ir a la pagina principal de Reservity">
          <svg class="logo-icon" width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#blogLg2)" />
            <path d="M9 11h14M9 16h9M9 21h11" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="22" cy="21" r="3.5" fill="#34d399"/>
            <defs>
              <linearGradient id="blogLg2" x1="1" y1="1" x2="31" y2="31">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#818cf8"/>
              </linearGradient>
            </defs>
          </svg>
          <span>Reservity</span>
        </a>

        <nav class="blog-nav-links" aria-label="Ruta de navegacion">
          <a class="nav-link" href="/">Inicio</a>
          <a class="nav-link" href="/blog/">Blog</a>
          <span class="nav-link is-current" aria-current="page">Articulo</span>
        </nav>
      </div>
    </header>

    <main id="contenido" class="shell post-shell">
      <article>
        <header class="post-header">
          <h1>${headline}</h1>
          <p class="meta" aria-label="Datos del articulo">
            <span>Por ${escapeHtml(BLOG_AUTHOR)}</span>
            <span aria-hidden="true">•</span>
            <time datetime="${publishedAt.isoDate}">${escapeHtml(publishedAt.humanDate)}</time>
            <span aria-hidden="true">•</span>
            <span>Lectura de ${article.readMinutes} min</span>
          </p>
        </header>

        ${featuredImage}

        <section class="quick-summary" aria-labelledby="resumen-title">
          <h2 id="resumen-title">En breve</h2>
          <ul role="list">
${summaryItems}
          </ul>
        </section>

        <div class="post-content">
          <p>
            ${excerpt}
          </p>

${sectionsHtml}
        </div>
      </article>

      <nav class="post-actions" aria-label="Navegacion entre contenidos">
        <a class="btn" href="/blog/">Volver al indice del blog</a>
      </nav>
    </main>

    <footer class="site-footer">
      <div class="shell footer-row">
        <p>Reservity Blog · Contenido para operadores de restaurantes, hoteles y turismo.</p>
        <a href="/">Volver al sitio principal</a>
      </div>
    </footer>
  </body>
</html>
`;
}

function buildFeaturedCardMarkup(post) {
  const caption = post.featuredCaption || "Vista previa del articulo";
  // Imagen destacada en el index
  const image = post.featuredImageUrl
    ? `<div class=\"featured-media\" aria-hidden=\"true\"><img class=\"featured-media-img\" src=\"${post.featuredImageUrl}\" alt=\"Imagen ilustrativa del tema\" loading=\"lazy\"><p class=\"featured-caption\">${escapeHtml(caption)}</p></div>`
    : `<div class=\"featured-media\" aria-hidden=\"true\"><p class=\"featured-caption\">${escapeHtml(caption)}</p></div>`;
  return `
        <article class="featured-card">
          ${image}

          <div class="featured-body">
            <h3>
              <a href="${post.urlPath}">
                ${escapeHtml(post.title)}
              </a>
            </h3>
            <p>
              ${escapeHtml(post.excerpt)}
            </p>
            <div class="meta" aria-label="Datos del articulo">
              <span>${escapeHtml(post.humanDate)}</span>
              <span aria-hidden="true">•</span>
              <span>Lectura de ${post.readMinutes} min</span>
            </div>
            <a class="post-link" href="${post.urlPath}">Leer</a>
          </div>
        </article>
  `;
}

function buildPostListItemMarkup(post) {
  const caption = post.featuredCaption || "Vista previa del articulo";
  const humanDate = post.humanDate || "";
  const readMinutes = Number.isFinite(post.readMinutes) ? post.readMinutes : 5;
  const image = post.featuredImageUrl
    ? `
              <a class="post-card-media" href="${post.urlPath}" aria-label="Ver articulo ${escapeHtml(post.title)}">
                <img class="post-card-media-img" src="${post.featuredImageUrl}" alt="Imagen previa del articulo" loading="lazy">
                <span class="post-card-caption">${escapeHtml(caption)}</span>
              </a>
      `
    : "";

  return `
          <li>
            <article class="post-card">
              ${image}
              <div class="post-card-body">
                <p class="post-card-meta">${escapeHtml(humanDate)} · ${readMinutes} min</p>
                <h3>
                  <a href="${post.urlPath}">
                    ${escapeHtml(post.title)}
                  </a>
                </h3>
                <p>
                  ${escapeHtml(post.excerpt)}
                </p>
                <a href="${post.urlPath}" class="post-link">Leer</a>
              </div>
            </article>
          </li>
  `;
}

async function readPostPreviewData(urlPath) {
  const cleanPath = (urlPath || "").trim();
  if (!cleanPath.startsWith("/blog/posts/")) {
    return null;
  }

  const relativePath = cleanPath.replace(/^\/+/, "");
  const filePath = path.join(ROOT_DIR, relativePath);

  try {
    const html = await fs.readFile(filePath, "utf8");
    const $ = cheerio.load(html);
    const title = normalizeSpace(stripHtmlTags($("h1").first().text() || ""))
      || normalizeSpace(stripHtmlTags($("title").first().text() || "")).replace(/\|\s*blog reservity/i, "").trim();
    const excerpt = normalizeSpace(stripHtmlTags($(".post-content > p").first().text() || ""))
      || normalizeSpace(stripHtmlTags($("meta[name='description']").attr("content") || ""));
    const featuredImageUrl = ($("figure.featured-image img").first().attr("src") || "").trim();
    const featuredCaption = normalizeSpace(stripHtmlTags($("figure.featured-image figcaption").first().text() || ""));
    const humanDate = normalizeSpace(stripHtmlTags($("time").first().text() || ""));

    const readText = $(".meta span").toArray().map((element) => normalizeSpace(stripHtmlTags($(element).text() || "")))
      .find((value) => /lectura de\s+\d+\s+min/i.test(value)) || "";
    const readMinutesMatch = readText.match(/(\d+)/);
    const readMinutes = readMinutesMatch ? Number.parseInt(readMinutesMatch[1], 10) : 5;

    if (!title || !excerpt) {
      return null;
    }

    return {
      title,
      excerpt,
      urlPath: cleanPath,
      featuredImageUrl,
      featuredCaption,
      humanDate,
      readMinutes
    };
  } catch {
    return null;
  }
}

function normalizeImageSource(source) {
  return String(source || "").trim().split("?")[0].toLowerCase();
}

async function updateBlogIndex(post) {
  const currentHtml = await fs.readFile(BLOG_INDEX_FILE, "utf8");
  const $ = cheerio.load(currentHtml, { decodeEntities: false });

  const featured = $(".featured .featured-card").first();
  if (featured.length) {
    featured.replaceWith(buildFeaturedCardMarkup(post));
  }

  const postList = $(".post-list").first();
  if (postList.length) {
    const postPaths = [];
    const seenPaths = new Set([post.urlPath]);

    postList.find("a[href^='/blog/posts/']").each((_, anchor) => {
      const href = ($(anchor).attr("href") || "").trim();
      if (!href || seenPaths.has(href)) {
        return;
      }
      seenPaths.add(href);
      postPaths.push(href);
    });

    const usedImages = new Set();
    const featuredImage = normalizeImageSource(post.featuredImageUrl);
    if (featuredImage) {
      usedImages.add(featuredImage);
    }

    const itemsData = [];
    for (const itemPath of postPaths) {
      const parsed = await readPostPreviewData(itemPath);
      if (!parsed || !parsed.featuredImageUrl) {
        continue;
      }

      const imageKey = normalizeImageSource(parsed.featuredImageUrl);
      if (!imageKey || usedImages.has(imageKey)) {
        continue;
      }

      usedImages.add(imageKey);
      itemsData.push(parsed);
    }

    if (itemsData.length === 0) {
      itemsData.push(post);
    }

    const finalItems = itemsData.slice(0, MAX_LIST_POSTS).map((item) => buildPostListItemMarkup(item));
    postList.html(`\n${finalItems.join("\n")}\n        `);
  }

  const primaryButton = $(".hero-actions .btn").first();
  if (primaryButton.length) {
    primaryButton.attr("href", post.urlPath);
    primaryButton.text("Leer articulo destacado");
  }

  await fs.writeFile(BLOG_INDEX_FILE, $.html(), "utf8");
}

async function saveRunMetadata(data) {
  const payload = {
    generatedAt: new Date().toISOString(),
    model: OPENAI_MODEL,
    ...data
  };
  await fs.writeFile(GENERATED_RUN_FILE, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

async function run() {
  const now = new Date();
  const humanDate = formatDateSpanish(now);
  const isoDate = isoDateInTimezone(now);

  console.log("[blog-bot] Recolectando tendencias...");
  const insights = await gatherInsights();

  console.log(`[blog-bot] Tema detectado: ${insights.topic}`);
  const existingTitles = await readExistingPostTitles();
  let generated = null;

  for (let attempt = 1; attempt <= MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = await generateArticleWithGpt(insights, now, { forbiddenTitles: existingTitles });
    if (isGeneratedArticleTooSimilar(candidate, existingTitles)) {
      console.warn(`[blog-bot] Articulo repetido detectado (intento ${attempt}/${MAX_GENERATION_ATTEMPTS}). Regenerando...`);
      continue;
    }
    generated = candidate;
    break;
  }

  if (!generated) {
    throw new Error("No se pudo generar un articulo lo suficientemente distinto tras varios intentos.");
  }

  const uniqueSlug = await ensureUniqueSlug(generated.slug);
  const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

  const post = {
    ...generated,
    slug: uniqueSlug,
    urlPath: `/blog/posts/${uniqueSlug}.html`,
    humanDate,
    isoDate
  };

  post.featuredImageUrl = await resolveFeaturedImage(post, client, { dryRun: DRY_RUN });

  const postHtml = renderArticleHtml(post, { humanDate, isoDate });
  const postFile = path.join(BLOG_POSTS_DIR, `${uniqueSlug}.html`);

  if (DRY_RUN) {
    console.log("[blog-bot] DRY_RUN activo. No se escribiran archivos.");
    if (DRY_RUN_WRITE_METADATA) {
      await saveRunMetadata({ insights, generated: post, dryRun: true });
      console.log("[blog-bot] DRY_RUN_WRITE_METADATA activo. Se actualizo automation/generated-topics.json.");
    }
    return;
  }

  await fs.writeFile(postFile, postHtml, "utf8");
  await updateBlogIndex(post);
  await saveRunMetadata({ insights, generated: post, postFile: path.relative(ROOT_DIR, postFile) });

  console.log(`[blog-bot] Publicado: ${path.relative(ROOT_DIR, postFile)}`);
  console.log("[blog-bot] Blog index actualizado.");
}

run().catch((error) => {
  console.error("[blog-bot] Error:", error.message);
  process.exitCode = 1;
});