# frozen_string_literal: true

# Builds the printable calendars (PDF) and their preview images, one per language:
#   bundle exec ruby scripts/calendar_pdf.rb 2027
# Run it again when a religious date is confirmed. Needs Google Chrome, pdftoppm and cwebp.

require "jekyll"
require "tmpdir"
require_relative "../_plugins/holiday_facts"

ROOT = File.expand_path("..", __dir__)
YEAR = Integer(ARGV.fetch(0))
CHROME = ENV["CHROME"] || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUTPUT = {
  "fr" => "calendrier-#{YEAR}-maroc-jours-feries.pdf",
  "en" => "morocco-calendar-#{YEAR}-public-holidays.pdf",
  "ar" => "calendrier-#{YEAR}-maroc-ar.pdf",
}.freeze
TEXT = {
  "fr" => { :title => "Calendrier #{YEAR} Maroc", :subtitle => "avec les jours fériés", :all => "Public et privé", :public => "Secteur public et certaines entreprises",
            :note => "* Date provisoire, à confirmer par le ministère des Habous après l'observation de la lune.", :week => %w[L M M J V S D],
            :source => "Sources : maroc.ma et décret n° 2-77-169 (mmsp.gov.ma). Secteur privé : usage courant des entreprises.", },
  "en" => { :title => "Morocco Calendar #{YEAR}", :subtitle => "with public holidays", :all => "Public and private sectors", :public => "Public sector and some companies",
            :note => "* Provisional date, to be confirmed by the Ministry of Habous after the moon sighting.", :week => %w[M T W T F S S],
            :source => "Sources: maroc.ma and decree no. 2-77-169 (mmsp.gov.ma). Private sector: common company practice.", },
  "ar" => { :title => "يومية المغرب #{YEAR}", :subtitle => "مع العطل الرسمية", :all => "القطاعان العام والخاص", :public => "القطاع العام وبعض المقاولات",
            :note => "* تاريخ مؤقت، تؤكده وزارة الأوقاف والشؤون الإسلامية بعد مراقبة الهلال.", :week => %w[ن ث ر خ ج س ح],
            :source => "المصادر: maroc.ma والمرسوم رقم 2.77.169 (mmsp.gov.ma). القطاع الخاص: حسب المعمول به في المقاولات.", },
}.freeze

def month_grid(year, month, lang, days)
  first = Date.new(year, month, 1)
  cells = Array.new((first.wday - 1) % 7) { "<td></td>" }
  (first..Date.new(year, month, -1)).each do |date|
    css = days[date] || (date.saturday? || date.sunday? ? "weekend" : nil)
    cells << "<td#{%( class="#{css}") if css}>#{date.day}</td>"
  end
  cells << "<td></td>" until cells.size == 42
  rows = cells.each_slice(7).map { |week| "<tr>#{week.join}</tr>" }.join
  head = TEXT[lang][:week].map { |name| "<th>#{name}</th>" }.join
  name = HolidayFacts::MONTHS[lang][month - 1]
  "<section><h2>#{name[0].upcase}#{name[1..]}</h2><table><tr>#{head}</tr>#{rows}</table></section>"
end

def html(rows, lang)
  text = TEXT[lang]
  days = {}
  rows.each do |row|
    (row["first"]..row["last"]).each do |date|
      days[date] = date < row["first"] + row["facts"]["private_days"] ? "all" : "public"
    end
  end
  months = (1..12).map { |month| month_grid(YEAR, month, lang, days) }.join
  list = rows.map do |row|
    star = "*" if row["facts"]["provisional"]
    "<li><i class=\"all\"></i><b>#{row["name"]}#{star}</b><span>#{row["date"]}</span></li>"
  end.join
  <<~HTML
    <!DOCTYPE html>
    <html lang="#{lang}" dir="#{lang == "ar" ? "rtl" : "ltr"}">
    <head><meta charset="utf-8"><title>#{text[:title]} #{text[:subtitle]} - Feries.ma</title>
    <style>
      @page { size: A4 portrait; margin: 0 }
      * { box-sizing: border-box; margin: 0; padding: 0 }
      body { width: 210mm; height: 297mm; padding: 11mm 12mm 9mm; font: 10.5px/1.35 "Helvetica Neue", Arial, "Geeza Pro", sans-serif; color: #1d1d1d; -webkit-print-color-adjust: exact; display: flex; flex-direction: column }
      header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #c1272d; padding-bottom: 3mm }
      h1 { font-size: 27px; line-height: 1.1 } h1 small { font-size: 15px; font-weight: 400; color: #555 }
      header p { font-size: 13px; font-weight: 700; color: #006233 }
      main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm 7mm; margin: 5mm 0 4mm }
      h2 { font-size: 13px; color: #006233; margin-bottom: 1mm }
      table { width: 100%; border-collapse: collapse; table-layout: fixed }
      th { font-size: 9px; color: #888; font-weight: 400; height: 4.6mm } td { text-align: center; height: 5.5mm }
      .weekend { color: #999 }
      td.all { background: #c1272d; color: #fff; font-weight: 700; border-radius: 3px }
      td.public { box-shadow: inset 0 0 0 1.5px #c1272d; color: #c1272d; font-weight: 700; border-radius: 3px }
      ul { list-style: none; columns: 2; column-gap: 8mm; border-top: 1px solid #ddd; padding-top: 3mm }
      li { display: flex; align-items: baseline; gap: 2mm; break-inside: avoid; padding: .7mm 0 } li span { margin-inline-start: auto; text-align: end; color: #444 }
      i { flex: none; width: 2.6mm; height: 2.6mm; border-radius: 2px } i.all { background: #c1272d } i.public { box-shadow: inset 0 0 0 1.5px #c1272d }
      footer { margin-top: auto; font-size: 9px; color: #555 } footer p { margin-top: 1mm } .legend { display: flex; gap: 6mm; align-items: center } .legend span { display: flex; gap: 1.5mm; align-items: center }
    </style></head>
    <body>
      <header><h1>#{text[:title]} <small>#{text[:subtitle]}</small></h1><p>www.feries.ma</p></header>
      <main>#{months}</main>
      <ul>#{list}</ul>
      <footer>
        <p class="legend"><span><i class="all"></i>#{text[:all]}</span><span><i class="public"></i>#{text[:public]}</span></p>
        <p>#{text[:note]}</p><p>#{text[:source]}</p>
      </footer>
    </body></html>
  HTML
end

def run(*command)
  system(*command, :out => File::NULL, :err => File::NULL) || abort("Failed: #{command.join(" ")}")
end

Jekyll.logger.log_level = :error
site = Jekyll::Site.new(Jekyll.configuration("source" => ROOT, "quiet" => true))
site.reset
site.read
rows = site.data["holiday_years"].fetch(YEAR)

Dir.mktmpdir do |tmp|
  OUTPUT.each do |lang, file|
    page = File.join(tmp, "#{lang}.html")
    pdf = File.join(ROOT, "calendrier", file)
    FileUtils.mkdir_p(File.dirname(pdf))
    File.write(page, html(rows.fetch(lang), lang))
    run(CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--user-data-dir=#{tmp}/chrome-#{lang}", "--print-to-pdf=#{pdf}", "file://#{page}")
    run("pdftoppm", "-r", "130", "-singlefile", "-png", pdf, File.join(tmp, lang))
    run("cwebp", "-quiet", "-q", "82", File.join(tmp, "#{lang}.png"), "-o", File.join(ROOT, "assets/img/calendrier-#{YEAR}-maroc-#{lang}.webp"))
    puts "calendrier/#{file}"
  end
end
