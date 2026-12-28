# frozen_string_literal: true

require "json"

# Days without class of each school, for the "children at school?" choice of the leave calculator,
# in site.data["school_calendars"][lang]. Runs after school_holidays.rb.
module ToolsSchool
  module_function

  # f, l: first and last day; n: name; m: 1 when the date depends on the moon; s: 1 for the summer
  def range(first, last, name, moon: false, summer: false)
    { "f" => first.iso8601, "l" => last.iso8601, "n" => name }.merge(moon ? { "m" => 1 } : {}).merge(summer ? { "s" => 1 } : {})
  end

  # The next school year is not published: stop before the earliest start of this year, one year later (same weekday)
  def last_day(site)
    schools = site.data["international_schools"]["groups"].flat_map { |group| group["schools"] }
    [site.data["school_holidays"]["classes_start"], *schools.map { |school| school["start"] }].min + 363
  end

  def ministry(site, lang, text, last)
    school = site.data["school"][lang]
    breaks = school["breaks"].map { |item| range(item["first"], item["last"], item["name"]) }
    days_off = school["days_off"].map { |item| range(item["first"], item["last"], item["name"], :moon => item["provisional"]) }
    { "b" => breaks + days_off + [range(site.data["school_holidays"]["classes_end"] + 1, last, text["summer"], :summer => true)] }
  end

  def foreign(item, names, lang, text, last)
    breaks = item["breaks"].map { |entry| range(entry["first"], entry["last"], names[entry["name"]][lang], :moon => entry["moon"]) }
    days = item["days"].to_a.map { |day| range(day, day, text["day"]) }
    { "b" => breaks + days + [range(item["end"] + 1, last, text["summer"], :summer => true)] }
      .merge(item["unlisted_holidays"] ? { "u" => 1 } : {})
  end

  def build(site, lang)
    text = site.data["tools_school"][lang]
    data = site.data["international_schools"]
    last = last_day(site)
    schools = { "ministry" => ministry(site, lang, text, last) }
    data["groups"].each do |group|
      group["schools"].each { |item| schools[item["id"]] = foreign(item, data["names"], lang, text, last) }
    end
    { "year" => last.year, "json" => JSON.generate("until" => last.iso8601, "text" => text, "schools" => schools).gsub("</", "<\\/") }
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  site.data["school_calendars"] = site.config["languages"].to_h { |lang| [lang, ToolsSchool.build(site, lang)] }
end
