# frozen_string_literal: true

# Builds the printable sheets of the school activities (PDF, black and white) and their preview images:
#   bundle exec ruby scripts/activity_sheets.rb            all of them
#   bundle exec ruby scripts/activity_sheets.rb mawlid     only this holiday, or only this theme
# Page 1: drawing to colour. Page 2: exercises. Page 3 for the two Eids: greeting card to fold.
# Texts: _data/activities.yml (list: the holidays, themes: Morocco to colour).
# Drawings: scripts/activity_drawings.rb, activity_scenes.rb and activity_themes.rb. Mazes and other games: scripts/activity_games.rb.
# Needs Google Chrome, pdftoppm, magick and cwebp.

require "cgi"
require "fileutils"
require "tmpdir"
require "yaml"
require_relative "activity_drawings"
require_relative "activity_scenes"
require_relative "activity_themes"
require_relative "activity_games"

ROOT = File.expand_path("..", __dir__)
CHROME = ENV["CHROME"] || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
DATA = YAML.load_file(File.join(ROOT, "_data/activities.yml"))
HOLIDAYS = YAML.load_file(File.join(ROOT, "_data/holidays.yml"))
MONTHS = %w[fr en ar].to_h { |lang| [lang, YAML.load_file(File.join(ROOT, "_data/tools.yml"))[lang]["hijri_months"]] }
TIFINAGH = %w[ⴰ ⴱ ⴷ ⴼ ⵉ ⴽ ⵍ ⵎ ⵏ ⵔ ⵙ ⵜ ⵓ ⵣ].freeze
FONTS = File.join(ROOT, "css/fonts")
# Fixed name of each file: the page of the site makes the same one
FILE = ->(item, lang) { lang == "ar" ? "#{item["file"]["en"]}-ar" : item["file"][lang] }

# One kind of exercise, one method
module Exercise
  module_function

  # In French, a sign such as ? or : stays on the same line as the word before it
  def text(value)
    CGI.escapeHTML(value.to_s.gsub(/ ([?!:;»%])/, "\u00a0\\1").gsub("« ", "«\u00a0"))
  end

  def fill(block, ui, _lang)
    words = block["words"].map { |word| "<b>#{text(word)}</b>" }.join
    %(<p class="words"><span>#{text(ui["words"])}</span>#{words}</p><p class="gaps">#{text(block["text"]).gsub(/(\S*)___(\S*)/, '<span class="tied">\1<i class="gap"></i>\2</span>')}</p>)
  end

  def lines(block, _ui, _lang)
    Array.new(block["count"]) { |i| %(<p class="line">#{"#{i + 1}." if block["numbers"]}</p>) }.join
  end

  def signatures(block, _ui, _lang)
    %(<div class="boxes">#{"<i></i>" * block["count"]}</div>)
  end

  # Takes all the space left at the bottom of the page
  def draw(_block, _ui, _lang)
    %(<div class="frame"></div>)
  end

  def table(block, _ui, _lang)
    head, answers = block["rows"]
    # Two kinds of tables: with the names of the lines in the first column, or only questions
    named = !answers.first.empty?
    rows = [head, answers].map do |row|
      row.each_with_index.map { |cell, i| i.zero? && named ? "<th>#{text(cell)}</th>" : "<td>#{text(cell)}</td>" }.join
    end
    %(<table class="sums"><tr>#{rows[0]}</tr><tr class="answers">#{rows[1]}</tr></table>)
  end

  def tifinagh(block, _ui, _lang)
    key = TIFINAGH.zip(block["letters"]).map { |sign, letter| "<span><b>#{sign}</b>#{text(letter)}</span>" }.join
    words = block["words"].map { |word, meaning| %(<span><b>#{word}</b><i class="gap"></i><em>(#{text(meaning)})</em></span>) }.join
    %(<div class="alphabet" dir="ltr">#{key}</div><div class="decode">#{words}</div>)
  end

  def thirty(_block, _ui, _lang)
    star = %(<svg viewBox="-11 -11 22 22">#{ActivityDrawings.path(ActivityDrawings.spikes(5, 10, 4.6))}</svg>)
    %(<div class="thirty">#{Array.new(30) { |i| "<span>#{star}<b>#{i + 1}</b></span>" }.join}</div>)
  end

  def ideas(block, _ui, _lang)
    %(<ul class="ideas#{" boxes-list" if block["boxes"]}">#{block["items"].map { |item| "<li>#{text(item)}</li>" }.join}</ul>)
  end

  def match(block, _ui, _lang)
    rows = block["left"].zip(block["right"]).map { |left, right| "<div><span>#{text(left)}</span><i></i><i></i><span>#{text(right)}</span></div>" }
    %(<div class="match">#{rows.join}</div>)
  end

  def months(block, _ui, lang)
    items = MONTHS[lang].each_with_index.map { |name, i| "<li>#{block["hidden"].include?(i + 1) ? '<i class="gap"></i>' : text(name)}</li>" }
    %(<ol class="months">#{items.join}</ol>)
  end

  def moons(block, _ui, _lang)
    %(<div class="moons">#{block["labels"].map { |label| "<span><i></i>#{text(label)}</span>" }.join}</div>)
  end

  def order(block, _ui, _lang)
    %(<ul class="order">#{block["items"].map { |item| "<li><i></i>#{text(item)}</li>" }.join}</ul>)
  end

  def truefalse(block, ui, _lang)
    rows = block["items"].map { |item| "<tr><td>#{text(item)}</td><td><i></i>#{text(ui["right"])}</td><td><i></i>#{text(ui["wrong"])}</td></tr>" }
    %(<table class="quiz">#{rows.join}</table>)
  end

  # Every piece has the same shape, so they all fit together: bumps on the right and at the top, hollows on the left and at the bottom
  def puzzle(block, _ui, lang)
    side = lambda do |along_x, along_y, out_x, out_y|
      point = ->(along, out) { "#{(along * along_x + out * out_x).round(2)} #{(along * along_y + out * out_y).round(2)}" }
      "l#{point.call(52, 0)}c#{point.call(6, 0)} #{point.call(-7, 8)} #{point.call(-7, 14)}c#{point.call(0, 14)} #{point.call(30, 14)} #{point.call(30, 0)}" \
        "c#{point.call(0, -6)} #{point.call(-13, -14)} #{point.call(-7, -14)}l#{point.call(52, 0)}"
    end
    outline = "M8 26#{side.call(1, 0, 0, -1)}#{side.call(0, 1, 1, 0)}#{side.call(-1, 0, 0, -1)}#{side.call(0, -1, 1, 0)}Z"
    first, second, third, fourth = block["labels"].map { |label| text(label) }
    x = lang == "ar" ? 120 : 38
    rows = [[42, first], [60, second], [78, third]].map do |y, label|
      %(<text x="#{x}" y="#{y}">#{label}</text><path d="M38 #{y + 9}H120" stroke-dasharray="1 1.800" stroke-width=".4"/>)
    end
    %(<svg class="puzzle" viewBox="2 -2 156 150" direction="#{lang == "ar" ? "rtl" : "ltr"}"><path d="#{outline}" fill="#fff"/>#{rows.join}<text x="#{x}" y="98">#{fourth}</text></svg>)
  end
end

def css
  <<~CSS
    @font-face { font-family: Sheet; font-weight: 200 1000; src: url(file://#{FONTS}/cairo-latin.woff2); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F }
    @font-face { font-family: Sheet; font-weight: 200 1000; src: url(file://#{FONTS}/cairo-latin-ext.woff2); unicode-range: U+0100-02AF }
    @font-face { font-family: Sheet; font-weight: 200 1000; src: url(file://#{FONTS}/cairo-arabic.woff2); unicode-range: U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFC }
    @page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 }
    body { font: 500 4.4mm/1.45 Sheet, "Noto Sans Tifinagh", sans-serif; color: #111 }
    section { position: relative; width: 210mm; height: 297mm; padding: 11mm 15mm 14mm; overflow: hidden; break-after: page; display: flex; flex-direction: column } section:last-child { break-after: auto }
    .who { display: flex; gap: 8mm; font-size: 4.2mm } .who span { display: flex; flex: 2; gap: 2mm; white-space: nowrap } .who span + span { flex: 1 } .who span::after { content: ""; flex: 1; border-bottom: .35mm dotted #111; margin-bottom: 1.4mm }
    h1 { font-size: 9.5mm; line-height: 1.25; font-weight: 800; margin-top: 4mm; text-align: center } .say { text-align: center; font-size: 5mm; margin-bottom: 4mm }
    h2 { display: flex; align-items: baseline; gap: 2.5mm; font-size: 5mm; font-weight: 700; line-height: 1.4; margin: 6mm 0 2.5mm } h2 b { flex: none; width: 7.4mm; height: 7.4mm; border-radius: 50%; background: #111; color: #fff; text-align: center; font-size: 4.4mm; line-height: 7.4mm; print-color-adjust: exact }
    svg.drawing { display: block; width: 180mm; height: 190mm; margin: auto; stroke: #111; stroke-width: .8; fill: #fff; border: .8mm solid #111; border-radius: 4mm } svg * { stroke-linejoin: round; stroke-linecap: round }
    .outline { font: 900 21px Sheet; text-anchor: middle; letter-spacing: 1px } .tifinagh { font-family: "Noto Sans Tifinagh"; text-anchor: middle; stroke-width: .9 }
    svg.game { display: block; margin: 0 auto; max-width: 180mm; stroke: #111; stroke-width: .8; fill: #fff } .key { font-family: Sheet; font-weight: 700; text-anchor: middle }
    .colors { display: flex; justify-content: center; gap: 7mm; margin-top: 3mm; font-size: 4.8mm } .colors span { display: flex; align-items: center; gap: 2mm } .colors b { width: 9.5mm; height: 9.5mm; border: .5mm solid #111; border-radius: 50%; text-align: center; line-height: 8.6mm }
    .boxes-list { list-style: none } .boxes-list li::before { content: ""; display: inline-block; width: 4.6mm; height: 4.6mm; border: .4mm solid #111; margin-inline-end: 2.5mm; vertical-align: -.8mm }
    footer { position: absolute; inset: auto 15mm 6mm; text-align: center; font-size: 3.3mm; color: #444 } .solution { margin-top: auto; padding-bottom: 4mm; transform: rotate(180deg); font-size: 3.2mm; line-height: 1.4; color: #333; text-align: center }
    .gap { display: inline-block; min-width: 34mm; border-bottom: .35mm dotted #111; height: 1em } .words { display: flex; flex-wrap: wrap; gap: 2mm; align-items: center; margin-bottom: 2mm } .words b { border: .35mm solid #111; border-radius: 3mm; padding: 0 3mm; font-weight: 600 } .gaps { line-height: 2.1; font-size: 4.7mm }
    .line { height: 9.5mm; border-bottom: .3mm solid #777; display: flex; align-items: end; font-weight: 700 } .boxes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm } .boxes i { height: 17mm; border: .35mm solid #111; border-radius: 2mm }
    .grow { flex: 1; display: flex; flex-direction: column } .frame { flex: 1; min-height: 40mm; border: .5mm solid #111; border-radius: 4mm } .tied { white-space: nowrap } table { width: 100%; border-collapse: collapse } .sums td, .sums th { border: .4mm solid #111; text-align: center; padding: 1.2mm 2mm; font-weight: 600 } .sums th { width: 36mm; background: #eee; print-color-adjust: exact } .sums .answers td { height: 11mm }
    .alphabet { display: grid; grid-template-columns: repeat(7, 1fr); border: .4mm solid #111; border-width: .4mm 0 0 .4mm } .alphabet span { border: .4mm solid #111; border-width: 0 .4mm .4mm 0; text-align: center; padding: .6mm; font-size: 4.6mm } .alphabet b { display: inline-block; min-width: 9mm; font: 400 6.4mm/1.3 "Noto Sans Tifinagh" }
    .decode { display: grid; gap: 1.5mm; margin-top: 3mm } .decode span { display: flex; align-items: end; gap: 4mm } .decode b { font: 400 7mm/1.2 "Noto Sans Tifinagh"; width: 40mm } .decode .gap { width: 62mm } .decode em { font-style: normal }
    .thirty { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1.5mm } .thirty span { position: relative; text-align: center } .thirty svg { width: 27mm; height: 27mm; display: block; margin: auto; fill: #fff; stroke: #111; stroke-width: .45 } .thirty b { position: absolute; inset: 0; line-height: 28mm; font-size: 5mm }
    .ideas { columns: 2; list-style-position: inside; font-size: 4.7mm; line-height: 1.7 } .match div { display: flex; align-items: center; gap: 3mm; height: 11.5mm; font-size: 4.6mm } .match span { flex: 1 } .match span:first-child { text-align: end; font-weight: 600 } .match i { width: 3.4mm; height: 3.4mm; border-radius: 50%; background: #111; print-color-adjust: exact } .match i + i { margin-inline-start: 34mm } .match span:last-child { flex: 1.5 }
    .months { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm 5mm; list-style-position: inside; font-size: 4.6mm; font-weight: 600 } .months li { border: .35mm solid #111; border-radius: 2mm; padding: 1.6mm 3mm; white-space: nowrap } .months .gap { min-width: 38mm }
    .moons { display: grid; grid-template-columns: repeat(4, 1fr); text-align: center } .moons i { display: block; width: 37mm; height: 37mm; border-radius: 50%; border: .5mm solid #111; margin: 0 auto 2mm }
    .order { list-style: none } .order li { display: flex; align-items: center; gap: 4mm; height: 12mm; font-size: 4.7mm } .order i { width: 9mm; height: 9mm; border: .5mm solid #111; border-radius: 2mm } .quiz td { padding: 1.7mm 1mm; border-bottom: .3mm solid #bbb; white-space: nowrap } .quiz td:first-child { white-space: normal; width: 100% } .quiz i { display: inline-block; width: 4.6mm; height: 4.6mm; border: .4mm solid #111; margin: 0 5mm -.8mm 0; margin-inline: 5mm 1.6mm }
    .puzzle { width: 176mm; margin: 4mm auto 0; stroke: #111; stroke-width: .8; fill: none } .puzzle text { font: 600 4.600px Sheet; fill: #111; stroke: none }
    .card { padding: 0; display: block } .card .half { position: absolute; inset: auto 0 0; height: 148.5mm; text-align: center; padding: 9mm 12mm } .card .back { inset: 0 0 auto; transform: rotate(180deg); display: flex; flex-direction: column; align-items: center; justify-content: end; padding-bottom: 14mm; font-size: 3.6mm; color: #444 } .back svg { width: 26mm; height: 26mm; fill: #fff; stroke: #111; stroke-width: .8; margin-bottom: 4mm }
    .card svg.drawing { width: 101mm; height: 106.600mm; stroke-width: .95 } .card h1 { margin: 1mm 0 0; font-size: 11mm; color: #fff; -webkit-text-stroke: .5mm #111; paint-order: stroke } .foldline { position: absolute; top: 148.5mm; inset-inline: 0; border-top: .3mm dashed #777 } .foldline span { position: absolute; bottom: 1mm; inset-inline-start: 8mm; font-size: 3.2mm; color: #555 }
    :lang(ar) h1 { line-height: 1.5; margin-top: 2mm } :lang(ar) .say { font-size: 5.4mm } :lang(ar) body, body:lang(ar) { font-size: 4.8mm } :lang(ar) h2 { font-size: 5.4mm }
  CSS
end

def html(item, lang)
  ui = DATA["ui"][lang]
  texts = item[lang]
  name = texts["name"] || HOLIDAYS[item["ref"]][lang]["name"]
  title = CGI.escapeHTML([name, texts["day"]].compact.join(" · "))
  who = %(<div class="who"><span>#{ui["name"]}</span><span>#{ui["class"]}</span></div>)
  footer = "<footer>#{ui["footer"]}</footer>"
  exercises = texts["exercises"].each_with_index.map do |block, i|
    "<div#{' class="grow"' if block["type"] == "draw"}><h2><b>#{i + 1}</b><span>#{Exercise.text(block["title"])}</span></h2>#{Exercise.public_send(block["type"], block, ui, lang)}</div>"
  end
  solution = %(<p class="solution">#{ui["answers"]} #{Exercise.text(texts["answers"])}</p>) if texts["answers"]
  drawing = ActivityDrawings.svg(item["ref"])
  # To colour by number: the names of the colours under the drawing
  key = %(<div class="colors">#{texts["key"].each_with_index.map { |color, i| "<span><b>#{i + 1}</b>#{Exercise.text(color)}</span>" }.join}</div>) if texts["key"]
  if item["card"]
    star = %(<svg viewBox="-14 -14 28 28">#{ActivityDrawings.zellige(0, 0, 13)}</svg>)
    card = %(<section class="card"><div class="half back">#{star}www.feries.ma</div><div class="foldline"><span>✂ #{ui["fold"]}</span></div><div class="half">#{drawing}<h1>#{Exercise.text(texts["card"])}</h1></div></section>).sub("✂ ", "")
  end
  <<~HTML
    <!DOCTYPE html><html lang="#{lang}" dir="#{lang == "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>#{title}</title><style>#{css}</style></head><body>
    <section>#{who}<h1>#{title}</h1><p class="say">#{Exercise.text(texts["sheet"])}</p>#{drawing}#{key}#{footer}</section>
    <section>#{who}<h1>#{title}</h1>#{exercises.join}#{solution}#{footer}</section>#{card}
    </body></html>
  HTML
end

def run(*command)
  system(*command, :out => File::NULL, :err => File::NULL) || abort("Failed: #{command.join(" ")}")
end

def build(item, lang, tmp)
  file = FILE.call(item, lang)
  work = File.join(tmp, file)
  pdf = File.join(ROOT, "activites", "#{file}.pdf")
  File.write("#{work}.html", html(item, lang))
  run(CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--user-data-dir=#{work}-chrome", "--print-to-pdf=#{pdf}", "file://#{work}.html")
  run("pdftoppm", "-r", "62", "-l", "2", "-png", pdf, work)
  # The preview shows the first two pages side by side, from right to left in Arabic
  pages = ["#{work}-1.png", "#{work}-2.png"]
  pages.reverse! if lang == "ar"
  run("magick", *pages, "-bordercolor", "#adb5bd", "-border", "1", "+append", "#{work}.png")
  # The name ends in -pdf: the holiday pages show the image whose name ends like their own address
  run("cwebp", "-quiet", "-q", "70", "#{work}.png", "-o", File.join(ROOT, "assets/img/activites", "#{file}-pdf.webp"))
  puts "#{file}: #{`pdfinfo #{pdf}`.b[/Pages:\s+(\d+)/, 1]} pages, #{File.size(pdf) / 1024} KB"
end

FileUtils.mkdir_p([File.join(ROOT, "activites"), File.join(ROOT, "assets/img/activites")])
wanted = (DATA["list"] + DATA["themes"]).select { |item| ARGV.empty? || ARGV.include?(item["ref"]) }
Dir.mktmpdir do |tmp|
  jobs = Queue.new
  wanted.product(%w[fr en ar]).each { |job| jobs << job }
  Array.new(3) { Thread.new { build(*jobs.pop, tmp) until jobs.empty? } }.each(&:join)
end
