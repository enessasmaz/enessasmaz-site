module.exports = function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

  eleventyConfig.addFilter("formatDate", (date, locale = "tr") => {
    if (!date) return "";
    const d = new Date(date);
    return d.toLocaleDateString(locale === "tr" ? "tr-TR" : "en-US", {
      year: "numeric", month: "long", day: "numeric"
    });
  });

  eleventyConfig.addFilter("bySlug", (arr, slug) => (arr || []).find((x) => x.slug === slug));

  eleventyConfig.addGlobalData("build", () => Date.now().toString(36));

  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));

  // Yazı yardımcıları: okuma süresi, başlık çapaları, içindekiler
  const stripTags = (html) => String(html || "").replace(/<[^>]+>/g, " ");
  const slugify = (text) => stripTags(text)
    .toLocaleLowerCase("tr")
    .replace(/&[a-z#0-9]+;/g, "")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  eleventyConfig.addFilter("readingTime", (html) => {
    const words = stripTags(html).split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  });

  eleventyConfig.addFilter("toc", (html) => {
    const out = [];
    String(html || "").replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, (_, inner) => {
      out.push({ id: slugify(inner), text: stripTags(inner).trim() });
    });
    return out;
  });

  eleventyConfig.addFilter("anchors", (html) => {
    let s = String(html || "").replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) =>
      `<h2 id="${slugify(inner)}"><a class="h-anchor" href="#${slugify(inner)}" aria-hidden="true" tabindex="-1">#</a>${inner}</h2>`);
    // "Kontrol listesi" / "Checklist" başlığının ardından gelen listeyi işaret kutulu listeye çevir
    s = s.replace(/(<h2 id="(?:kontrol-listesi|checklist)"[\s\S]*?<\/h2>\s*)<ul>/g, '$1<ul class="checklist">');
    // Emoji ile işaretli durum hücrelerini renkli etikete çevir (🟢 Yeşil → yeşil etiket)
    const status = { "🟢": "green", "🟡": "yellow", "🔴": "red", "⛔": "critical" };
    s = s.replace(/<td>(🟢|🟡|🔴|⛔)\s*([^<]*)<\/td>/gu, (_, e, label) =>
      `<td><span class="status status-${status[e]}">${label.trim()}</span></td>`);
    // Tabloları kaydırılabilir kaba sar
    s = s.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, "</table></div>");
    return s;
  });

  eleventyConfig.addCollection("postsTr", (api) =>
    api.getFilteredByGlob("src/tr/blog/posts/*.md").sort((a, b) => b.date - a.date)
  );
  eleventyConfig.addCollection("postsEn", (api) =>
    api.getFilteredByGlob("src/en/blog/posts/*.md").sort((a, b) => b.date - a.date)
  );

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    templateFormats: ["njk", "md", "html", "11ty.js"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
};
