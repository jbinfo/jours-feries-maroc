# frozen_string_literal: true

require "json"

# Data of the custom calendar (js/calendar-page.js, js/calendar-maker.js), in site.data["calendar_tool"][lang].
# Runs after school_holidays.rb and tools.rb.
module CalendarTool
  module_function

  # The years to print: the year of the homepage and the next ones, when their dates are known
  def years(site)
    first = site.pages.find { |page| page.url == "/" }.data["holidays_years"].first.to_i
    site.data["holiday_years"].keys.map(&:to_i).select { |year| year >= first }.sort
  end

  # The school year, from September to August, as long as it is not over and the public holidays of its two years are known
  def school_year(site)
    label = site.data["school_holidays"]["year"].to_s
    first, last = label.split("-").map(&:to_i)
    known = [first, last].all? { |year| site.data["holiday_years"].key?(year) }
    { "label" => label, "first" => first } if known && site.time.to_date <= Date.new(last, 8, 31)
  end

  # Dates of the schools: b = days without class, d = first and last day of class and exams. n: names, p: provisional.
  # ministry: Moroccan schools, public and private; the others: _data/international_schools.yml. u: its calendar leaves out some public holidays
  def schools(site)
    langs = site.config["languages"]
    names = site.data["calendar_maker"]["calendar"]
    data = site.data["school_holidays"]
    row = ->(first, last, name, provisional = nil) { { "f" => first.iso8601, "l" => last.iso8601, "n" => name }.merge(provisional ? { "p" => 1 } : {}) }
    day = ->(date, key) { row.call(date, date, langs.to_h { |lang| [lang, names[lang][key]] }) }
    # Schools close longer than the offices for the two Eids
    eids = data["days_off"].each_index.select { |i| data["days_off"][i]["to"] }.map do |i|
      off = site.data["school"][langs.first]["days_off"][i]
      row.call(off["first"], off["last"], langs.to_h { |lang| [lang, site.data["school"][lang]["days_off"][i]["name"]] }, off["provisional"])
    end
    breaks = data["breaks"].map { |item| row.call(item["first"], item["last"], item.slice(*langs)) }
    exams = data["exams"].map { |item| row.call(item["first"], item["last"], item["short"]) }
    foreign = site.data["international_schools"]
    title = ->(key) { langs.to_h { |lang| [lang, (names[lang]["school_breaks"] || {})[key] || foreign["names"][key][lang]] } }
    closed = langs.to_h { |lang| [lang, capital(site.data["tools_school"][lang]["day"])] }
    others = foreign["groups"].flat_map { |group| group["schools"] }.to_h do |school|
      days = (school["days"] || []).slice_when { |before, after| after != before + 1 }.map { |list| row.call(list.first, list.last, closed) }
      [school["id"], { "b" => school["breaks"].map { |item| row.call(item["first"], item["last"], title.call(item["name"]), item["moon"]) } + days,
                       "d" => [day.call(school["start"], "classes_start"), day.call(school["end"], "classes_end")] }.merge(school["unlisted_holidays"] ? { "u" => 1 } : {})]
    end
    { "ministry" => { "b" => breaks + eids, "d" => [day.call(data["classes_start"], "classes_start"), *exams, day.call(data["classes_end"], "classes_end")] } }.merge(others)
  end

  # f, l: first and last day; r: religious; p: provisional; s: days given in the private sector when the public has more
  def holidays(site, year)
    langs = site.data["holiday_years"][year]
    langs["fr"].map do |row|
      names = langs.to_h { |lang, rows| [lang, rows.find { |item| item["ref"] == row["ref"] && item["first"] == row["first"] }["name"]] }
      private_days = site.data["holidays"][row["ref"]]["private_days"]
      facts = row["facts"] || {}
      { "f" => row["first"].iso8601, "l" => row["last"].iso8601, "n" => names }
        .merge(facts["religious"] ? { "r" => 1 } : {}).merge(facts["provisional"] ? { "p" => 1 } : {})
        .merge(private_days ? { "s" => private_days } : {})
    end
  end

  # First day of each Hijri month of these years in Morocco, as on the page of the Hijri date (_data/hijri.yml)
  def hijri(site, years)
    months = Tools.hijri_months(site)
    before = months.rindex { |month| month["first"] <= Date.new(years.first, 1, 1) } || 0
    months[before..].take_while { |month| month["first"].year <= years.last }.map { |month| { "d" => month["first"].iso8601, "m" => month["number"], "y" => month["year"] } }
  end

  def texts(site)
    label = site.data["school_holidays"]["year"]
    site.data["calendar_maker"]["calendar"].to_h do |lang, text|
      days = HolidayFacts::DAYS[lang].rotate(1).map { |day| capital(day) }
      [lang, text.merge("months" => HolidayFacts::MONTHS[lang].map { |month| capital(month) }, "days" => days, "hijri_months" => site.data["tools"][lang]["hijri_months"], "school" => text["school"].sub("{year}", label))]
    end
  end

  def capital(word)
    word[0].upcase + word[1..]
  end

  # Donation settings of _config.yml. Nothing filled in: no question before the download.
  def donation(site)
    settings = site.config["donation"] || {}
    rib = settings["rib"].to_s.delete("^0-9")
    link = settings["link"].to_s.strip
    raise "donation: the link must start with https://" unless link.empty? || link.start_with?("https://")
    raise "donation: write the RIB between quotes, 24 digits with a correct key (got #{rib.length} digits)" unless rib.empty? || rib?(rib)

    code = settings["qr"].to_s
    raise "donation: the QR code is not the one of this RIB" unless code.empty? || qr?(code, rib)
    return nil if link.empty? && rib.empty?

    { "amount" => settings["amount"] || 50, "link" => link, "rib" => rib.sub(/\A(\d{3})(\d{3})(\d{16})(\d{2})\z/, '\1 \2 \3 \4'),
      "name" => settings["name"].to_s, "bank" => settings["bank"].to_s, "swift" => settings["swift"].to_s, "qr" => code, }
  end

  # The code of the bank apps holds the bank, the rest of the RIB, and ends with a checksum (CRC-16) of everything before
  def qr?(code, rib)
    crc = code[0..-5].each_byte.reduce(0xFFFF) do |sum, byte|
      8.times.reduce(sum ^ (byte << 8)) { |value, _| ((value & 0x8000).zero? ? value << 1 : (value << 1) ^ 0x1021) & 0xFFFF }
    end
    rib.length == 24 && code.include?("0103#{rib[0, 3]}") && code.include?("0421#{rib[3..]}") && code[-4..] == format("%04X", crc)
  end

  # Bank, town, account, then a key: 97 minus the remainder of the first 22 digits followed by 00
  def rib?(digits)
    digits.length == 24 && 97 - ((digits[0, 22].to_i * 100) % 97) == digits[22, 2].to_i
  end

  def build(site, lang)
    list = years(site)
    term = school_year(site)
    printed = list.to_h { |year| [year, holidays(site, year)] }
    # The autumn of a school year that began the year before
    printed[term["first"]] ||= holidays(site, term["first"]).select { |item| item["f"] >= "#{term["first"]}-09-01" } if term
    ui = site.data["calendar_maker"]["ui"][lang]
    home = lang == site.config["default_language"] ? "/" : "/#{lang}/"
    data = { "lang" => lang, "home" => site.config["url"] + home, "years" => list, "holidays" => printed,
             "schools" => schools(site),
             "hijri" => hijri(site, list), "text" => texts(site), "ui" => ui.reject { |key, _| key.start_with?("step_", "show_") }, "donation" => donation(site), }
    { "years" => list, "donation" => donation(site), "school_year" => site.data["school_holidays"]["year"], "term" => term, "json" => JSON.generate(data).gsub("</", "<\\/") }
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  site.data["calendar_tool"] = site.config["languages"].to_h { |lang| [lang, CalendarTool.build(site, lang)] }
  # The year and the number of designs follow the data: in the block of the other pages, and in the title and description of the tool
  year = CalendarTool.years(site).first.to_s
  values = { "{year}" => year, "{term}" => (CalendarTool.school_year(site) || { "label" => year })["label"], "{count}" => site.data["calendar_maker"]["designs"].length.to_s }
  complete = ->(text) { values.reduce(text) { |result, (key, value)| result.gsub(key, value) } }
  site.data["calendar_maker"]["promo"].each_value { |texts| texts.transform_values!(&complete) }
  site.pages.select { |page| page.data["translation_key"] == "custom-calendar" }.each do |page|
    %w[title description].each { |key| page.data[key] = complete.call(page.data[key]) }
  end
end
