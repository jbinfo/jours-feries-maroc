# frozen_string_literal: true

require "date"
require "fileutils"

# Turns the dates and `ref` of the holiday pages (_feries) and _data/holidays.yml into
# ready-to-print answers: date with weekday, days off per sector, title and description.
# Also builds the tables used on the year pages and the phone calendars (.ics).
#
# Each holiday has one page per language, with a permanent address. For a new year: change the
# dates (and the years in the text) of the page, and move the old dates to past_holidays.yml.
#
# When the Ministry of Habous confirms a religious date: fix startDate/endDate if needed and
# add `confirmed: true` to the three pages of that holiday.
module HolidayFacts
  MONTHS = {
    "fr" => %w[janvier février mars avril mai juin juillet août septembre octobre novembre décembre],
    "en" => %w[January February March April May June July August September October November December],
    "ar" => %w[يناير فبراير مارس أبريل ماي يونيو يوليوز غشت شتنبر أكتوبر نونبر دجنبر],
  }.freeze
  DAYS = {
    "fr" => %w[dimanche lundi mardi mercredi jeudi vendredi samedi],
    "en" => %w[Sunday Monday Tuesday Wednesday Thursday Friday Saturday],
    "ar" => %w[الأحد الاثنين الثلاثاء الأربعاء الخميس الجمعة السبت],
  }.freeze
  ICS_FILES = {
    "fr" => { :path => "/calendrier/jours-feries-maroc.ics", :name => "Jours fériés au Maroc" },
    "en" => { :path => "/calendrier/morocco-public-holidays.ics", :name => "Morocco Public Holidays" },
    "ar" => { :path => "/calendrier/jours-feries-maroc-ar.ics", :name => "العطل الرسمية في المغرب" },
  }.freeze

  module_function

  def day_and_month(date, lang, month: true)
    weekday = DAYS[lang][date.wday]
    name = MONTHS[lang][date.month - 1]
    return "#{weekday}, #{name} #{date.day}" if lang == "en"

    number = lang == "fr" && date.day == 1 ? "1er" : date.day
    [weekday, number, (name if month)].compact.join(" ")
  end

  # "jeudi 14 janvier 2027", "mercredi 10 et jeudi 11 mars 2027", "du ... au ... 2024"
  def period(first, last, lang, year: true)
    ending = year ? (lang == "en" ? ", #{last.year}" : " #{last.year}") : ""
    return day_and_month(first, lang) + ending if first == last

    from = day_and_month(first, lang, :month => lang == "en" || first.month != last.month)
    to = day_and_month(last, lang)
    text = if last == first + 1
             { "fr" => "#{from} et #{to}", "en" => "#{from} and #{to}", "ar" => "#{from} و#{to}" }
           else
             { "fr" => "du #{from} au #{to}", "en" => "#{from} to #{to}", "ar" => "من #{from} إلى #{to}" }
           end
    text[lang] + ending
  end

  def facts(doc, holiday)
    lang = doc.data["lang"]
    first = doc.data["startDate"]
    last = doc.data["endDate"]
    names = holiday[lang]
    provisional = doc.data["religious"] || holiday["lunar"]
    provisional = false if doc.data["confirmed"]
    days = (last - first).to_i + 1
    private_days = holiday["private_days"] || days

    {
      "name" => names["name"],
      "date" => period(first, last, lang),
      "first_day" => day_and_month(first, lang),
      "public_days" => days,
      "public" => public_text(first, last, days, lang),
      "private_days" => private_days,
      "private" => private_text(first, last, days, private_days, lang),
      "practice" => holiday["practice"],
      "provisional" => provisional,
      "religious" => holiday["lunar"] == true,
      "sources" => holiday["sources"] || %w[maroc mmsp bdj],
      "heading" => heading(names["title"] || names["name"], first.year, lang, holiday["era"]),
      "lead" => lead([names["the"], era_year(holiday["era"], first.year)].compact.join(" "), first, provisional, lang),
      "summary" => summary(days, private_days, lang),
    }
  end

  # 2977 for the Amazigh year that starts in 2027
  def era_year(era, year)
    year + era if era
  end

  def heading(name, year, lang, era = nil)
    year = "#{era_year(era, year)} (#{year})" if era
    { "fr" => "#{name} #{year} au Maroc", "en" => "#{name} #{year} in Morocco", "ar" => "#{name} #{year} في المغرب" }[lang]
  end

  def lead(the, first, provisional, lang)
    day = day_and_month(first, lang)
    if provisional
      { "fr" => "En #{first.year}, #{the} devrait tomber le #{day} au Maroc.",
        "en" => "In #{first.year}, #{the} is expected on #{day} in Morocco.",
        "ar" => "الموعد المتوقع: #{the} في المغرب سنة #{first.year} يوم #{day}.", }[lang]
    else
      { "fr" => "En #{first.year}, #{the} tombe le #{day} au Maroc.",
        "en" => "In #{first.year}, #{the} falls on #{day} in Morocco.",
        "ar" => "#{the} في المغرب سنة #{first.year}: يوم #{day}.", }[lang]
    end
  end

  def public_text(first, last, days, lang)
    dates = period(first, last, lang, :year => false)
    { "fr" => "#{days} jour#{"s" if days > 1} férié#{"s" if days > 1} : #{dates}",
      "en" => "#{days} day#{"s" if days > 1} off: #{dates}",
      "ar" => "#{days > 1 ? "يوما عطلة" : "يوم عطلة واحد"}: #{dates}", }[lang]
  end

  def private_text(first, last, days, private_days, lang)
    return public_text(first, last, days, lang) if private_days == days

    public_text(first, first + private_days - 1, private_days, lang) +
      { "fr" => ". Certaines entreprises accordent aussi le deuxième jour",
        "en" => ". Some companies also give the second day",
        "ar" => ". وتمنح بعض المقاولات اليوم الثاني أيضا", }[lang]
  end

  def summary(days, private_days, lang)
    if private_days != days
      { "fr" => "2 jours fériés dans le public, 1 ou 2 jours dans le privé selon l'entreprise. Dates, traditions et sources officielles.",
        "en" => "2 days off in the public sector, 1 or 2 in the private sector depending on the company. Dates, traditions and official sources.",
        "ar" => "يوما عطلة في القطاع العام، ويوم أو يومان في القطاع الخاص حسب المقاولة. التواريخ والتقاليد والمصادر الرسمية.", }[lang]
    elsif days > 1
      { "fr" => "#{days} jours fériés, dans le public et le privé. Dates, traditions et sources officielles.",
        "en" => "#{days} days off in the public and private sectors. Dates, traditions and official sources.",
        "ar" => "يوما عطلة في القطاعين العام والخاص. التواريخ والتقاليد والمصادر الرسمية.", }[lang]
    else
      { "fr" => "Jour férié dans le public et le privé. Date, histoire et sources officielles.",
        "en" => "A day off in the public and private sectors. Date, history and official sources.",
        "ar" => "عطلة في القطاعين العام والخاص. التاريخ والمعنى والمصادر الرسمية.", }[lang]
    end
  end

  # Fills the holiday pages, then site.data["holiday_years"][year][lang] with table rows
  def apply(site)
    holidays = site.data["holidays"]
    dates = Hash.new { |hash, ref| hash[ref] = {} }
    pages = Hash.new { |hash, ref| hash[ref] = {} }

    site.data["past_holidays"].to_h.each do |year, list|
      list.each { |ref, (first, last)| dates[ref][year.to_i] = [first, last || first] }
    end

    site.collections["feries"].docs.each do |doc|
      ref = doc.data["ref"] or next
      holiday = holidays.fetch(ref) { raise "#{doc.relative_path}: unknown holiday ref '#{ref}'" }
      year = doc.data["startDate"].year
      doc.data["translation_key"] = "#{ref}-#{year}"
      dates[ref][year] = [doc.data["startDate"], doc.data["endDate"]]
      raise "#{doc.relative_path}: '#{ref}' already has a page in this language" if pages[ref][doc.data["lang"]]

      facts = facts(doc, holiday)
      doc.data["facts"] = facts
      doc.data["description"] ||= "#{facts["lead"]} #{facts["summary"]}"
      pages[ref][doc.data["lang"]] = doc
    end

    site.data["holiday_years"] = tables(dates, pages, holidays)
    pages.each do |ref, by_lang|
      by_lang.each do |lang, doc|
        doc.data["facts"]["by_year"] = dates[ref].sort.map { |year, (first, last)| { "year" => year, "date" => period(first, last, lang, :year => false) } }
      end
    end
  end

  def tables(dates, pages, holidays)
    result = {}
    dates.each do |ref, years|
      years.each do |year, (first, last)|
        pages[ref].each do |lang, doc|
          same_year = doc.data["startDate"].year == year
          (((result[year] ||= {})[lang] ||= [])) << {
            "ref" => ref, "first" => first, "last" => last,
            "name" => holidays[ref][lang]["name"],
            "date" => period(first, last, lang, :year => false),
            "url" => doc.url,
            "description" => (doc.data["description"] if same_year),
            "facts" => (doc.data["facts"] if same_year),
          }
        end
      end
    end
    result.each_value { |langs| langs.each_value { |rows| rows.sort_by! { |row| row["first"] } } }
    result
  end

  # Days off per sector in a year, and how many fall on a Saturday or Sunday
  def totals(site)
    site.data["holiday_years"].to_h do |year, langs|
      rows = langs.values.first.select { |row| row["facts"] }
      days = rows.flat_map { |row| (row["first"]..row["last"]).to_a }
      [year, { "public" => days.size,
               "public_weekend" => days.count { |day| day.saturday? || day.sunday? },
               "private" => rows.sum { |row| row["facts"]["private_days"] }, }]
    end
  end

  def ics(site, lang)
    config = ICS_FILES[lang]
    stamp = site.time.utc.strftime("%Y%m%dT%H%M%SZ")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Feries.ma//Morocco public holidays//#{lang.upcase}",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:#{escape(config[:name])}",
             "X-WR-TIMEZONE:Africa/Casablanca", "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D",]
    docs = site.collections["feries"].docs.select { |doc| doc.data["facts"] && doc.data["lang"] == lang }
    docs.sort_by { |doc| doc.data["startDate"] }.each do |doc|
      facts = doc.data["facts"]
      labels = site.data["labels"]
      title = facts["name"]
      title += " (#{labels["provisional"][lang]})" if facts["provisional"]
      url = site.config["url"] + doc.url
      note = "#{labels["public"][lang]}: #{facts["public"]}\n#{labels["private"][lang]}: #{facts["private"]}\n#{url}"
      lines.push("BEGIN:VEVENT", "UID:#{doc.data["translation_key"]}@feries.ma", "DTSTAMP:#{stamp}",
                 "DTSTART;VALUE=DATE:#{doc.data["startDate"].strftime("%Y%m%d")}",
                 "DTEND;VALUE=DATE:#{(doc.data["endDate"] + 1).strftime("%Y%m%d")}",
                 "SUMMARY:#{escape(title)}", "DESCRIPTION:#{escape(note)}", "URL:#{url}",
                 "TRANSP:TRANSPARENT", "END:VEVENT")
    end
    (lines << "END:VCALENDAR").map { |line| fold(line) }.join("\r\n") + "\r\n"
  end

  def escape(text)
    text.gsub("\\", "\\\\\\\\").gsub(";", "\\;").gsub(",", "\\,").gsub("\n", "\\n")
  end

  # RFC 5545: lines of 75 bytes at most, never cutting inside a character
  def fold(line)
    line.each_char.with_object([+""]) do |char, parts|
      parts << +" " if parts.last.bytesize + char.bytesize > 75
      parts.last << char
    end.join("\r\n")
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  HolidayFacts.apply(site)
  site.data["holiday_totals"] = HolidayFacts.totals(site)
end

# Written after the build: the HTML minifier would break the line format of .ics files
Jekyll::Hooks.register :site, :post_write do |site|
  HolidayFacts::ICS_FILES.each do |lang, config|
    path = File.join(site.dest, config[:path])
    FileUtils.mkdir_p(File.dirname(path))
    File.binwrite(path, HolidayFacts.ics(site, lang))
  end
end
