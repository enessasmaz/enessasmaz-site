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

  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));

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
