# frozen_string_literal: true

require "cgi"
require "fileutils"

# Religious dates to come and the evening of each moon sighting, in site.data["alerts"][lang],
# and one Atom feed per language that gets an entry when a date is confirmed (confirmed: true).
module DateAlerts
  FEEDS = { "fr" => "/fr/dates-confirmees.xml", "en" => "/en/confirmed-dates.xml", "ar" => "/ar/dates-confirmees.xml" }.freeze
  RAMADAN = { "fr" => "Premier jour du Ramadan", "en" => "First day of Ramadan", "ar" => "أول أيام رمضان" }.freeze
  FEED_TITLE = { "fr" => "Feries.ma : dates religieuses confirmées", "en" => "Feries.ma: confirmed religious dates", "ar" => "Feries.ma: التواريخ الدينية المؤكدة" }.freeze
  CONFIRMED = { "fr" => "Date confirmée", "en" => "Date confirmed", "ar" => "تاريخ مؤكد" }.freeze
  FOLLOW = { "fr" => "Dates religieuses attendues", "en" => "Expected religious dates", "ar" => "التواريخ الدينية المتوقعة" }.freeze

  module_function

  def rows(site, lang)
    months = Tools.hijri_months(site)
    list = site.collections["feries"].docs.select { |doc| doc.data["lang"] == lang && (doc.data["facts"] || {})["religious"] }.map do |doc|
      { "name" => doc.data["facts"]["name"], "url" => doc.url, "first" => doc.data["startDate"], "last" => doc.data["endDate"], "confirmed" => doc.data["confirmed"] == true }
    end
    site.data["ramadan"].each do |year, item|
      list << { "name" => RAMADAN[lang], "url" => "/#{lang}/feries/#{year}/#{item["article"]}.html", "first" => item["first"], "last" => item["first"], "confirmed" => item["confirmed"] == true }
    end
    list.sort_by { |row| row["first"] }.map do |row|
      # The moon is watched on the 29th day of the month before
      index = months.rindex { |month| month["first"] <= row["first"] }
      evening = months[index - 1]["first"] + 28
      row.merge("date" => HolidayFacts.period(row["first"], row["last"], lang), "evening_date" => evening,
                "evening" => HolidayFacts.period(evening, evening, lang, :year => false))
    end
  end

  def entry(id, title, link, updated, content)
    "<entry><id>#{CGI.escapeHTML(id)}</id><title>#{CGI.escapeHTML(title)}</title><link href=\"#{CGI.escapeHTML(link)}\"/>" \
      "<updated>#{updated.utc.iso8601}</updated><content type=\"text\">#{CGI.escapeHTML(content)}</content></entry>"
  end

  def feed(site, lang)
    root = site.config["url"]
    page = site.pages.find { |item| item.data["translation_key"] == "date-alerts" && item.data["lang"] == lang }
    changed = page.data["last_modified_at"] || site.time
    colon = lang == "fr" ? " : " : ": "
    all = site.data["alerts"][lang]
    entries = all.select { |row| row["confirmed"] }.sort_by { |row| row["evening_date"] }.reverse.map do |row|
      evening = Time.utc(row["evening_date"].year, row["evening_date"].month, row["evening_date"].day, 20)
      [evening, entry("#{root}#{row["url"]}##{row["first"]}", "#{CONFIRMED[lang]}#{colon}#{row["name"]}, #{row["date"]}", root + row["url"], evening, "#{row["name"]}#{colon}#{row["date"]}")]
    end
    entries << [changed, entry("#{root}#{page.url}#expected", "#{FOLLOW[lang]} #{all.last["first"].year}", root + page.url, changed, all.map { |row| "#{row["name"]}#{colon}#{row["date"]}" }.join("\n"))]
    "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<feed xmlns=\"http://www.w3.org/2005/Atom\" xml:lang=\"#{lang}\"><id>#{root}#{FEEDS[lang]}</id>" \
      "<title>#{FEED_TITLE[lang]}</title><link rel=\"self\" href=\"#{root}#{FEEDS[lang]}\"/><link href=\"#{root}#{page.url}\"/>" \
      "<author><name>#{CGI.escapeHTML(site.config["author"]["name"])}</name></author><updated>#{entries.map(&:first).max.utc.iso8601}</updated>#{entries.map(&:last).join}</feed>\n"
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  site.data["alerts"] = site.config["languages"].to_h { |lang| [lang, DateAlerts.rows(site, lang)] }
  site.data["alert_feeds"] = DateAlerts::FEEDS
end

# Written after the build, like the phone calendars: the minifier would change the file
Jekyll::Hooks.register :site, :post_write do |site|
  DateAlerts::FEEDS.each do |lang, path|
    file = File.join(site.dest, path)
    FileUtils.mkdir_p(File.dirname(file))
    File.binwrite(file, DateAlerts.feed(site, lang))
  end
end
