# frozen_string_literal: true

# The homepage and the page of the same year (/fr/feries/2027/) answer the same search. While the
# homepage shows a year, the page of that year tells Google that the homepage is the main one, and
# leaves the sitemap, and the links of the site lead to the homepage. When the homepage moves to the
# next year, the old page becomes normal again.
Jekyll::Hooks.register :site, :post_read do |site|
  site.config["main_pages"] = {}
  site.config["languages"].each do |lang|
    url = lang == site.config["default_language"] ? "/" : "/#{lang}/"
    home = site.pages.find { |page| page.url == url } or raise "Homepage not found: #{url}"
    year = home.data["holidays_years"].first
    same = site.collections["feries"].docs.find { |doc| doc.url == "/#{lang}/feries/#{year}/" } or next
    same.data["canonical"] = url
    same.data["sitemap"] = false
    site.config["main_pages"][same.url] = url
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next if doc.data["canonical"] || doc.output_ext != ".html"

  doc.site.config["main_pages"].each do |from, to|
    doc.output = doc.output.gsub(%(href="#{from}"), %(href="#{to}"))
  end
end
