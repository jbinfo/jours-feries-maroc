# frozen_string_literal: true

# Games of the printable sheets, one method for each kind of exercise, like the others in scripts/activity_sheets.rb:
# maze, dots to join, picture to finish on the other half, things to count, lines to follow and lines of shapes to continue.
# The same sheet always gets the same maze: chance starts from the number "seed" of the exercise.
module Exercise
  # Small pictures of the games, in a square of about 24, standing on 0
  PICTURES = {
    "goat" => -> { ActivityDrawings.goat(-2, 11, 0.72) }, "argan" => -> { ActivityDrawings.argan(0, 13, 0.4) }, "camel" => -> { ActivityDrawings.camel(-4, 11, 0.44) },
    "sea" => -> { [-5, 1, 7].map { |y| ActivityDrawings.line("M-12 #{y}q3 -4 6 0t6 0t6 0t6 0") }.join }, "olive" => -> { ActivityDrawings.oval(0, 1, 7, 9) + ActivityDrawings.line("M0 -8C0 -12 4 -13 7 -12") + ActivityDrawings.line("M-3 -3Q-4.500 1 -3 4", 'stroke-width=".6"') },
    "jar" => -> { ActivityDrawings.pot(0, 11, 0.86) }, "fish" => -> { ActivityDrawings.fish(2, 1, 0.72) }, "gull" => -> { ActivityDrawings.gull(0, 1, 0.72) }, "boat" => -> { ActivityDrawings.boat(0, 9, 0.34) },
    "crab" => -> { ActivityDrawings.at(0, 2, 0.8) { ActivityDrawings.line("M-10 0l-6 4M-9 3l-4 5M10 0l6 4M9 3l4 5M-4 -7v-3M4 -7v-3") + ActivityDrawings.path("M-12 -2C-10 -11 10 -11 12 -2C9 5 -9 5 -12 -2Z") + ActivityDrawings.circle(-4, -11.4, 1.6) + ActivityDrawings.circle(4, -11.4, 1.6) + ActivityDrawings.line("M-3 -1Q0 1 3 -1") } },
    "star" => -> { ActivityDrawings.star(0, 1, 11) }, "zellige" => -> { ActivityDrawings.zellige(0, 0, 11) }, "moon" => -> { ActivityDrawings.crescent(0, 0, 10, -28) }, "balloon" => -> { ActivityDrawings.at(0, 5, 0.78) { ActivityDrawings.path("M0 0C-12 -3 -12 -24 0 -24S12 -3 0 0Z") + ActivityDrawings.path("M0 0l-2 3h4Z") + ActivityDrawings.line("M0 3q-3 4 1 9M-6 -16q1 -4 4 -4.500", 'stroke-width=".7"') } },
    "ball" => -> { ActivityDrawings.circle(0, 1, 9.5) + ActivityDrawings.at(0, 1) { ActivityDrawings.path(ActivityDrawings.polygon(Array.new(5) { |i| a = (-90 + i * 72) * Math::PI / 180; [4 * Math.cos(a), 4 * Math.sin(a)] })) + Array.new(5) { |i| a = (-90 + i * 72) * Math::PI / 180; ActivityDrawings.line("M#{(4 * Math.cos(a)).round(2)} #{(4 * Math.sin(a)).round(2)}L#{(9 * Math.cos(a)).round(2)} #{(9 * Math.sin(a)).round(2)}") }.join } },
    "kite" => -> { ActivityDrawings.path("M0 -12L8 -1L0 12L-8 -1Z") + ActivityDrawings.line("M0 -12V12M-8 -1H8") }, "book" => -> { ActivityDrawings.path("M0 -6C-4 -9 -9 -9 -12 -8V7C-9 6 -4 6 0 9C4 6 9 6 12 7V-8C9 -9 4 -9 0 -6Z") + ActivityDrawings.line("M0 -6V9") },
    "child" => -> { ActivityDrawings.kid(0, 13, 0.4, "jellaba", "short") }, "gate" => -> { ActivityDrawings.box(-11, -9, 22, 21) + ActivityDrawings.path(ActivityDrawings.arch(0, 12, 9, 15)) + Array.new(4) { |i| ActivityDrawings.path("M#{-11 + i * 5.5} -9v-2.500h2.750v2.500Z") }.join },
    "glass" => -> { ActivityDrawings.glass(0, 12, 0.72) }, "slipper" => -> { ActivityDrawings.path("M-12 4C-12 -3 -6 -5 -1 -3C5 -1 10 1 14 -2C14 5 9 7 3 7H-9C-11 7 -12 6 -12 4Z") + ActivityDrawings.path("M-1 -3C5 -1 10 1 14 -2C14 5 9 7 3 7C1 4 -1 1 -1 -3Z") }
  }.freeze
  # Shapes of the lines to continue
  SHAPES = {
    "star" => -> { ActivityDrawings.path(ActivityDrawings.spikes(8, 7.4, 5.66, 0)) }, "diamond" => -> { ActivityDrawings.path("M0 -7.500L6 0L0 7.500L-6 0Z") }, "triangle" => -> { ActivityDrawings.path("M0 -6.500L7 5.500H-7Z") }, "down" => -> { ActivityDrawings.path("M0 6.500L7 -5.500H-7Z") },
    "square" => -> { ActivityDrawings.path("M-5.600 -5.600H5.600V5.600H-5.600Z") }, "circle" => -> { ActivityDrawings.circle(0, 0, 6.2) }, "moon" => -> { ActivityDrawings.crescent(0, 0, 6.8, -28) }
  }.freeze
  # Dots to join: the points in order, then the lines already drawn
  DOTS = {
    "star" => [Array.new(16) { |i| a = (-90 + i * 22.5) * Math::PI / 180; r = i.even? ? 34 : 26; [r * Math.cos(a), r * Math.sin(a)] }, -> { ActivityDrawings.zellige(0, 0, 13) }],
    "teapot" => [[[-12, 26], [-22, 17], [-25, 4], [-35, -4], [-44, -13], [-39, -18], [-28, -10], [-20, -13], [-13, -17], [-10, -27], [-3, -31], [0, -37], [3, -31], [10, -27], [13, -17], [20, -12], [25, 2], [22, 17], [12, 26]], -> { ActivityDrawings.line("M23 -8C42 -14 44 14 24 12", 'stroke-width="1.200"') + ActivityDrawings.line("M-13 -17Q0 -13 13 -17M-24 6Q0 13 25 4") + ActivityDrawings.zellige(0, 1, 6) + ActivityDrawings.line("M-10 30H10") }],
    "boat" => [[[-40, 8], [-12, 8], [-12, -34], [18, -4], [-8, -4], [-8, 8], [24, 8], [33, 5], [42, -3], [38, 12], [30, 22], [20, 26], [-26, 26], [-35, 19]], -> { ActivityDrawings.line("M-37 14H36M-31 20H30") + ActivityDrawings.line("M-46 35q4 -4 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0") }]
  }.freeze

  module_function

  def picture(name, x, y, scale = 1)
    ActivityDrawings.at(x, y, scale) { PICTURES.fetch(name).call }
  end

  def figure(width, height, content)
    %(<svg class="game" viewBox="0 0 #{width} #{height}" style="width:#{width}mm;height:#{height}mm">#{content}</svg>)
  end

  # One way only from the first picture to the second: every place of the maze can be reached
  def maze(block, _ui, _lang)
    columns, rows = block["size"] || [15, 9]
    cell = 140.0 / columns
    chance = Random.new(block["seed"])
    open = Hash.new { |hash, key| hash[key] = [] }
    seen = { [0, 0] => true }
    way = [[0, 0]]
    until way.empty?
      x, y = way.last
      nexts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map { |a, b| [x + a, y + b] }.select { |a, b| a.between?(0, columns - 1) && b.between?(0, rows - 1) && !seen[[a, b]] }
      next way.pop if nexts.empty?

      spot = nexts[chance.rand(nexts.size)]
      open[[x, y]] << spot
      open[spot] << [x, y]
      seen[spot] = true
      way << spot
    end
    walls = +"M0 #{n(cell)}V#{n(cell * rows)}H140M140 #{n(cell * (rows - 1))}V0H0"
    rows.times do |y|
      columns.times do |x|
        walls << "M#{n((x + 1) * cell)} #{n(y * cell)}v#{n(cell)}" if x < columns - 1 && !open[[x, y]].include?([x + 1, y])
        walls << "M#{n(x * cell)} #{n((y + 1) * cell)}h#{n(cell)}" if y < rows - 1 && !open[[x, y]].include?([x, y + 1])
      end
    end
    height = cell * rows
    figure(180, (height + 4).ceil, ActivityDrawings.at(20, 2) { ActivityDrawings.line(walls, 'stroke-width="1"') } + picture(block["from"], 9, 14, 0.66) + picture(block["to"], 171, height - 7, 0.66))
  end

  def dots(block, _ui, _lang)
    points, done = DOTS.fetch(block["shape"])
    scale = 1.12
    marks = points.each_with_index.map do |(x, y), i|
      far = Math.hypot(x, y)
      away = 4.8 / [far, 1].max
      dx, dy = x * away, y * away
      # A hollow point: the number goes in the hollow
      ActivityDrawings.dot(x * scale, y * scale, 0.9) + %(<text class="key" x="#{n(x * scale + dx)}" y="#{n(y * scale + dy + 1.4)}" style="font-size:3.900px" fill="#111" stroke="none">#{i + 1}</text>)
    end.join
    figure(180, 95, ActivityDrawings.at(90, 51) { ActivityDrawings.at(0, 0, scale) { done.call } + marks })
  end

  # rows: X is a coloured square. Only the first half is given, up to the line of the mirror
  def mirror(block, _ui, _lang)
    rows = block["rows"]
    half = rows.first.size
    cell = [92.0 / rows.size, 8.2].min
    width = cell * half * 2
    left = (180 - width) / 2
    full = rows.each_with_index.flat_map { |row, y| row.chars.each_with_index.map { |sign, x| sign == "." ? "" : %(<rect x="#{n(left + x * cell)}" y="#{n(1 + y * cell)}" width="#{n(cell)}" height="#{n(cell)}" fill="#{sign == "X" ? "#8a8a8a" : "#d2d2d2"}" stroke="none"/>) } }.join
    grid = (0..half * 2).map { |i| "M#{n(left + i * cell)} 1v#{n(cell * rows.size)}" }.join + (0..rows.size).map { |i| "M#{n(left)} #{n(1 + i * cell)}h#{n(width)}" }.join
    figure(180, (cell * rows.size + 3).ceil, full + ActivityDrawings.line(grid, 'stroke-width=".35"') + ActivityDrawings.line("M90 0V#{n(cell * rows.size + 2)}", 'stroke-width="1.300"'))
  end

  def count(block, _ui, _lang)
    chance = Random.new(block["seed"])
    list = block["things"].flat_map { |name, number| [name] * number }.shuffle(:random => chance)
    columns = 7
    lines = (list.size / columns.to_f).ceil
    field = list.each_with_index.map do |name, i|
      row = i / columns
      # The last line stays in the middle
      inline = row == lines - 1 ? list.size - row * columns : columns
      x = 90 + (i % columns - (inline - 1) / 2.0) * 25 + chance.rand(-2.0..2.0)
      ActivityDrawings.at(x, 14 + row * 25 + chance.rand(-1.5..1.5), 0.82, chance.rand(-9..9)) { PICTURES.fetch(name).call }
    end.join
    step = 180.0 / block["things"].size
    boxes = block["things"].each_with_index.map { |(name, _), i| x = step * (i + 0.5); picture(name, x - 9, 14 + lines * 25, 0.62) + ActivityDrawings.box(x + 2, 6 + lines * 25, 16, 16, 2) }.join
    figure(180, 26 + lines * 25, ActivityDrawings.box(0.5, 0.5, 179, lines * 25 + 1, 4) + field + boxes)
  end

  # Lines to follow with a pencil, from one picture to another
  def trace(block, _ui, _lang)
    ways = { "wave" => "q9 -13 18 0t18 0t18 0t18 0t18 0t18 0t18 0", "zigzag" => "l9 -8" + "l9 16l9 -16" * 6 + "l9 8", "steps" => "v-7" + "h10.500v14h10.500v-14" * 5 + "h10.500v14h10.500v-7", "loops" => "c10 0 16 -14 9 -14s-1 14 9 14" * 7 }
    rows = block["ways"].each_with_index.map do |(kind, from, to), i|
      y = 13 + i * 27
      picture(from, 11, y, 0.72) + picture(to, 169, y, 0.72) + ActivityDrawings.line("M27 #{y}#{ways.fetch(kind)}", 'stroke-width="1.100" stroke-dasharray=".1 3"') + ActivityDrawings.dot(27, y, 1.3)
    end.join
    figure(180, block["ways"].size * 27, rows)
  end

  # The child finds what comes next: the last boxes are empty
  def series(block, _ui, lang)
    rows = block["rows"].each_with_index.map do |shapes, i|
      line = Array.new(8) do |k|
        x = lang == "ar" ? 169 - k * 22.6 : 11 + k * 22.6
        ActivityDrawings.box(x - 10, i * 24 + 1, 20, 20, 2, k < 5 ? 'stroke-width=".5"' : 'stroke-width=".7" stroke-dasharray="1.500 1.500"') + (k < 5 ? ActivityDrawings.at(x, i * 24 + 11, 0.95) { SHAPES.fetch(shapes[k % shapes.size]).call } : "")
      end
      line.join
    end.join
    figure(180, block["rows"].size * 24, rows)
  end

  def n(number)
    number.round(2)
  end
end
