# frozen_string_literal: true

# Lists the pages that changed since the last publication, for IndexNow (Bing, Yandex, Seznam...;
# Google does not use it). Run by .github/workflows/jekyll.yml, which sends the result after the
# site is online. To see the list without sending it:
#
#   ruby scripts/indexnow.rb old-sitemap.xml _site/sitemap.xml
#
# Prints nothing when no page changed, or when the old sitemap is missing.
# https://www.indexnow.org/documentation

require "cgi"
require "json"
require "time"
require "uri"

ROOT = File.expand_path("..", __dir__)

# { address => time of the last change }
def pages(path)
  return {} unless path && File.size?(path)

  File.read(path, :encoding => "UTF-8").scan(%r{<loc>(.*?)</loc>(?:\s*<lastmod>(.*?)</lastmod>)?}m).to_h do |url, date|
    # The date of a PDF is the time of the build, not of its last change
    [CGI.unescapeHTML(url.strip), (Time.parse(date) if date && !url.end_with?(".pdf"))]
  end
end

before = pages(ARGV[0])
after = pages(ARGV[1])
exit if before.empty? || after.empty?

changed = after.reject { |url, time| before.key?(url) && before[url] == time }.keys
removed = before.keys - after.keys # deleted pages and old addresses that now redirect
exit if (changed + removed).empty?

key = Dir.children(ROOT).filter_map { |name| name[/\A(\h{32})\.txt\z/, 1] }.first or abort "IndexNow key file not found"
puts JSON.generate("host" => URI(after.keys.first).host, "key" => key, "urlList" => changed + removed)
