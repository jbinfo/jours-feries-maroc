# frozen_string_literal: true

# Colouring pages of the family "Morocco to colour": zellige and rug to colour by number, animals, olives, tea, clothes, medina and sea.
# Same frame and same pens as scripts/activity_drawings.rb and scripts/activity_scenes.rb.
require "json"

module ActivityDrawings
  ZELLIGE_PIECES = JSON.parse(File.read(File.join(__dir__, "zellige_sheet.json"))).freeze

  module_function

  # Number of a colour, in the middle of a piece
  def number(x, y, value, size = 4.6)
    %(<text class="key" x="#{n(x)}" y="#{n(y + size * 0.36)}" style="font-size:#{size}px" fill="#111" stroke="none">#{value}</text>)
  end

  def diamond(x, y, w, h = w)
    path("M#{n(x)} #{n(y - h)}L#{n(x + w)} #{n(y)}L#{n(x)} #{n(y + h)}L#{n(x - w)} #{n(y)}Z")
  end

  # --- To colour by number ---

  def zellige_pattern
    ZELLIGE_PIECES.map do |piece|
      points = piece["p"]
      x, y = [0, 1].map { |i| points.sum { |p| p[i] } / points.size }
      wide = points.map(&:first).minmax.reduce(:-).abs
      inside = x.between?(4, WIDTH - 4) && y.between?(4, HEIGHT - 4)
      path(polygon(points), 'stroke-width=".7"') + (piece["n"].zero? || !inside ? "" : number(x, y, piece["n"], wide < 12 ? 3.8 : 4.8))
    end.join
  end

  def amazigh_rug
    left, right, top, bottom = 14, 166, 17, 173
    edge = 13
    x0, x1, y0, y1 = left + edge, right - edge, top + edge, bottom - edge
    fringe = (0..38).map { |i| x = left + i * 4; line("M#{x} #{top}v-9M#{x} #{bottom}v9", 'stroke-width=".7"') }.join
    border = box(left, top, right - left, bottom - top)
    [[top, y0], [bottom, y1]].each do |outer, inner|
      8.times do |i|
        a = x0 + i * 15.75
        border += path("M#{n(a)} #{outer}h15.750L#{n(a + 7.875)} #{inner}Z") + number(a + 7.875, outer + (inner - outer) * 0.34, 1)
        border += number(a + 15.75, inner - (inner - outer) * 0.3, 2) if i < 7
      end
    end
    [[left, x0], [right, x1]].each do |outer, inner|
      8.times do |i|
        a = y0 + i * 16.25
        border += path("M#{outer} #{n(a)}v16.250L#{inner} #{n(a + 8.125)}Z") + number(outer + (inner - outer) * 0.34, a + 8.125, 1)
        border += number(inner - (inner - outer) * 0.3, a + 16.25, 2) if i < 7
      end
    end
    border += [[left, top], [x1, top], [left, y1], [x1, y1]].map { |x, y| box(x, y, edge, edge) + number(x + edge / 2.0, y + edge / 2.0, 3) }.join
    # Steps around the great diamond, as when the weaver counts her knots
    steps = lambda do |count, size|
      quarter = (0...count).flat_map { |i| [[i * size, (count - i) * size], [(i + 1) * size, (count - i) * size]] }
      corners = quarter.map { |a, b| [a, -b] } + quarter.reverse.map { |a, b| [a, b] } + quarter.map { |a, b| [-a, b] } + quarter.reverse.map { |a, b| [-a, -b] }
      path(polygon(corners.uniq))
    end
    middle = at(90, 95) do
      steps.call(8, 7) + number(0, -49, 4) + number(0, 49, 4) + number(-49, 0, 4) + number(49, 0, 4) + number(-24.5, -24.5, 4) + number(24.5, -24.5, 4) + number(-24.5, 24.5, 4) + number(24.5, 24.5, 4) +
        steps.call(6, 6.3) + number(0, -31.5, 5) + number(0, 31.5, 5) + number(-31.5, 0, 5) + number(31.5, 0, 5) + number(-15.6, -15.6, 5) + number(15.6, 15.6, 5) + number(15.6, -15.6, 5) + number(-15.6, 15.6, 5) +
        steps.call(4, 5.6) + diamond(0, 0, 13) + number(0, 0, 2, 6) + number(0, -17.5, 1) + number(0, 17.5, 1) + number(-17.5, 0, 1) + number(17.5, 0, 1)
    end
    corners = [[42, 46], [138, 46], [42, 144], [138, 144]].map { |x, y| diamond(x, y, 12.5) + diamond(x, y, 6.5) + number(x, y, 3) + [[-8.4, 0], [8.4, 0], [0, -9], [0, 9]].map { |a, b| number(x + a * 1.08, y + b, 5, 3.4) }.join }.join
    combs = [[90, 33.4, 1], [90, 156.6, -1]].map { |x, y, way| line("M#{x - 9} #{y}h18#{(0..4).map { |i| "M#{x - 9 + i * 4.5} #{y}v#{way * -2.6}" }.join}", 'stroke-width=".7"') }.join
    fringe + border + box(x0, y0, x1 - x0, y1 - y0) + middle + corners + combs
  end

  # --- Animals ---

  def macaque(x, y, scale = 1)
    at(x, y, scale) do
      path("M-15 0C-20 -14 -13 -29 0 -29S20 -14 15 0Z") + oval(0, -11, 8, 10) + path("M-15 1C-18 -4 -10 -7 -5 -3L-4 1.500ZM15 1C18 -4 10 -7 5 -3L4 1.500Z") +
        path("M-13 -24C-20 -16 -16 -7 -6 -12L-4 -15L-9 -17ZM13 -24C20 -16 16 -7 6 -12L4 -15L9 -17Z") + circle(0, -14.5, 4.6) + path("M0 -19q2 -4 5 -3q-1 4 -5 3Z") +
        circle(-11.5, -38, 3.6) + circle(11.5, -38, 3.6) + path("M-12 -36L-14.500 -33L-11.500 -31L-13 -27.500L-8.500 -27L-7 -24.500Q0 -22.500 7 -24.500L8.500 -27L13 -27.500L11.500 -31L14.500 -33L12 -36C13 -52 -13 -52 -12 -36Z") +
        path("M0 -41C-3 -45 -9 -43 -8.500 -37.500C-8.500 -34 -8 -32 -6 -30C-5 -26 5 -26 6 -30C8 -32 8.500 -34 8.500 -37.500C9 -43 3 -45 0 -41Z") + dot(-3.6, -37.5, 1.35) + dot(3.6, -37.5, 1.35) + line("M-1 -33.500l.4 .8M1 -33.500l-.4 .8M-3.500 -30Q0 -27.800 3.500 -30") + line("M-6 -40.500Q-4 -42 -2 -40.500M6 -40.500Q4 -42 2 -40.500", 'stroke-width=".6"')
    end
  end

  def fennec(x, y, scale = 1)
    at(x, y, scale) do
      path("M9 -3C22 4 30 -8 24 -18C20 -14 15 -14 11 -10Z") + path("M24 -18C20 -14.500 18.500 -14 16.500 -13.200C18 -9 23 -8.500 26 -11.500C26 -14 25.500 -16 24 -18Z") + path("M-10 0C-12 -10 -7 -19 0 -19S12 -10 10 0Z") + path("M-6 0v-7a2.500 2.500 0 0 1 5 0v7ZM1 0v-7a2.500 2.500 0 0 1 5 0v7Z") +
        path("M-9.500 -27C-19 -35 -19 -46 -16 -50C-9 -47 -4 -40 -3 -33ZM9.500 -27C19 -35 19 -46 16 -50C9 -47 4 -40 3 -33Z") + path("M-10 -31C-15 -36 -16 -42 -14.500 -45C-10 -42 -7 -38 -6 -34ZM10 -31C15 -36 16 -42 14.500 -45C10 -42 7 -38 6 -34Z", 'stroke-width=".6"') +
        path("M-10.500 -26C-10 -35 10 -35 10.500 -26C9 -21 4 -16 0 -15.500C-4 -16 -9 -21 -10.500 -26Z") + dot(-4.4, -25.5, 1.3) + dot(4.4, -25.5, 1.3) + path("M-1.500 -18.500h3l-1.500 2Z", 'fill="#111"') + line("M-7 -20.500l-6 -.5M-6.500 -19l-5.500 1.500M7 -20.500l6 -.5M6.500 -19l5.500 1.500", 'stroke-width=".5"')
    end
  end

  def tortoise(x, y, scale = 1)
    at(x, y, scale) do
      path("M-12 -4l-2 5h5l1 -4ZM7 -4l1 5h5l-2 -5Z") + path("M14 -7C16 -14 24 -15 25 -10C25.500 -7 21 -5 15 -4Z") + dot(21.5, -11, 0.9) + line("M23 -8.600q1.200 0 2 -.8", 'stroke-width=".6"') + path("M-17 -3C-16 -20 15 -20 17 -3Z") + line("M-7 -3l3 -6h8l3 6M-4 -9l-3 -6M4 -9l3 -6M-7 -3M-4 -9l-9 -1.500M4 -9l9 -1.500", 'stroke-width=".7"') + line("M-17 -3H17")
    end
  end

  def argan(x, y, scale = 1)
    at(x, y, scale) do
      bark = path("M-7 0C-4 -12 -9 -20 -22 -30L-18 -33C-10 -28 -5 -25 -2 -21C-1 -28 -4 -34 -6 -42H-1C1 -36 3 -30 3 -23C7 -29 13 -32 20 -34L23 -30C12 -25 6 -16 8 0Z") + line("M-1 -4C1 -10 0 -14 -2 -18M4 -3C4 -8 3 -12 4 -16", 'stroke-width=".6"')
      crown = path("M-40 -34C-50 -36 -50 -48 -40 -50C-40 -60 -26 -64 -20 -58C-16 -68 2 -70 7 -61C14 -68 30 -64 31 -55C42 -56 48 -42 38 -36C32 -28 20 -30 14 -34C8 -28 -4 -28 -8 -34C-16 -28 -34 -26 -40 -34Z")
      leaves = [[-36, -42], [-28, -52], [-24, -38], [-14, -48], [-6, -58], [-2, -40], [8, -50], [14, -40], [22, -54], [28, -42], [36, -47]].map { |a, b| line("M#{a} #{b}q2 -3 5 -2q-1 3 -5 2q-3 -2 -2 -5", 'stroke-width=".6"') }.join
      nuts = [[-32, -47], [-18, -42], [-8, -46], [2, -54], [18, -48], [32, -52], [24, -36]].map { |a, b| oval(a, b, 1.7, 2.2) }.join
      bark + crown + leaves + nuts
    end
  end

  def moroccan_animals
    hills = path("M0 96C24 78 50 80 74 92C104 72 146 74 180 90V190H0Z") + path("M0 150C50 136 120 140 180 148V190H0Z")
    cedar = at(58, 152, 0.86) { path("M-2.500 0h5v-12h-5Z") + [[17, -8, -28], [14, -24, -42], [10.5, -38, -54], [7, -50, -66]].map { |w, a, b| path("M#{-w} #{a}Q0 #{a - 5} #{w} #{a}L#{w * 0.3} #{b}H#{-w * 0.3}Z") }.join }
    tower = box(8, 58, 34, 60) + path("M4 58h42v-6H4Z") + (0..4).map { |i| path("M#{5.5 + i * 8.4} 52v-3.500l2.700 -3l2.700 3v3.500Z") }.join + path(arch(25, 92, 11, 22)) + zellige(25, 104, 6)
    nest = path("M9 47C12 40 38 40 41 47C36 51 14 51 9 47Z") + line("M10 46l-5 -3M13 44l-5 -5M40 46l5 -3M37 44l5 -5M14 47l8 -4M22 48l8 -5M30 48l7 -4M18 44l9 4", 'stroke-width=".7"')
    sun(158, 24, 11) + cloud(96, 22, 1) + gull(126, 40, 0.6) + hills + tower + nest + stork(24, 43, 0.72) + cedar + argan(122, 142, 1.12) + goat(94, 90, 0.78) + goat(124, 77, 0.8, -1) + goat(150, 94, 0.74, -1) + goat(96, 152, 0.72) +
      macaque(38, 184, 0.94) + tortoise(88, 182, 1) + fennec(142, 184, 0.92) + [[66, 178], [118, 170], [172, 160]].map { |x, y| line("M#{x} #{y}l-2 -5M#{x} #{y}v-7M#{x} #{y}l2.500 -5") }.join
  end

  # --- Olives, tea, clothes, medina and sea ---

  def olive_harvest
    hills = path("M0 84C30 64 60 68 88 80C116 62 150 64 180 78V190H0Z")
    trunk = path("M66 150C76 134 74 116 62 98L70 92C78 98 84 102 88 108C90 98 90 90 86 80H95C99 90 99 98 98 106C102 98 110 92 120 90L125 97C110 106 108 122 118 150Z") + line("M78 146C82 138 82 130 80 124M108 146C104 138 103 132 104 126", 'stroke-width=".6"')
    face = dot(86, 122, 1.7) + dot(99, 122, 1.7) + line("M82.500 117Q86 114.500 89 117M96 117Q99 114.500 102.500 117") + oval(92.5, 128, 3, 3.6) + path("M84 134Q92.500 137 101 134Q99 143 92.500 143T84 134Z")
    crown = path("M34 92C18 90 16 70 30 66C24 50 42 38 54 44C58 28 82 22 92 34C104 22 128 28 131 44C146 38 160 52 154 66C166 72 162 92 146 92C138 102 122 100 116 92C106 102 90 100 86 92C76 102 62 100 58 92C50 100 40 100 34 92Z")
    sprig = ->(x, y, turn) { at(x, y, 1, turn) { line("M-8 0H8", 'stroke-width=".7"') + [-5, 0, 5].map { |i| path("M#{i} 0q-1 -5 2.500 -7q2 4 -2.500 7ZM#{i} 0q-1 5 2.500 7q2 -4 -2.500 -7Z", 'stroke-width=".6"') }.join } }
    sprigs = [[40, 76, 20], [58, 60, -30], [78, 48, 15], [102, 50, -20], [122, 62, 25], [142, 76, -15], [70, 80, -10], [94, 70, 0], [116, 82, 12]].map { |a| sprig.call(*a) }.join
    olives = [[34, 84], [48, 68], [50, 88], [66, 70], [68, 52], [88, 60], [90, 84], [112, 44], [110, 70], [130, 52], [132, 86], [150, 84], [104, 86], [82, 90]].map { |x, y| oval(x, y, 2.3, 3) + line("M#{x} #{y - 3}v-2", 'stroke-width=".5"') }.join
    net = path("M8 160C40 148 130 148 160 158C168 170 150 182 96 184C40 184 6 176 8 160Z") + (0..6).map { |i| line("M#{18 + i * 20} #{[157, 153, 151.5, 151, 151.5, 153, 156][i]}L#{34 + i * 18} #{[179, 182, 183.6, 184, 183, 180.5, 175.5][i]}", 'stroke-width=".4"') }.join + line("M10 166Q84 154 163 166M18 174Q84 164 157 174", 'stroke-width=".4"')
    fallen = [[44, 168], [70, 174], [84, 160], [98, 172], [112, 164], [126, 174]].map { |x, y| oval(x, y, 2.6, 2) }.join
    basket = at(58, 183) { path("M-10 -11H10L7 0H-7Z") + line("M-9.300 -7H9.300M-8.200 -3.500H8.200", 'stroke-width=".6"') + [-6, -2, 2, 6].map { |i| oval(i, -12, 2.3, 1.9) }.join + line("M-9 -11C-8 -22 8 -22 9 -11") }
    sun(24, 24, 9) + cloud(152, 20, 0.8) + hills + trunk + crown + sprigs + olives + face + net + fallen + donkey(148, 184, 0.74) + line("M46 153L74 54", 'stroke-width="2.200"') + line("M46 153L74 54", 'stroke="#fff" stroke-width=".9"') + kid(28, 184, 0.82, "jellaba", "scarf", :left => 14, :right => 92) + basket + kid(118, 187, 0.66, "shirt", "curly", :left => 30, :right => 150)
  end

  def mint_tea
    wall = frieze(14, 9, 7) + [36, 144].map { |x| lantern(x, 40, 0.95, 16) }.join
    window = path(arch(90, 96, 52, 66)) + path(arch(90, 96, 43, 58)) + palm(97, 96, 26, 0.8) + sun(76, 60, 4.4) + box(60, 96, 60, 5, 1)
    tray = oval(90, 148, 78, 14) + oval(90, 145.5, 78, 14) + oval(90, 145, 70, 11)
    mint = at(30, 140) { path("M-6 0h12l2 -13h-16Z") + [[-6, -18, -24], [0, -22, 0], [6, -18, 24], [-10, -13, -50], [10, -13, 50]].map { |x, y, turn| at(x, y, 1, turn) { path("M0 5C-6 1 -5 -6 0 -9C5 -6 6 1 0 5Z") + line("M0 5V-6M0 1l-2.500 -2M0 1l2.500 -2", 'stroke-width=".5"') } }.join }
    sugar = [[131, 145], [138, 145], [134.5, 139], [145, 145]].map { |x, y| box(x - 3, y - 3, 6, 6, 0.6) }.join + at(154, 142, 0.5) { path("M-12 0C-10 -24 -4 -40 0 -44C4 -40 10 -24 12 0Z") + path("M-12 0C-11 -10 -10 -16 -9 -20L-4 -16L0 -21L4 -16L9 -20C10 -16 11 -10 12 0Z") }
    cakes = at(136, 178) { path("M-34 0C-28 9 28 9 34 0Z") + oval(0, 0, 34, 4.5) + [[-20, -4, -10], [0, -6, 0], [20, -4, 10], [-10, -11, -5], [10, -11, 5]].map { |x, y, turn| at(x, y, 1, turn) { path("M-10 3C-7 -7 7 -7 10 3C5 -1 -5 -1 -10 3Z") + line("M-5 -2l1 -1.600M0 -3v-1.800M5 -2l-1 -1.600", 'stroke-width=".5"') } }.join }
    bread = at(40, 180) { path("M-26 0C-26 -13 26 -13 26 0C26 7 -26 7 -26 0Z") + line("M-14 -5l7 4M-3 -7l7 4M9 -6l7 4", 'stroke-width=".7"') }
    wall + window + tray + mint + sugar + teapot(80, 145, 1.35) + glass(52, 150, 0.95) + glass(117, 152, 0.95) + cakes + bread
  end

  def moroccan_clothes
    cell = ->(x, name) { box(x - 20, 144, 40, 40, 5) + at(x, 164) { name } }
    slippers = [-8.5, 8.5].map { |dx| at(dx, 0) { path("M-6 13C-8 4 -7 -4 -4.500 -8C-3 -13 -1 -16 0 -17C1 -16 3 -13 4.500 -8C7 -4 8 4 6 13C3 15.500 -3 15.500 -6 13Z") + path("M-6 1C-7 -3 -5.500 -6 -4.500 -8C-3 -13 -1 -16 0 -17C1 -16 3 -13 4.500 -8C5.500 -6 7 -3 6 1Q0 4 -6 1Z") + diamond(0, -4, 2.4, 3) } }.join
    straw = path("M-18 6C-10 1 10 1 18 6C10 12 -10 12 -18 6Z") + path("M-9 5C-9 -8 -5 -13 0 -13S9 -8 9 5Q0 8 -9 5Z") + line("M-9 2Q0 5 9 2M-8.600 -2Q0 1 8.600 -2") + [[-15, 9], [-5, 12.5], [5, 12.5], [15, 9]].map { |a, b| circle(a, b, 2.2) }.join + circle(0, -14.6, 2.2)
    jewel = circle(0, -11, 4) + path("M0 -7L14 11H-14Z") + path("M0 -1L8.500 8H-8.500Z") + circle(0, 4.6, 1.8) + [-9, 0, 9].map { |a| line("M#{a} 11v2") + path("M#{a - 2} 13h4l-2 4Z") }.join + line("M0 -15v-3")
    bag = path("M-11 -4H11V13C8 16 -8 16 -11 13Z") + path("M-11 -4H11C11 4 6 6 0 6S-11 4 -11 -4Z") + line("M-11 -4C-10 -20 10 -20 11 -4") + zellige(0, 0.6, 3.4) + [-8, -4, 0, 4, 8].map { |a| line("M#{a} 15v3", 'stroke-width=".6"') }.join
    kid(48, 134, 1.86, "caftan", "long", :left => 20, :right => 48) + kid(132, 134, 1.86, "jellaba", "fez", :left => 48, :right => 20) + star(90, 24, 6) + star(80, 42, 3) + star(100, 42, 3) + [cell.call(24, slippers), cell.call(68, jewel), cell.call(112, straw), cell.call(156, bag)].join
  end

  def medina
    big = path(arch(90, 100, 34, 62)) + path(arch(90, 100, 28, 56))
    side = [54, 126].map { |x| path(arch(x, 100, 18, 36)) + path(arch(x, 100, 13, 31)) }.join
    merlons = Array.new(11) { |i| path("M#{38 + i * 9.6} 22v-5l3.200 -4l3.200 4v5Z") }.join
    street = path("M62 100H118L150 190H30Z") + (0..4).map { |i| y = 112 + i * 16; line("M#{n(62 - (y - 100) * 0.355)} #{y}H#{n(118 + (y - 100) * 0.355)}", 'stroke-width=".5"') }.join
    gate = box(36, 22, 108, 78) + merlons + line("M36 27H144") + Array.new(9) { |i| zellige(42 + i * 12, 34, 4.8) }.join + line("M36 41H144") + zellige(62, 53, 6) + zellige(118, 53, 6) + big + side + minaret(91, 88, 8, 22) + line("M76 88h28", 'stroke-width=".6"')
    walls = box(0, 44, 36, 60) + box(144, 44, 36, 60) + [[18, 72], [162, 72]].map { |x, y| path(arch(x, y, 9, 16)) }.join
    awning = ->(x, y, w) { count = 6; step = w / count.to_f; Array.new(count) { |i| path("M#{n(x + i * step)} #{y}h#{n(step)}v10q#{n(-step / 2)} 6 #{n(-step)} 0Z") }.join }
    left = box(-2, 100, 50, 92) + awning.call(-2, 100, 52) + line("M0 140H48M0 164H48") + pot(12, 139, 0.72) + pot(33, 139, 0.72) + tajine(23, 161, 0.42) + pot(14, 188, 0.86) + pot(36, 188, 0.72)
    right = box(132, 100, 50, 92) + awning.call(130, 100, 52) + lantern(145, 122, 0.62, 8) + lantern(158, 122, 0.8, 8) + lantern(172, 122, 0.62, 8) + box(138, 162, 40, 24, 2) + diamond(148, 174, 6, 8) + diamond(158, 174, 6, 8) + diamond(168, 174, 6, 8) + (0..13).map { |i| line("M#{139.500 + i * 2.85} 186v3", 'stroke-width=".6"') }.join
    gull(20, 24, 0.7) + gull(160, 18, 0.7) + street + gate + walls + left + right + kid(76, 180, 0.72, "jellaba", "short", :left => 14, :right => 60) + kid(108, 176, 0.66, "dress", "braids", :left => 58, :right => 14) + cat(112, 187, 0.5) + donkey(88, 126, 0.36)
  end

  def essaouira
    tower = lambda do |x, w, h|
      box(x - w / 2.0, 70 - h, w, h) + Array.new(4) { |i| path("M#{n(x - w / 2.0 + i * w / 4.0)} #{70 - h}v-4h#{n(w / 8.0)}v4Z") }.join + path(arch(x, 70 - h * 0.42, 5, 9))
    end
    ramparts = box(0, 46, 180, 24) + Array.new(18) { |i| box(1 + i * 10.1, 41, 5.4, 5) }.join + [20, 72, 108].map { |x| box(x - 4, 53, 8, 6) + line("M#{x} 56l9 -2", 'stroke-width="2.600"') + line("M#{x} 56l8.600 -1.900", 'stroke="#fff" stroke-width="1.100"') }.join + tower.call(46, 20, 40) + tower.call(140, 24, 48)
    sea = path("M0 70H180V190H0Z") + waves(82, 18, 3)
    under = waves(134, 12, 4)
    octopus = at(92, 168) { [-1, 1].map { |s| [[4, 22, 6], [7, 30, -4], [9, 32, -16]].map { |a, b, c| path("M#{s * a} -4C#{s * (a + 6)} 8 #{s * (b - 6)} #{c + 12} #{s * b} #{c}C#{s * (b - 3)} #{c + 5} #{s * (a + 7)} 2 #{s * (a + 3)} -9Z") }.join }.join + path("M-13 -4C-17 -30 17 -30 13 -4C9 3 -9 3 -13 -4Z") + dot(-4.5, -12, 1.7) + dot(4.5, -12, 1.7) + line("M-4 -6Q0 -3 4 -6") + circle(-8, -8, 1.4, 'stroke-width=".5"') + circle(8, -8, 1.4, 'stroke-width=".5"') }
    crab = at(154, 182) { line("M-10 0l-7 4M-9 3l-5 5M10 0l7 4M9 3l5 5") + path("M-12 -2C-10 -11 10 -11 12 -2C9 5 -9 5 -12 -2Z") + line("M-4 -9v-4M4 -9v-4M-11 -5l-6 -5M11 -5l6 -5") + circle(-4, -14, 1.6) + circle(4, -14, 1.6) + path("M-17 -10c-5 -1 -6 -7 -2 -9l1 4l4 -2c1 4 0 7 -3 7ZM17 -10c5 -1 6 -7 2 -9l-1 4l-4 -2c-1 4 0 7 3 7Z") + line("M-3 -1Q0 1 3 -1") }
    weeds = [[14, 0], [22, 3], [120, 2], [172, 0]].map { |x, y| line("M#{x} 190C#{x - 5} #{178 + y} #{x + 5} #{170 + y} #{x} #{158 + y}", 'stroke-width="2.600"') + line("M#{x} 190C#{x - 5} #{178 + y} #{x + 5} #{170 + y} #{x} #{159 + y}", 'stroke="#fff" stroke-width="1.100"') }.join
    school = [[38, 148, 0.8, 1], [40, 165, 0.6, 1], [128, 146, 0.75, -1], [154, 154, 0.62, -1], [54, 182, 0.7, 1]].map { |x, y, s, f| fish(x, y, s, f) }.join
    sun(92, 20, 8) + cloud(18, 18, 0.7) + gull(66, 30, 0.6) + gull(112, 34, 0.5) + gull(168, 12, 0.6) + ramparts + sea + boat(132, 100, 0.62) + boat(52, 122, 1) + kid(34, 112, 0.5, "shirt", "cap", :left => 20, :right => 100) + path("M18 110H40V118H20Z", 'stroke="none"') + line("M18 110H40") + line("M53 92L70 78Q78 104 78 146", 'stroke-width=".7"') + under + school + octopus + crab + weeds
  end
end
