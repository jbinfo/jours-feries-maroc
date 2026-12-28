# frozen_string_literal: true

# Working days of each month (Monday to Friday), in site.data["working_days"][year]
module WorkingDays
  module_function

  def count(first, last, off)
    (first..last).count { |day| !day.saturday? && !day.sunday? && !off.include?(day.iso8601) }
  end

  def year(year, days)
    off = { "public" => days.map { |day| day["d"] }, "private" => days.reject { |day| day["s"] == 1 }.map { |day| day["d"] } }
    rows = (1..12).map do |month|
      first = Date.new(year, month, 1)
      { "number" => month }.merge(off.transform_values { |list| count(first, first.next_month - 1, list) })
    end
    { "months" => rows, "public" => rows.sum { |row| row["public"] }, "private" => rows.sum { |row| row["private"] } }
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  days = Tools.days_off(site, site.config["default_language"])
  site.data["working_days"] = site.data["holiday_years"].keys.to_h { |year| [year, WorkingDays.year(year, days)] }
  site.data["month_names"] = HolidayFacts::MONTHS
end
