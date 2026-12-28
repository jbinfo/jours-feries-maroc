# frozen_string_literal: true

# Long weekends of each year, for a Monday to Friday week, from the dates of the holiday pages:
#   site.data["long_weekends"][year][lang]   rows of the table shown on the homepages
#   page.facts["weekend"]                    the answer shown on each holiday page
# Runs after holiday_facts.rb. Nothing to update by hand for a new year.
module LongWeekends
  module_function

  # { date => row of the holiday }
  def days(rows, key)
    rows.flat_map { |row| (0...row["facts"][key]).map { |shift| [row["first"] + shift, row] } }.to_h
  end

  def weekend?(day)
    day.saturday? || day.sunday?
  end

  # Days off in a row around a weekday holiday, with one day of leave when it links it to a weekend
  def find(rows)
    holidays = days(rows, "public_days")
    company = days(rows, "private_days")
    off = ->(day) { weekend?(day) || holidays.key?(day) }
    from = ->(day) { day -= 1 while off.call(day - 1); day }
    to = ->(day) { day += 1 while off.call(day + 1); day }

    runs = holidays.keys.reject { |day| weekend?(day) }.sort.map { |day| [from.call(day), to.call(day)] }.uniq
    runs.filter_map do |first, last|
      leave = nil
      if (last - first).to_i < 2
        if off.call(last + 2)
          leave = last + 1
          last = to.call(leave)
        elsif off.call(first - 2)
          leave = first - 1
          first = from.call(leave)
        else
          next
        end
      end
      range = (first..last)
      { "first" => first, "last" => last, "days" => range.count, "leave" => leave,
        "refs" => range.filter_map { |day| holidays[day] && holidays[day]["ref"] }.uniq,
        "provisional" => range.any? { |day| holidays[day] && holidays[day]["facts"]["provisional"] },
        "public_only" => range.any? { |day| holidays.key?(day) && !weekend?(day) && !company.key?(day) }, }
    end
  end

  # Nine days off with three days of leave: weeks with two holidays between Monday and Friday
  def weeks(rows)
    holidays = days(rows, "public_days")
    company = days(rows, "private_days")
    mondays = holidays.keys.map { |day| day - ((day.wday - 1) % 7) }.uniq.sort
    mondays.filter_map do |monday|
      found = (monday..monday + 4).select { |day| holidays.key?(day) }
      next if found.size != 2

      { "first" => monday - 2, "last" => monday + 6,
        "provisional" => found.any? { |day| holidays[day]["facts"]["provisional"] },
        "public_only" => !found.all? { |day| company.key?(day) }, }
    end
  end

  def print_row(item, rows, lang)
    names = item["refs"].to_a.map { |ref| rows.find { |row| row["ref"] == ref } }
    item.merge("date" => HolidayFacts.period(item["first"], item["last"], lang, :year => false),
               "leave_date" => (HolidayFacts.day_and_month(item["leave"], lang) if item["leave"]),
               "holidays" => names.map { |row| { "name" => row["name"], "url" => row["url"] } })
  end

  def answer(row, weekends, lang)
    found = weekends.find { |item| (item["first"]..item["last"]).cover?(row["first"]) }
    unless found
      day = HolidayFacts::DAYS[lang][row["first"].wday]
      return { "fr" => "Non, la fête tombe un #{day}", "en" => "No, it falls on a #{day}", "ar" => "لا، يصادف يوم #{day}" }[lang]
    end

    # The free day can come from another holiday: Youth Day on a Saturday, after August 20 on a Friday
    own = (row["first"]..row["last"]).any? { |day| !weekend?(day) }
    others = found["holidays"].map { |item| item["name"] }.reject { |name| name == row["name"] }.join(lang == "ar" ? "، " : ", ")
    text = sentence(found, own ? nil : others, lang)
    text += "*" if found["provisional"]
    return text unless found["public_only"]

    text + { "fr" => " (public et certaines entreprises)", "en" => " (public sector and some companies)",
             "ar" => " (القطاع العام وبعض المقاولات)", }[lang]
  end

  def sentence(item, others, lang)
    count = item["days"]
    leave = item["leave_date"]
    case lang
    when "fr" then "#{count} jours#{" avec #{others}" if others}#{" en posant le #{leave}" if leave} : #{item["date"]}"
    when "en" then "#{count} days#{" with #{others}" if others}#{" if you take #{leave} off" if leave}: #{item["date"]}"
    else "#{count} أيام#{" مع #{others}" if others}#{" إذا أخذت إجازة يوم #{leave}" if leave}: #{item["date"]}"
    end
  end

  # In Arabic the word changes with the number
  def arabic_weekends(count)
    case count
    when 1 then "نهاية أسبوع طويلة واحدة"
    when 2 then "نهايتي أسبوع طويلتين"
    when 3..10 then "#{count} نهايات أسبوع طويلة"
    else "#{count} نهاية أسبوع طويلة"
    end
  end

  def apply(site)
    site.data["long_weekends"] = {}
    site.data["holiday_years"].each do |year, langs|
      langs.each do |lang, all|
        rows = all.select { |row| row["facts"] }
        next if rows.empty?

        weekends = find(rows).map { |item| print_row(item, rows, lang) }
        (site.data["long_weekends"][year] ||= {})[lang] = {
          "rows" => weekends,
          "free" => weekends.count { |item| !item["leave"] },
          "private_free" => weekends.count { |item| !item["leave"] && !item["public_only"] },
          "free_text" => arabic_weekends(weekends.count { |item| !item["leave"] }),
          "bridges" => weekends.count { |item| item["leave"] },
          "weeks" => weeks(rows).map { |item| print_row(item, rows, lang) },
        }
        rows.each { |row| row["facts"]["weekend"] = answer(row, weekends, lang) }
      end
    end
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  LongWeekends.apply(site)

  # Ramadan: "lundi 8 ou mardi 9 février" until the date is confirmed
  site.data["ramadan"].to_h.each_value do |item|
    item["date"] = site.config["languages"].to_h do |lang|
      text = HolidayFacts.period(item["first"], item["first"] + (item["confirmed"] ? 0 : 1), lang, :year => false)
      [lang, { "fr" => text.sub(" et ", " ou le "), "en" => text.sub(" and ", " or "), "ar" => text.sub(" و", " أو ") }[lang]]
    end
  end
end
