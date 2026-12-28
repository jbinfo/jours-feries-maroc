# frozen_string_literal: true

# One page per month and language (/fr/jours-feries-aout-maroc.html), written from the dates of the
# holiday pages. The address has no year: the page always shows the year of the homepage.
# A month keeps its page once it has had a holiday since FIRST_YEAR, so that no address disappears.
module MonthPages
  FIRST_YEAR = 2027
  SLUGS = %w[janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre].freeze
  SHORT_DAYS = { "fr" => %w[L Ma Me J V S D], "en" => %w[Mo Tu We Th Fr Sa Su], "ar" => %w[اث ث أر خ ج س أح] }.freeze
  ENGLISH = HolidayFacts::MONTHS["en"].map(&:downcase).freeze

  module_function

  def url(lang, month)
    lang == "en" ? "/en/public-holidays-morocco-#{ENGLISH[month - 1]}.html" : "/#{lang}/jours-feries-#{SLUGS[month - 1]}-maroc.html"
  end

  def days(row)
    (row["first"]..row["last"]).to_a
  end

  def months(site, last_year)
    years = site.data["holiday_years"].select { |year, _langs| (FIRST_YEAR..last_year).cover?(year) }
    years.values.flat_map { |langs| langs.values.first.flat_map { |row| days(row).map(&:month) } }.uniq.sort
  end

  # Weeks of the month, Monday first; nil outside the month
  def grid(year, month, rows)
    first = Date.new(year, month, 1)
    cells = Array.new((first.wday - 1) % 7) + (first..(first.next_month - 1)).map do |day|
      row = rows.find { |item| days(item).include?(day) }
      { "day" => day.day, "holiday" => row && row["name"], "url" => row && row["url"], "rest" => day.saturday? || day.sunday? }
    end
    cells += Array.new(-cells.size % 7)
    cells.each_slice(7).to_a
  end

  def content(site, year, month, lang)
    all = site.data["holiday_years"]
    rows = all[year][lang].select { |row| days(row).any? { |day| day.month == month } }
    inside = rows.flat_map { |row| days(row).each_with_index.map { |day, index| [day, index < row["facts"]["private_days"]] } }
                 .select { |day, _private| day.month == month }
    refs = rows.map { |row| row["ref"] }
    past = all.keys.select { |item| item < year }.sort.reverse.map do |item|
      { "year" => item, "rows" => all[item][lang].select { |row| days(row).any? { |day| day.month == month } } }
    end
    { "number" => month, "year" => year, "name" => HolidayFacts::MONTHS[lang][month - 1], "rows" => rows,
      "public" => inside.size, "private" => inside.count { |_day, company| company },
      "provisional" => rows.any? { |row| row["facts"]["provisional"] },
      "weekends" => site.data["long_weekends"][year][lang]["rows"].select { |item| (item["refs"] & refs).any? },
      "grid" => grid(year, month, rows), "past" => past, "day_names" => HolidayFacts::DAYS[lang].rotate(1).zip(SHORT_DAYS[lang]), }
  end

  def title(lang, name, year)
    { "fr" => "Jours fériés en #{name} #{year} au Maroc", "en" => "Public Holidays in Morocco in #{name} #{year}",
      "ar" => "العطل الرسمية في شهر #{name} #{year} بالمغرب", }[lang]
  end

  def description(lang, data)
    names = data["rows"].map { |row| data["rows"].size > 2 ? row["name"] : "#{row["name"]} (#{row["date"]})" }.join(lang == "ar" ? "، " : ", ")
    text = { "fr" => "Jours fériés en #{data["name"]} #{data["year"]} au Maroc : #{names}. Public, privé et longs week-ends.",
             "en" => "Public holidays in Morocco in #{data["name"]} #{data["year"]}: #{names}. Public and private sectors, long weekends.",
             "ar" => "عطل شهر #{data["name"]} #{data["year"]} في المغرب: #{names}. القطاع العام والخاص ونهايات الأسبوع الطويلة.", }[lang]
    return text if data["rows"].any?

    { "fr" => "Il n'y a pas de jour férié en #{data["name"]} #{data["year"]} au Maroc. Dates des autres années et prochains jours fériés.",
      "en" => "There is no public holiday in Morocco in #{data["name"]} #{data["year"]}. Dates of other years and next public holidays.",
      "ar" => "لا توجد عطلة رسمية في المغرب في شهر #{data["name"]} #{data["year"]}. تواريخ السنوات الأخرى والعطل القادمة.", }[lang]
  end

  def pages(site)
    year = site.pages.find { |page| page.url == "/" }.data["holidays_years"].first
    numbers = months(site, year)
    site.data["months"] = {}
    site.config["languages"].flat_map do |lang|
      site.data["months"][lang] = numbers.map { |month| { "number" => month, "name" => HolidayFacts::MONTHS[lang][month - 1], "url" => url(lang, month) } }
      numbers.map do |month|
        data = content(site, year, month, lang)
        docs = site.collections["feries"].docs.select { |doc| doc.data["lang"] == lang && data["rows"].any? { |row| row["url"] == doc.url } }
        page = Jekyll::PageWithoutAFile.new(site, site.source, lang, File.basename(url(lang, month)))
        page.content = ""
        page.data.merge!("layout" => "month", "lang" => lang, "title" => title(lang, data["name"], year), "month" => data,
                         "description" => description(lang, data), "translation_key" => "month-#{month}", "image" => "public-holidays-morocco.jpeg",
                         "last_modified_at" => docs.filter_map { |doc| doc.data["last_modified_at"] }.max)
        page
      end
    end
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  site.pages.concat(MonthPages.pages(site))
end
