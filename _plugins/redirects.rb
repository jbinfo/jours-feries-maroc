# frozen_string_literal: true

# One redirect page per line of _data/redirects.yml ("old address: new address").
# GitHub Pages has no server redirects: search engines read an instant refresh as a permanent move.
class RedirectPages < Jekyll::Generator
  def generate(site)
    targets = (site.pages + site.documents).to_h { |doc| [doc.url, true] }
    site.data["redirects"].each do |from, to|
      raise "_data/redirects.yml: #{from} is still a real page" if targets[from]
      raise "_data/redirects.yml: #{to} does not exist" unless targets[to]

      name = from.end_with?("/") ? "index.html" : File.basename(from)
      page = Jekyll::PageWithoutAFile.new(site, site.source, from.end_with?("/") ? from : File.dirname(from), name)
      page.data.merge!("layout" => "redirect", "redirect_to" => to, "sitemap" => false)
      site.pages << page
    end
  end
end
