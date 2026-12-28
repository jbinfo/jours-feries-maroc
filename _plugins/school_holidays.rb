# frozen_string_literal: true

require "date"

# Turns _data/school_holidays.yml and _data/international_schools.yml into dates ready to print,
# in site.data["school"][lang] and site.data["international"][lang].
# Runs after holiday_facts.rb, which gives the dates of the public holidays.
module SchoolHolidays
  module_function

  def row(first, last, lang, today)
    { "first" => first, "last" => last,
      "date" => HolidayFacts.period(first, last, lang),
      "short_date" => HolidayFacts.period(first, last, lang, :year => false),
      "back" => HolidayFacts.period(last + 1, last + 1, lang, :year => false),
      "over" => last < today, "now" => (first..last).cover?(today), }
  end

  def day_off(site, item, lang, today)
    holiday = site.data["holiday_years"][item["year"]][lang].find { |found| found["ref"] == item["ref"] }
    first = holiday["first"]
    last = item["to"] ? first + item["to"] : holiday["last"]
    row(first + item["from"].to_i, last, lang, today)
      .merge("ref" => item["ref"], "name" => holiday["name"], "url" => holiday["url"],
             "provisional" => (holiday["facts"] || {})["provisional"])
  end

  # First day of class after a break: later when a public holiday follows the break, as in May 2027
  def back_to_class(item, days_off, lang)
    day = item["last"] + 1
    while (holiday = days_off.find { |off| (off["first"]..off["last"]).cover?(day) })
      day = holiday["last"] + 1
      provisional = holiday["provisional"]
    end
    { "back" => HolidayFacts.period(day, day, lang, :year => false), "back_provisional" => provisional }
  end

  def exam(item, lang, today)
    text = ->(date) { HolidayFacts.period(date, date, lang, :year => false) if date }
    second = row(item["second_first"], item["second_last"], lang, today)["short_date"] if item["second_first"]
    { "name" => item[lang], "date" => row(item["first"], item["last"], lang, today)["short_date"],
      "results" => text.call(item["results"]), "second" => second, "second_results" => text.call(item["second_results"]), }
  end

  def international_school(item, names, lang, today)
    breaks = item["breaks"].map do |entry|
      day = entry["last"] + 1
      day += 1 while day.saturday? || day.sunday?
      row(entry["first"], entry["last"], lang, today)
        .merge("name" => names[entry["name"]][lang], "provisional" => entry["moon"],
               "back" => HolidayFacts.period(day, day, lang, :year => false))
    end
    { "id" => item["id"], "name" => item[lang], "note" => item["note_#{lang}"], "url" => item["url"],
      "source" => item["source_#{lang}"], "breaks" => breaks, "next" => breaks.find { |found| !found["over"] },
      "start" => HolidayFacts.period(item["start"], item["start"], lang),
      "end" => HolidayFacts.period(item["end"], item["end"], lang), }
  end

  def international(site, lang)
    data = site.data["international_schools"]
    today = site.time.to_date
    data["groups"].map do |group|
      { "name" => group[lang], "schools" => group["schools"].map { |item| international_school(item, data["names"], lang, today) } }
    end
  end

  def build(site, lang)
    data = site.data["school_holidays"]
    today = site.time.to_date
    days = %w[classes_start classes_end classes_end_bac].to_h { |key| [key, HolidayFacts.period(data[key], data[key], lang)] }
    days_off = data["days_off"].map { |item| day_off(site, item, lang, today) }
    breaks = data["breaks"].map do |item|
      row(item["first"], item["last"], lang, today).merge("name" => item[lang]).merge(back_to_class(item, days_off, lang))
    end
    days.merge("year" => data["year"], "breaks" => breaks, "next" => breaks.find { |item| !item["over"] },
               "days_off" => days_off, "adha" => days_off.find { |item| item["ref"] == "eid-al-adha" },
               "exams" => data["exams"].map { |item| exam(item, lang, today) })
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  languages = site.config["languages"]
  site.data["school"] = languages.to_h { |lang| [lang, SchoolHolidays.build(site, lang)] }
  site.data["international"] = languages.to_h { |lang| [lang, SchoolHolidays.international(site, lang)] }
end
