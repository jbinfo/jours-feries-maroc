# frozen_string_literal: true

# Sunset of every day of Ramadan in each city of _data/cities.yml, in site.data["ftour"].
# Calculated from the position of the sun (NOAA formulas), rounded up to the next minute.
module Ramadan
  module_function

  def rad(degrees)
    degrees * Math::PI / 180
  end

  # Minutes after midnight, GMT
  def sunset(date, lat, lon)
    minutes = 18 * 60
    3.times do
      century = (date.jd - 2_451_545 + ((minutes / 60.0) - 12) / 24) / 36_525
      mean = (280.46646 + (century * (36_000.76983 + (century * 0.0003032)))) % 360
      anomaly = 357.52911 + (century * (35_999.05029 - (0.0001537 * century)))
      orbit = 0.016708634 - (century * (0.000042037 + (0.0000001267 * century)))
      center = (Math.sin(rad(anomaly)) * (1.914602 - (century * 0.004817))) + (Math.sin(rad(2 * anomaly)) * 0.019993) + (Math.sin(rad(3 * anomaly)) * 0.000289)
      node = 125.04 - (1934.136 * century)
      apparent = mean + center - 0.00569 - (0.00478 * Math.sin(rad(node)))
      tilt = 23.4392911 - (0.0130042 * century) + (0.00256 * Math.cos(rad(node)))
      declination = Math.asin(Math.sin(rad(tilt)) * Math.sin(rad(apparent)))
      y = Math.tan(rad(tilt) / 2)**2
      equation = 4 * 180 / Math::PI * ((y * Math.sin(2 * rad(mean))) - (2 * orbit * Math.sin(rad(anomaly))) +
        (4 * orbit * y * Math.sin(rad(anomaly)) * Math.cos(2 * rad(mean))) - (0.5 * y * y * Math.sin(4 * rad(mean))) - (1.25 * orbit * orbit * Math.sin(2 * rad(anomaly))))
      angle = Math.acos((Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(declination))) - (Math.tan(rad(lat)) * Math.tan(declination)))
      minutes = 720 + (4 * ((angle * 180 / Math::PI) - lon)) - equation
    end
    minutes
  end

  def clock(minutes)
    format("%<hour>02d:%<minute>02d", :hour => minutes.ceil / 60, :minute => minutes.ceil % 60)
  end

  def clock_en(time)
    hour, minute = time.split(":").map(&:to_i)
    format("%<hour>d:%<minute>02d pm", :hour => hour - 12, :minute => minute)
  end

  def json(days, cities, key)
    JSON.generate("days" => days.map(&:iso8601), "cities" => cities.to_h { |city| [city["id"], city[key]] })
  end

  def table(site, year)
    first = site.data["ramadan"][year]["first"]
    following = site.collections["feries"].docs.find { |doc| doc.data["ref"] == "eid-al-fitr" }.data["startDate"]
    days = (first..(following - 1)).to_a
    cities = site.data["cities"].map do |city|
      times = days.map { |day| clock(sunset(day, city["lat"], city["lon"])) }
      city.merge("times" => times, "times_en" => times.map { |time| clock_en(time) })
    end
    { "year" => year, "days" => days, "cities" => cities, "hijri_year" => Tools.hijri_year(first),
      "json" => json(days, cities, "times"), "json_en" => json(days, cities, "times_en"), }
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  year = site.data["ramadan"].keys.max
  site.data["ftour"] = Ramadan.table(site, year)
  site.data["ftour"]["labels"] = site.config["languages"].to_h do |lang|
    [lang, site.data["ftour"]["days"].map { |day| HolidayFacts.day_and_month(day, lang) }]
  end
end
