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
  "fr" => { :title => "Calendrier du Maroc", :subtitle => "avec les jours fériés", :week => %w[L M M J V S D],
            :national => "Fête nationale", :religious => "Fête religieuse", :public => "Public et certaines entreprises",
            :note => "* Date provisoire, à confirmer par le ministère des Habous après l'observation de la lune.",
            :source => "Sources : maroc.ma et décret n° 2-77-169 (mmsp.gov.ma). Secteur privé : usage courant des entreprises.", },
  "en" => { :title => "Morocco Calendar", :subtitle => "with public holidays", :week => %w[M T W T F S S],
            :national => "National holiday", :religious => "Religious holiday", :public => "Public sector and some companies",
            :note => "* Provisional date, to be confirmed by the Ministry of Habous after the moon sighting.",
            :source => "Sources: maroc.ma and decree no. 2-77-169 (mmsp.gov.ma). Private sector: common company practice.", },
  "ar" => { :title => "يومية المغرب", :subtitle => "مع العطل الرسمية", :week => %w[ن ث ر خ ج س ح],
            :national => "عيد وطني", :religious => "عيد ديني", :public => "القطاع العام وبعض المقاولات",
            :note => "* تاريخ مؤقت، تؤكده وزارة الأوقاف والشؤون الإسلامية بعد مراقبة الهلال.",
            :source => "المصادر: maroc.ma والمرسوم رقم 2.77.169 (mmsp.gov.ma). القطاع الخاص: حسب المعمول به في المقاولات.", },
}.freeze
RED = "#b8232a"
GREEN = "#0a6847"
BLUE = "#1c4b8f"
GOLD = "#c8932f"
CREAM = "#fffaf0"

# Zellige, in millimetres: eight-point stars (two crossed squares) that leave crosses between them
def star(radius, x = 0, y = 0)
  points = Array.new(16) do |i|
    r = i.even? ? radius : radius * 0.7654
    angle = i * Math::PI / 8
    format("%.2f,%.2f", x + r * Math.cos(angle), y + r * Math.sin(angle))
  end
  "M#{points.join("L")}Z"
end

def zellige(tile)
  half = tile / 2.0
  stars = { "a" => GREEN, "b" => BLUE }.map do |id, color|
    %(<g id="#{id}"><path d="#{star(half)}" fill="#{color}" stroke="#fff" stroke-width=".45"/>) +
      %(<path d="#{star(half * 0.66)}" fill="#fff"/><path d="#{star(half * 0.55)}" fill="#{id == "a" ? GOLD : RED}"/>) +
      %(<path d="#{star(half * 0.3)}" fill="#fff"/><path d="#{star(half * 0.2)}" fill="#{color}"/></g>)
  end
  cross = %(<g id="c"><path d="#{star(half * 0.36)}" fill="#{RED}"/><path d="#{star(half * 0.2)}" fill="#fff"/></g>)
  cells = (0..(297 / tile).ceil).flat_map do |row|
    (0..(210 / tile).ceil).map do |column|
      x = (column * tile).round(2)
      y = (row * tile).round(2)
      %(<use href="##{(row + column).even? ? "a" : "b"}" x="#{x}" y="#{y}"/><use href="#c" x="#{(x + half).round(2)}" y="#{(y + half).round(2)}"/>)
    end
  end
  ["<defs>#{stars.join}#{cross}</defs>", %(<rect width="210" height="297" fill="#f3e3bd"/>) + cells.join]
end

# The doorway: straight sides and a scalloped arch that ends in a point
def doorway(left, top, shoulder, bottom, lobes)
  middle = 105.0
  side = (0..lobes).map do |i|
    angle = Math::PI * (1 - i / (2.0 * lobes))
    [middle + (middle - left) * Math.cos(angle), shoulder - (shoulder - top) * Math.sin(angle)]
  end
  side[-1][1] -= 3.5
  points = side + side[0..-2].reverse.map { |x, y| [2 * middle - x, y] }
  path = format("M%.2f,%.2fL%.2f,%.2f", left, bottom, *points.first)
  points.each_cons(2) do |(x1, y1), (x2, y2)|
    path += format("A%.2f,%.2f 0 0 1 %.2f,%.2f", *([Math.hypot(x2 - x1, y2 - y1) * 0.56] * 2), x2, y2)
  end
  path + format("L%.2f,%.2fZ", 2 * middle - left, bottom)
end

# A brass lantern with coloured glass, hanging from (x, y)
def lantern(x, y)
  glass = [[-3.6, RED], [-1.2, GOLD], [1.2, GREEN]].map do |left, color|
    %(<path d="M#{left},9.6v5.2l1.2,1.6l1.2,-1.6v-5.2l-1.2,-1.6z" fill="#{color}" stroke="#{CREAM}" stroke-width=".25"/>)
  end
  <<~SVG
    <g transform="translate(#{x} #{y})">
      <path d="M0,-6V1" stroke="#{GOLD}" stroke-width=".35" stroke-dasharray=".9 .5"/><circle cy="1.7" r=".8" fill="none" stroke="#{GOLD}" stroke-width=".4"/>
      <path d="M-4.2,7.2C-4,4.6 -1,4.6 0,2.4C1,4.6 4,4.6 4.2,7.2Z" fill="#{GOLD}"/><path d="M-4.6,7h9.2v1h-9.2z" fill="#8a6217"/>
      <path d="M-4,8h8v8.4h-8z" fill="#{GOLD}"/>#{glass.join}
      <path d="M-4.6,16.4h9.2v1h-9.2z" fill="#8a6217"/><path d="M-3.8,17.4h7.6L1,20H-1Z" fill="#{GOLD}"/>
      <path d="M0,20v1.6" stroke="#{GOLD}" stroke-width=".35"/><path d="#{star(1.1, 0, 22.6)}" fill="#{RED}"/>
    </g>
  SVG
end

def background
  defs, wall = zellige(15)
  door = doorway(10, 13, 57, 286, 8)
  tracery = (0..19).flat_map { |row| (0..14).map { |column| star(7.5, column * 15, row * 15) } }.join
  <<~SVG
    <svg class="wall" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
      #{defs}<clipPath id="door"><path d="#{door}"/></clipPath>
      #{wall}
      <path d="#{door}" fill="none" stroke="#{GREEN}" stroke-width="4.6"/><path d="#{door}" fill="none" stroke="#fff" stroke-width="3.6"/>
      <path d="#{door}" fill="#{CREAM}" stroke="#{GOLD}" stroke-width="1.6"/>
      <path clip-path="url(#door)" d="#{tracery}" fill="none" stroke="#{GOLD}" stroke-width=".25" opacity=".3"/>
      <g clip-path="url(#door)">#{lantern(52, 28.5)}#{lantern(158, 28.5)}</g>
    </svg>
  SVG
end

def badge(color, outline: false)
  paint = outline ? %(fill="#{CREAM}" stroke="#{color}" stroke-width=".9") : %(fill="#{color}")
  %(<svg class="star" viewBox="-10 -10 20 20"><path d="#{star(outline ? 9.4 : 10)}" #{paint}/></svg>)
end

def month_grid(year, month, lang, days)
  first = Date.new(year, month, 1)
  cells = Array.new((first.wday - 1) % 7) { "<td></td>" }
  (first..Date.new(year, month, -1)).each do |date|
    day = days[date]
    css = day ? "off#{" part" if day[:part]}#{" green" if day[:religious]}" : (date.saturday? || date.sunday? ? "weekend" : nil)
    cells << "<td#{%( class="#{css}") if css}>#{badge(day[:religious] ? GREEN : RED, :outline => day[:part]) if day}<b>#{date.day}</b></td>"
  end
  cells << "<td></td>" until (cells.size % 7).zero?
  rows = cells.each_slice(7).map { |week| "<tr>#{week.join}</tr>" }.join
  head = TEXT[lang][:week].map { |name| "<th>#{name}</th>" }.join
  name = HolidayFacts::MONTHS[lang][month - 1]
  "<section><h2><span>#{name[0].upcase}#{name[1..]}</span></h2><table><tr>#{head}</tr>#{rows}</table></section>"
end

def html(rows, lang)
  text = TEXT[lang]
  days = {}
  rows.each do |row|
    (row["first"]..row["last"]).each do |date|
      days[date] = { :religious => row["facts"]["religious"], :part => date >= row["first"] + row["facts"]["private_days"] }
    end
  end
  months = (1..12).map { |month| month_grid(YEAR, month, lang, days) }.join
  list = rows.map do |row|
    star = "*" if row["facts"]["provisional"]
    "<li>#{badge(row["facts"]["religious"] ? GREEN : RED)}<b>#{row["name"]}#{star}</b><span>#{row["date"]}</span></li>"
  end.join
  <<~HTML
    <!DOCTYPE html>
    <html lang="#{lang}" dir="#{lang == "ar" ? "rtl" : "ltr"}">
    <head><meta charset="utf-8"><title>#{text[:title]} #{YEAR} #{text[:subtitle]} - Feries.ma</title>
    <style>
      @page { size: A4 portrait; margin: 0 }
      * { box-sizing: border-box; margin: 0; padding: 0 }
      body { position: relative; width: 210mm; height: 297mm; overflow: hidden; font: 10.5px/1.3 "Helvetica Neue", Arial, "Geeza Pro", sans-serif; color: #2a2118; -webkit-print-color-adjust: exact }
      .wall { position: absolute; inset: 0; width: 210mm; height: 297mm }
      .page { position: absolute; inset: 0; padding: 19mm 16mm 0; display: flex; flex-direction: column }
      h1, h2 { font-family: Baskerville, "Hoefler Text", Georgia, serif; font-weight: 600 }
      :lang(ar) h1, :lang(ar) h2 { font-family: "KufiStandardGK", "Diwan Kufi", "Geeza Pro", sans-serif }
      header { height: 37mm; text-align: center; color: #{GREEN} }
      h1 { font-size: 22px; line-height: 1.15 } h1 strong { display: block; font: 600 66px/.98 Baskerville, "Hoefler Text", Georgia, serif; color: #{RED}; letter-spacing: 3px }
      header p { font-size: 12.5px; color: #7a5a1c; margin-top: .6mm }
      main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.7mm 4mm }
      section { background: rgba(255, 255, 255, .86); border: .25mm solid #e2c88f; border-radius: 2.2mm; padding: 1.2mm 2mm .8mm; height: 40.6mm }
      h2 { display: flex; align-items: center; gap: 2mm; font-size: 14px; line-height: 1.2; color: #{GREEN} } h2::before, h2::after { content: ""; flex: 1; height: .25mm; background: #{GOLD} }
      table { width: 100%; border-collapse: collapse; table-layout: fixed }
      th { font-size: 8.5px; color: #96732b; font-weight: 600; height: 4mm } td { position: relative; text-align: center; height: 4.95mm }
      td b { position: relative; font-weight: 400 } .weekend { color: #a3937a }
      .off { color: #fff } .off b { font-weight: 700; font-size: 9.6px } .off.part { color: #{RED} } .off.part.green { color: #{GREEN} }
      td .star { position: absolute; width: 5.9mm; height: 5.9mm; left: 50%; top: 50%; transform: translate(-50%, -50%) }
      ul { list-style: none; columns: 2; column-gap: 8mm; margin-top: 3mm; padding: 1.6mm 3mm; background: rgba(255, 255, 255, .86); border: .25mm solid #e2c88f; border-radius: 2.2mm }
      li { display: flex; align-items: center; gap: 1.6mm; break-inside: avoid; height: 4.5mm } li span { margin-inline-start: auto; text-align: end; color: #5b4c37 }
      li .star, .legend .star { flex: none; width: 3.3mm; height: 3.3mm }
      footer { margin-top: 2mm; text-align: center; font-size: 8.6px; color: #5b4c37 } .legend { display: flex; justify-content: center; gap: 6mm; font-size: 9.6px; margin-bottom: .8mm } .legend span { display: flex; gap: 1.3mm; align-items: center }
      :lang(ar) h1 { font-size: 27px } :lang(ar) h2 { font-size: 17px; line-height: 1 } :lang(ar) header p { font-size: 14px } :lang(ar) li, :lang(ar) .legend { font-size: 11.5px } :lang(ar) footer { font-size: 10px }
      .site { position: absolute; bottom: 3.2mm; left: 50%; transform: translateX(-50%); padding: 1.1mm 6mm; background: #{CREAM}; border: .5mm solid #{GOLD}; border-radius: 5mm; font-size: 12px; font-weight: 700; color: #{GREEN} }
    </style></head>
    <body>
      #{background}
      <div class="page">
        <header><h1>#{text[:title]} <strong>#{YEAR}</strong></h1><p>#{text[:subtitle]}</p></header>
        <main>#{months}</main>
        <ul>#{list}</ul>
        <footer>
          <p class="legend"><span>#{badge(RED)}#{text[:national]}</span><span>#{badge(GREEN)}#{text[:religious]}</span><span>#{badge(GREEN, :outline => true)}#{text[:public]}</span></p>
          <p>#{text[:note]}</p><p>#{text[:source]}</p>
        </footer>
      </div>
      <p class="site" dir="ltr">www.feries.ma</p>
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
