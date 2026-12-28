# frozen_string_literal: true

require "cgi"
require "json"

# Data and first version of the small tools: "is today a holiday?", working days, Hijri date, widget.
# The site is built every night, so the text in the page is right for the day; js/tools.js writes the
# same sentences again in the browser, in case the page was built the day before.
module Tools
  module_function

  # Every day off of every known year, one by one
  def days_off(site, lang)
    site.data["holiday_years"].sort.flat_map do |_year, langs|
      langs[lang].flat_map do |row|
        limit = site.data["holidays"][row["ref"]]["private_days"]
        (row["first"]..row["last"]).each_with_index.map do |day, index|
          { "d" => day.iso8601, "n" => row["name"], "u" => row["url"],
            "p" => ((row["facts"] || {})["provisional"] ? 1 : 0), "s" => (limit && index >= limit ? 1 : 0), }
        end
      end
    end
  end

  # First days of the Hijri months: hijri.yml + the months known from the holidays
  def hijri_months(site)
    months = site.data["hijri"].flat_map do |year, list|
      list.map { |number, item| { "year" => year, "number" => number, "first" => item["first"], "confirmed" => item["confirmed"] == true } }
    end
    { "islamic-new-year" => [1, 0], "mawlid" => [3, 11], "eid-al-fitr" => [10, 0], "eid-al-adha" => [12, 9] }.each do |ref, (number, shift)|
      doc = site.collections["feries"].docs.find { |page| page.data["ref"] == ref }
      first = doc.data["startDate"] - shift
      months << { "year" => hijri_year(first), "number" => number, "first" => first, "confirmed" => doc.data["confirmed"] == true }
    end
    site.data["ramadan"].each_value do |item|
      months << { "year" => hijri_year(item["first"]), "number" => 9, "first" => item["first"], "confirmed" => item["confirmed"] == true }
    end
    check(months.sort_by { |month| month["first"] })
  end

  def hijri_year(date)
    # A Hijri year is 354.367 days; 1 Moharram 1448 was June 17, 2026. Ten days later: away from the limit.
    1448 + ((date + 10 - Date.new(2026, 6, 17)) / 354.367).floor
  end

  def check(months)
    months.each_cons(2) do |month, following|
      length = (following["first"] - month["first"]).to_i
      expected = month["number"] == 12 ? [month["year"] + 1, 1] : [month["year"], month["number"] + 1]
      next if [29, 30].include?(length) && [following["year"], following["number"]] == expected

      raise "Hijri months: #{month["number"]}/#{month["year"]} has #{length} days before #{following["number"]}/#{following["year"]}, check _data/hijri.yml"
    end
    months
  end

  def data(site, lang, days, months)
    { "lang" => lang, "holidays" => days, "text" => site.data["tools"][lang],
      "days" => HolidayFacts::DAYS[lang], "months" => HolidayFacts::MONTHS[lang],
      "hijri" => months.map { |month| { "d" => month["first"].iso8601, "m" => month["number"], "y" => month["year"], "c" => month["confirmed"] ? 1 : 0 } }, }
  end

  # The four sentences below exist in js/tools.js too: change both
  def fill(text, values)
    values.reduce(text) { |result, (key, value)| result.gsub("{#{key}}", value.to_s) }
  end

  def distance(count, text)
    form = if count == 1 then "one"
           elsif count == 2 then "two"
           elsif (3..10).cover?(count % 100) then "few"
           else "many"
           end
    fill(text["in"][form], "n" => count)
  end

  def link(day, text)
    extra = day["s"] == 1 ? " (#{text["public_only"]})" : ""
    %(<a href="#{day["u"]}"><strong>#{CGI.escapeHTML(day["n"])}</strong></a>#{extra})
  end

  def answer(date, days, text, lang, key)
    day = days.find { |item| item["d"] == date.iso8601 }
    fill(text["#{key}_#{day ? "yes" : "no"}"], "date" => HolidayFacts.period(date, date, lang), "holiday" => day && link(day, text))
  end

  def following(date, days, text, lang)
    day = days.find { |item| item["d"] > date.iso8601 } or return ""
    found = Date.iso8601(day["d"])
    note = distance((found - date).to_i, text) + (day["p"] == 1 ? text["comma"] + text["provisional"] : "")
    fill(text["next"], "holiday" => link(day, text), "date" => HolidayFacts.period(found, found, lang), "in" => note)
  end

  def hijri(date, months, text, lang)
    month = months.reverse.find { |item| item["first"] <= date }
    return "" if month.nil? || (date - month["first"]).to_i > 29

    name = "#{(date - month["first"]).to_i + 1} #{text["hijri_months"][month["number"] - 1]} #{month["year"]}"
    sentence = fill(text["hijri"], "date" => HolidayFacts.period(date, date, lang), "hijri" => "<strong>#{name}</strong>")
    month["confirmed"] ? sentence : "#{sentence} #{text["hijri_provisional"]}"
  end

  def upcoming(date, days, text, lang, count)
    days.select { |day| day["d"] > date.iso8601 }.first(count).map do |day|
      found = Date.iso8601(day["d"])
      { "date" => HolidayFacts.period(found, found, lang) + (day["p"] == 1 ? "*" : ""), "holiday" => link(day, text),
        "in" => distance((found - date).to_i, text), }
    end
  end

  def hijri_rows(months, text, lang, today)
    months.each_with_index.map do |month, index|
      following = months[index + 1]
      { "name" => "#{text["hijri_months"][month["number"] - 1]} #{month["year"]}", "confirmed" => month["confirmed"],
        "date" => HolidayFacts.period(month["first"], month["first"], lang), "number" => month["number"],
        "over" => following && following["first"] <= today, }
    end
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  today = site.time.utc.to_date # Morocco is on GMT all year since September 20, 2026
  months = Tools.hijri_months(site)
  site.data["tool"] = site.config["languages"].to_h do |lang|
    text = site.data["tools"][lang]
    days = Tools.days_off(site, lang)
    coming = days.select { |day| day["d"] >= (today - 7).iso8601 }
    [lang, {
      "today" => Tools.answer(today, days, text, lang, "today"),
      "tomorrow" => Tools.answer(today + 1, days, text, lang, "tomorrow"),
      "next" => Tools.following(today, days, text, lang),
      "upcoming" => Tools.upcoming(today, days, text, lang, 5),
      "hijri" => Tools.hijri(today, months, text, lang),
      "hijri_rows" => Tools.hijri_rows(months, text, lang, today),
      "json" => JSON.generate(Tools.data(site, lang, coming, months)).gsub("</", "<\\/"),
      "json_all" => JSON.generate(Tools.data(site, lang, days, months)).gsub("</", "<\\/"),
      "first_day" => Date.new(site.data["holiday_years"].keys.min, 1, 1).iso8601,
      "last_day" => Date.new(site.data["holiday_years"].keys.max, 12, 31).iso8601,
      "date" => today.iso8601,
    },]
  end
end
