# frozen_string_literal: true

# Colouring pages of the school activities, one drawing per holiday, as black outlines on white.
# Everything is drawn here in a 180 x 190 frame (millimetres on the sheet). Used by scripts/activity_sheets.rb.
# Religious drawings show objects, places and food only: no prophet, no verse. The flags are plain.
module ActivityDrawings
  WIDTH = 180
  HEIGHT = 190

  module_function

  def svg(ref)
    drawing = ref.tr("-", "_")
    %(<svg class="drawing" viewBox="0 0 #{WIDTH} #{HEIGHT}" xmlns="http://www.w3.org/2000/svg">#{public_send(drawing)}</svg>)
  end

  # --- Pens ---

  def n(number)
    number.round(2)
  end

  def path(d, extra = "")
    %(<path d="#{d}" #{extra}/>)
  end

  def line(d, extra = "")
    path(d, %(fill="none" #{extra}))
  end

  def circle(x, y, r, extra = "")
    %(<circle cx="#{n(x)}" cy="#{n(y)}" r="#{n(r)}" #{extra}/>)
  end

  def dot(x, y, r = 0.9)
    circle(x, y, r, 'fill="#111" stroke="none"')
  end

  def oval(x, y, rx, ry, extra = "")
    %(<ellipse cx="#{n(x)}" cy="#{n(y)}" rx="#{n(rx)}" ry="#{n(ry)}" #{extra}/>)
  end

  def box(x, y, w, h, r = 0, extra = "")
    %(<rect x="#{n(x)}" y="#{n(y)}" width="#{n(w)}" height="#{n(h)}" rx="#{r}" #{extra}/>)
  end

  def at(x, y, scale = 1, turn = 0)
    %(<g transform="translate(#{n(x)} #{n(y)}) rotate(#{turn}) scale(#{scale})">#{yield}</g>)
  end

  def polygon(points)
    "M#{points.map { |x, y| "#{n(x)} #{n(y)}" }.join("L")}Z"
  end

  def spikes(count, outer, inner, turn = -90)
    polygon(Array.new(count * 2) do |i|
      r = i.even? ? outer : inner
      angle = (turn + i * 180.0 / count) * Math::PI / 180
      [r * Math.cos(angle), r * Math.sin(angle)]
    end)
  end

  # --- Parts used in several drawings ---

  def star(x, y, r, turn = -90)
    at(x, y) { path(spikes(5, r, r * 0.45, turn)) }
  end

  # Eight-point star of the zellige
  def zellige(x, y, r)
    at(x, y) { path(spikes(8, r, r * 0.765, 0)) + path(spikes(8, r * 0.55, r * 0.42, 0)) + circle(0, 0, r * 0.18) }
  end

  def crescent(x, y, r, turn = 0)
    at(x, y, 1, turn) { path("M#{n(r * 0.5)} #{n(-r * 0.866)}A#{r} #{r} 0 1 0 #{n(r * 0.5)} #{n(r * 0.866)}A#{n(r * 0.9)} #{n(r * 0.9)} 0 1 1 #{n(r * 0.5)} #{n(-r * 0.866)}Z") }
  end

  def sun(x, y, r)
    rays = Array.new(12) { |i| at(x, y, 1, i * 30) { path("M#{n(-r * 0.16)} #{n(-r * 1.2)}L0 #{n(-r * 1.65)}L#{n(r * 0.16)} #{n(-r * 1.2)}Z") } }
    rays.join + circle(x, y, r)
  end

  def cloud(x, y, scale = 1)
    at(x, y, scale) { path("M-14 6a6 6 0 0 1 0-12a8 8 0 0 1 14-4a7 7 0 0 1 12 4a6 6 0 0 1 2 12Z") }
  end

  def palm(x, y, height, scale = 1)
    trunk = path("M-3 0C-2 #{-height * 0.4} -1.5 #{-height * 0.7} 1 #{-height}h4C3 #{-height * 0.6} 3.5 #{-height * 0.3} 4.5 0Z")
    rings = (1..5).map { |i| line("M#{n(-2.6 + i * 0.5)} #{n(-height * i / 6.3)}l6 -1.6") }.join
    leaves = [-172, -140, -100, -58, -20, 14, 188].map do |turn|
      at(3, -height, 1, turn) { path("M0 0C6 -6 16 -6 24 3C16 1 8 2 0 0Z") + line("M0 0C8 -2.5 16 -2 24 3") }
    end
    at(x, y, scale) { trunk + rings + leaves.join + circle(1, -height + 3, 1.8) + circle(4.6, -height + 3.4, 1.8) }
  end

  def pennant(x, y, height, turn = 0)
    at(x, y, 1, turn) do
      path("M1 #{-height}c6 -4 12 3 20 -1v13c-8 4 -14 -3 -20 1Z") + box(-0.7, -height - 2, 1.7, height + 2, 0.8)
    end
  end

  # Little flags on a string, from x to x + width
  def garland(x, y, width, count, drop = 9)
    step = width.fdiv(count)
    height = ->(t) { y + drop * 4 * t * (1 - t) }
    flags = Array.new(count) do |i|
      a = i.fdiv(count)
      b = (i + 1).fdiv(count)
      left = [x + a * width + step * 0.12, height.call(a + 0.12 / count)]
      right = [x + b * width - step * 0.12, height.call(b - 0.12 / count)]
      path(polygon([left, right, [(left[0] + right[0]) / 2, [left[1], right[1]].max + step * 0.85]]))
    end
    line("M#{x} #{y}Q#{x + width / 2} #{y + drop * 2} #{x + width} #{y}") + flags.join
  end

  # Horseshoe arch standing on y, open inside
  def arch(x, y, width, height)
    r = width * 0.56
    top = y - height + r
    "M#{n(x - width / 2.0)} #{y}V#{n(top + r * 0.45)}A#{n(r)} #{n(r)} 0 1 1 #{n(x + width / 2.0)} #{n(top + r * 0.45)}V#{y}Z"
  end

  # Square tower, as in Morocco, with the lantern and three balls on top
  def minaret(x, y, width, height)
    half = width / 2.0
    merlons = Array.new(5) { |i| path("M#{n(x - half + i * width / 5.0)} #{n(y - height)}v-3l#{n(width / 10.0)} -2.4l#{n(width / 10.0)} 2.4v3Z") }.join
    small = width * 0.42
    top = y - height - small * 1.7
    box(x - small / 2, top, small, small * 1.7) + path("M#{n(x - small / 2)} #{n(top)}a#{n(small / 2)} #{n(small / 1.6)} 0 0 1 #{n(small)} 0Z") +
      line("M#{n(x)} #{n(top - small * 0.6)}v-9") + circle(x, top - small * 0.6 - 2, 1.7) + circle(x, top - small * 0.6 - 5.2, 1.3) + circle(x, top - small * 0.6 - 7.8, 0.9) +
      box(x - half, y - height, width, height) + merlons
  end

  def lantern(x, y, scale = 1, string = 10)
    at(x, y, scale) do
      line("M0 #{-string}V0") + circle(0, 1.5, 1.8) + path("M-7 12C-6 6 -3 4 0 3C3 4 6 6 7 12Z") + path("M-9 12h18l-2 3h-14Z") +
        path("M-7 15h14l3 16h-20Z") + path("M-3 31V22a3 3.4 0 0 1 6 0V31Z") + line("M-7 15l-1 16M7 15l1 16", 'stroke-width=".4"') +
        path("M-10 31h20l-3 4h-14Z") + path("M-3 35h6l-3 5Z") + circle(0, 25, 1.2)
    end
  end

  def teapot(x, y, scale = 1)
    at(x, y, scale) do
      line("M17 -22C31 -24 32 -6 18 -7", 'stroke-width="3.4"') + line("M17 -22C31 -24 32 -6 18 -7", 'stroke="#fff" stroke-width="1.8"') +
        path("M-17 -10C-28 -12 -25 -25 -36 -29L-32 -32C-22 -28 -20 -20 -14 -21Z") +
        path("M-13 0C-24 -8 -20 -26 -9 -29H9C20 -26 24 -8 13 0Z") + path("M-11 -29C-8 -40 8 -40 11 -29Z") + circle(0, -40, 2.8) + path("M-2 -43h4l-2 -5Z") +
        line("M-18.500 -17Q0 -10 18.500 -17M-17.500 -9Q0 -2 17.500 -9") + zellige(0, -8.6, 4.2) + path("M-13 0h26l3 4h-32Z")
    end
  end

  def glass(x, y, scale = 1)
    at(x, y, scale) do
      path("M-7 -20h14l-2 20h-10Z") + oval(0, -20, 7, 2) + line("M-6.300 -13Q0 -10 6.300 -13M-5.700 -6.500Q0 -4 5.700 -6.500") + path(polygon([[0, -10], [2.2, -7.4], [0, -4.8], [-2.2, -7.4]])) +
        line("M-2 -26q-2 -3 0 -6t0 -6M3 -26q-2 -3 0 -6t0 -6")
    end
  end

  # Border made of zellige stars between two lines
  def frieze(y, count = 9, r = 7)
    step = WIDTH.fdiv(count)
    stars = Array.new(count) { |i| zellige(step * (i + 0.5), y, r) }.join
    crosses = Array.new(count - 1) { |i| at(step * (i + 1), y) { path(polygon([[0, -4], [2.4, 0], [0, 4], [-2.4, 0]])) } }.join
    line("M2 #{y - r - 2.5}H178M2 #{y + r + 2.5}H178") + stars + crosses
  end

  # A child or a grown-up seen from the front. clothes: robe, dress, trousers. hair: short, long, curly, scarf, hat
  def person(x, y, scale, clothes, hair, left: 0, right: 0, happy: true)
    arm = lambda do |side, turn|
      at(side * 7.5, -29, 1, side * -turn) { path("M#{side * -2} -3.500h#{side * 4}l#{side * 6} 13h#{side * -5.5}Z") + circle(side * 6, 11.5, 2.3) }
    end
    legs = path("M-6 -10h5v9h-5ZM1 -10h5v9h-5Z") + path("M-8.500 0a3.500 3 0 0 1 7.500 0ZM1 0a3.500 3 0 0 1 7.500 0Z")
    body = case clothes
           when "robe" then path("M-6 -33h12L12 -3h-24Z") + line("M0 -33V-3") + path("M-5 -33l5 7l5 -7Z") + line("M-11.400 -6h22.800")
           when "dress" then path("M-6 -33h12l-1 11L13 -5h-26L-5 -22Z") + line("M-5 -22h10M-11 -9h22") + circle(0, -27.5, 1.1)
           else path("M-7.500 -33h15v18h-15Z") + path("M-7.500 -15h15l.5 11h-6l-2 -7l-2 7h-6Z") + line("M-7.500 -27h15M-7.500 -22h15")
           end
    head = circle(0, -42, 8.6)
    face = dot(-3, -42.5, 0.95) + dot(3, -42.5, 0.95) + line(happy ? "M-3.200 -39Q0 -35.500 3.200 -39" : "M-2.500 -38h5") + circle(-5.6, -39.4, 1.1, 'stroke-width=".35"') + circle(5.6, -39.4, 1.1, 'stroke-width=".35"')
    back = front = ""
    case hair
    when "short" then front = path("M-8.600 -42C-10 -53 10 -53 8.600 -42C6 -47 1 -48 -1 -46.500C-4 -48 -7 -46 -8.600 -42Z")
    when "long"
      back = path("M-9 -44C-11 -36 -11 -31 -10 -28h20C11 -31 11 -36 9 -44Z")
      front = path("M-8.600 -42C-11 -54 11 -54 8.600 -42C6 -46 3 -48 0 -48C-3 -48 -6 -46 -8.600 -42Z")
    when "curly" then front = [-8, -5.6, -2, 2, 5.6, 8].zip([-45, -49, -51, -51, -49, -45]).map { |cx, cy| circle(cx, cy, 3) }.join
    when "scarf"
      back = path("M-10 -43C-10 -56 10 -56 10 -43C10 -36 9 -32 7 -30h-14C-9 -32 -10 -36 -10 -43Z")
      front = path("M-8.600 -42C-8 -51 8 -51 8.600 -42C6 -47 -6 -47 -8.600 -42Z")
    when "hat" then front = path("M-8 -46.500L-6.200 -56.500H6.200L8 -46.500Q0 -43.500 -8 -46.500Z") + line("M0 -56.500q7 -1 8.500 4", 'stroke-width=".6"') + path("M7.300 -52.500h2.600l.6 4h-3.800Z")
    end
    at(x, y, scale) { back + legs + arm.call(-1, left) + arm.call(1, right) + body + head + face + front }
  end

  # --- One drawing per holiday ---

  def independence_manifesto
    writing = (0..5).map { |i| y = 78 + i * 7; line("M52 #{y}q3 -3 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0#{i.odd? ? "" : "t4 0"}", 'stroke-width=".55"') }.join
    signatures = [[50, 128], [74, 131], [99, 127], [52, 139], [78, 141], [103, 138]].map do |x, y|
      line("M#{x} #{y}c2 -6 5 -6 4 0s4 -4 6 -1s3 1 5 -2M#{x} #{y + 2.5}h16", 'stroke-width=".55"')
    end.join
    scroll = path("M38 44H142V150H38Z") + path("M32 36h116a5 5 0 0 1 0 12H32a5 5 0 0 1 0 -12Z") + path("M32 146h116a5 5 0 0 1 0 12H32a5 5 0 0 1 0 -12Z") +
             circle(24, 42, 4.5) + circle(156, 42, 4.5) + circle(24, 152, 4.5) + circle(156, 152, 4.5)
    feather = at(158, 128, 1, 14) do
      path("M0 34C-3 10 -16 -14 -4 -52C12 -34 12 -4 3 34Z") + line("M1.500 44C1 10 -2 -20 -4 -50") +
        (0..6).map { |i| line("M#{n(0.6 - i * 0.7)} #{18 - i * 9}l#{[-3.5, -5, -5.5, -5.5, -5, -4.5, -3][i]} -5M#{n(0.6 - i * 0.7)} #{18 - i * 9}l#{[3, 4, 4, 3.5, 3, 2.5, 1.5][i]} -5", 'stroke-width=".5"') }.join
    end
    ink = path("M140 188V176a4 4 0 0 1 4 -4h30a4 4 0 0 1 4 4V188Z") + box(149, 164, 20, 8, 2) + line("M146 180h26")
    branch = at(20, 174, 0.95, -24) do
      line("M-14 2C6 4 26 0 44 -10") + (0..5).map { |i| at(-8 + i * 9, 2 - i * i * 0.35, 1, -48) { path("M0 0C4 -5 11 -5 15 0C11 5 4 5 0 0Z") } + at(-4 + i * 9, 3 - i * i * 0.35, 1, 38) { path("M0 0C4 -5 11 -5 15 0C11 5 4 5 0 0Z") } }.join
    end
    frieze(12, 9, 7.5) + scroll + %(<text class="outline" x="90" y="70" font-size="21">1944</text>) + writing + signatures + feather + ink + branch
  end

  def amazigh_new_year
    band = lambda do |y, zigzag|
      diamonds = Array.new(9) { |i| at(10 + i * 20, y) { path("M0 -8L10 0L0 8L-10 0Z") + path("M0 -4.500L5.600 0L0 4.500L-5.600 0Z") + dot(0, 0, 1) } }.join
      teeth = (0..17).map { |i| "#{i.zero? ? "M0 #{y - 11}" : ""}l5 -5l5 5" }.join
      line("M0 #{y - 11}H180M0 #{y + 11}H180") + (zigzag ? line("M0 #{y - 17}H180") + line(teeth) : "") + diamonds
    end
    # Silver brooch with the letter yaz
    brooch = at(90, 64, 0.83) do
      line("M0 -42V-30", 'stroke-width="1"') + circle(0, -37, 5) + path("M0 -30L34 22H-34Z") + path("M0 -20L25 17H-25Z") + circle(0, 34, 9) + circle(0, 34, 4.5) +
        [-30, 30].map { |x| line("M#{x * 0.93} 22v5") + path("M#{x * 0.93 - 4} 27h8l-4 8Z") }.join + line("M0 22v3") + circle(0, -25.5, 1.6) + circle(29, 19.6, 1.4) + circle(-29, 19.6, 1.4)
    end
    yaz = %(<text class="tifinagh" x="90" y="76.500" font-size="21">ⵣ</text>)
    flower = ->(x, y) { at(x, y) { Array.new(8) { |i| at(0, 0, 1, i * 45) { path("M0 -4C-4 -10 -3 -15 0 -18C3 -15 4 -10 0 -4Z") } }.join + circle(0, 0, 4.2) } }
    # Couscous with seven vegetables
    carrot = ->(x, y, turn) { at(x, y, 1, turn) { path("M-3.500 -9C-4 -11 4 -11 3.500 -9L0.600 12h-1.200Z") + line("M-2.500 -3h3M-1 3h2.500") + path("M-1 -10l-3 -6l4 3l1 -5l1.500 5l3 -2l-3 5Z") } }
    vegetables = carrot.call(52, 131, 38) +
                 at(69, 121, 1, -18) { path("M-4 11C-6 2 -4 -8 0 -11C4 -8 6 2 4 11Z") + line("M-1.500 -6v13M1.500 -6v13") + box(-1.4, -14, 2.8, 3.6, 0.8) } +
                 at(90, 114) { path("M-12 5C-14 -8 -5 -12 0 -12S14 -8 12 5C6 9 -6 9 -12 5Z") + line("M0 -12V7M-7 -9.500C-3 -3 -4 3 -6 7M7 -9.500C3 -3 4 3 6 7M0 -2C-3 -5 -5 -5 -8 -5M0 -2C3 -5 5 -5 8 -5") } +
                 at(112, 121) { path("M-9 -3C-9 -11 9 -11 9 -3C9 4 3 6 0 12C-3 6 -9 4 -9 -3Z") + line("M-8.600 -1Q0 2 8.600 -1") + path("M-1 -9l-4 -6l4 2l1 -4l1 4l4 -2l-4 6Z") } +
                 at(130, 131, 1, -38) { path("M-5 9C-9 0 -3 -9 0 -10C3 -9 9 0 5 9C2 12 -2 12 -5 9Z") + path("M-4 -8C-2 -12 2 -12 4 -8L1.500 -6L0 -8.500L-1.500 -6Z") + line("M0 -11v-4") } +
                 at(74, 136) { circle(0, 0, 7.4) + path("M0 -4l-4 -3l3 0l1 -3l1 3l3 0Z") } +
                 at(106, 137) { path("M-13 -3C-8 8 8 8 13 -3L9 -5C5 2 -5 2 -9 -5Z") + line("M-10 -2C-5 5 5 5 10 -2") }
    grains = [[44, 142], [60, 140], [62, 145], [90, 131], [88, 139], [92, 145], [98, 129], [82, 127], [120, 141], [124, 145], [136, 142], [50, 146], [78, 146], [106, 146]].map { |x, y| circle(x, y, 1.3) }.join
    dish = path("M34 148C40 112 140 112 146 148Z") + vegetables + grains + path("M24 147h132l-10 14c-2 3 -5 4 -9 4H43c-4 0 -7 -1 -9 -4Z") +
           Array.new(11) { |i| at(40 + i * 10, 156) { path("M0 -5L5 0L0 5L-5 0Z") } }.join
    band.call(18, true) + brooch + yaz + flower.call(28, 70) + flower.call(152, 70) + star(28, 102, 5) + star(152, 102, 5) + dish + band.call(178, false)
  end

  def eid_al_fitr
    frame = path("M4 188V74C4 20 44 3 90 3S176 20 176 74V188Z") + path("M12 188V76C12 28 48 11 90 11S168 28 168 76V188Z")
    moon = crescent(90, 74, 34, -28) + star(104, 70, 11)
    lights = line("M36 28V54") + lantern(36, 54, 1.1, 0) + line("M144 28V54") + lantern(144, 54, 1.1, 0)
    stars = [[64, 32, 3.6], [90, 24, 4.4], [118, 32, 3.6], [44, 116, 3.4], [66, 124, 3.4], [92, 121, 4.4], [120, 124, 3.6], [146, 116, 3.4]].map { |x, y, r| star(x, y, r) }.join
    horn = ->(x, y, turn) { at(x, y, 1, turn) { path("M-11 3C-8 -8 8 -8 11 3C6 -1.500 -6 -1.500 -11 3Z") + line("M-5 -2.500l1 -2M0 -3.500V-6M5 -2.500l-1 -2", 'stroke-width=".5"') } }
    round = ->(x, y) { circle(x, y, 6) + dot(x, y, 1.1) + line("M#{x - 3.6} #{y - 1.5}l1.600 -1.600M#{x + 3.6} #{y - 1.5}l-1.600 -1.600M#{x} #{y + 3.8}v-1", 'stroke-width=".5"') }
    sweets = horn.call(114, 150, -8) + horn.call(134, 147, 0) + horn.call(153, 151, 10) + round.call(122, 158) + round.call(135, 156.5) + round.call(148, 158) +
             path("M100 161h68l-7 9c-1.500 2 -3 2.500 -6 2.500h-42c-3 0 -4.500 -.5 -6 -2.500Z") + line("M106 166h56")
    tray = oval(57, 172, 41, 7) + oval(57, 170, 41, 7) + teapot(50, 167, 0.86) + glass(80, 170, 0.8) + glass(91.5, 173, 0.8)
    table = line("M12 182H168") + Array.new(13) { |i| path("M#{12 + i * 12} 182h12l-6 6Z") }.join
    frame + lights + moon + stars + table + tray + sweets
  end

  def labour_day
    cells = [
      # doctor
      at(0, 0) { line("M-10 -17v10a10 11 0 0 0 20 0v-10") + line("M0 4v4c0 9 14 9 14 0v-3") + circle(14, 1, 4) + circle(14, 1, 1.6) + circle(-10, -18, 1.8) + circle(10, -18, 1.8) },
      # carpenter
      at(-2, 0, 1, 40) { box(-2.6, -9, 5.2, 29, 2) + path("M-13 -18H7C11 -18 13 -15 14 -11H7V-8H-7V-11H-13Z") },
      # teacher
      path("M0 -9C-6 -14 -14 -14 -20 -12V12C-14 10 -6 10 0 15C6 10 14 10 20 12V-12C14 -14 6 -14 0 -9Z") + line("M0 -9V15M-16 -7C-12 -8 -8 -7.500 -4 -5M-16 -1C-12 -2 -8 -1.500 -4 1M4 -5C8 -7.500 12 -8 16 -7M4 1C8 -1.500 12 -2 16 -1"),
      # gardener
      path("M-9 -6H11V14H-9Z") + path("M11 6L21 -8l2 1.500L11 13Z") + path("M18 -10l7 5l1.500 -3l-7 -5Z") + line("M-9 -2C-21 -4 -20 11 -9 10", 'stroke-width="3.2"') + line("M-9 -2C-21 -4 -20 11 -9 10", 'stroke="#fff" stroke-width="1.7"') + line("M-6 -6C-5 -16 7 -16 8 -6") + line("M-9 0H11"),
      # baker
      oval(0, 4, 20, 12) + line("M-10 -1c3 2 3 6 1 10M-1 -3c3 3 3 9 1 14M9 -1c3 2 3 6 1 10") + line("M-6 -13q-2 -3 0 -6M3 -13q-2 -3 0 -6"),
      # dressmaker
      line("M0 -1L11 -20M0 -1L-11 -20", 'stroke-width="4"') + line("M0 -1L11 -19.500M0 -1L-11 -19.500", 'stroke="#fff" stroke-width="2.4"') + circle(-7, 11, 6) + circle(-7, 11, 3) + circle(7, 11, 6) + circle(7, 11, 3) + line("M-4.500 6L0 -1L4.500 6", 'stroke-width="2.6"') + line("M-4.500 6L0 -1L4.500 6", 'stroke="#fff" stroke-width="1"') + circle(0, -1, 1.7),
      # painter
      box(-17, -17, 28, 11, 3) + line("M11 -11.500h7v10H0v5") + box(-3, 3.5, 6, 16, 2.4) + line("M-12 -17v11M-6 -17v11"),
      # farmer
      line("M0 20V-6") + [-1, 1].map { |side| [[-8, 0], [0, 3], [8, 6]].map { |y, _| at(0, y, 1, side * 32) { path("M0 0C#{side * 5} -4 #{side * 5} -9 0 -13C#{side * -1} -9 #{side * -1} -4 0 0Z") } }.join }.join + path("M0 -6C4 -10 4 -15 0 -20C-4 -15 -4 -10 0 -6Z") + path("M0 18C5 10 12 9 17 9C16 15 9 19 0 19Z"),
      # bus driver
      path("M-20 -12a4 4 0 0 1 4 -4h30c4 0 6 3 6 7V10h-40Z") + box(-16, -11, 8.5, 9, 1) + box(-5, -11, 8.5, 9, 1) + path("M6 -11h7c2 0 3.500 2 3.500 4v5H6Z") + line("M-20 3h40") + circle(-10, 11, 5) + circle(-10, 11, 2) + circle(10, 11, 5) + circle(10, 11, 2),
    ]
    frames = cells.each_with_index.map do |cell, i|
      x = 32 + (i % 3) * 58
      y = 58 + (i / 3) * 52
      box(x - 26, y - 23.5, 52, 47, 5) + at(x, y, 0.95) { cell }
    end
    garland(2, 6, 176, 13, 8) + frames.join
  end

  def eid_al_adha
    wool = lambda do |cx, cy, rx, ry, count, r|
      Array.new(count) { |i| a = i * 2 * Math::PI / count; circle(cx + rx * Math.cos(a), cy + ry * Math.sin(a), r) }.join
    end
    leg = ->(x, y) { path("M#{x - 4.5} #{y}h9l-1 24h-7Z") + path("M#{x - 3.6} #{y + 24}h7.200l.8 6h-8.800Z") }
    body = wool.call(100, 112, 37, 22, 17, 8.6) + oval(100, 112, 38, 23, 'stroke="none"') +
           [[84, 104], [98, 100], [112, 104], [124, 111], [90, 116], [105, 114], [117, 122], [99, 126], [84, 125]].map { |x, y| line("M#{x} #{y}a4 4 0 1 1 5 4a2.500 2.500 0 0 1 -2 -3.500", 'stroke-width=".6"') }.join
    head = path("M42 82C36 88 36 104 44 114C50 121 60 121 65 114C72 104 72 88 66 82Z") + oval(54, 113, 7.6, 5, 'stroke="none"') +
           dot(48, 96, 1.9) + dot(61, 96, 1.9) + path("M51 107h7l-3.500 3.600Z") + line("M54.500 110.600v3M48.500 113Q54.500 118.500 60.500 113") +
           path("M39 92C30 90 25 95 24 100C32 103 38 100 40 97Z") + path("M69 92C78 90 83 95 84 100C76 103 70 100 68 97Z") +
           wool.call(54.5, 80, 10, 4.5, 8, 5) + oval(54.5, 80, 10, 5, 'stroke="none"')
    horns = [-1, 1].map { |side| at(54.5, 82, 1) { path("M#{side * 11} -4C#{side * 24} -14 #{side * 34} 0 #{side * 27} 9C#{side * 22} 14 #{side * 15} 9 #{side * 18} 4C#{side * 21} 7 #{side * 25} 4 #{side * 23} -1C#{side * 21} -6 #{side * 15} -2 #{side * 12} 3Z") + line("M#{side * 19} -8.500l#{side * -1} 5M#{side * 25} -6l#{side * -3} 4M#{side * 29.5} 1l#{side * -5} .5") } }.join
    hills = path("M0 118C20 96 48 96 70 110C96 88 140 86 180 108V190H0Z")
    village = path("M128 96V80h13V72h14V84h14V100C156 96 140 94 128 96Z") + box(133, 85, 4, 5) + box(146, 77, 4, 5) + box(158, 89, 4, 5) + minaret(122, 97, 10, 38)
    meadow = path("M0 150C40 140 130 140 180 152V190H0Z")
    flower = ->(x, y, r) { line("M#{x} #{y}v#{r * 3.2}") + Array.new(6) { |i| at(x, y, 1, i * 60) { oval(0, -r, r * 0.55, r * 0.85) } }.join + circle(x, y, r * 0.55) }
    grass = [[20, 176], [44, 182], [74, 178], [128, 181], [150, 174], [98, 183], [168, 184]].map { |x, y| line("M#{x} #{y}l-2 -6M#{x} #{y}v-8M#{x} #{y}l2.500 -6") }.join
    crescent(34, 34, 17, -20) + star(42, 33, 6) + star(72, 22, 4) + star(100, 34, 3.4) + star(160, 26, 4.6) + star(14, 66, 3) + cloud(150, 50, 0.9) +
      village.sub("", "") + hills + village + meadow + leg.call(78, 128) + leg.call(90, 131) + leg.call(114, 131) + leg.call(127, 128) + at(139, 104, 1, 24) { oval(3, 6, 5, 8) } + body + horns + head +
      flower.call(16, 160, 4.4) + flower.call(56, 168, 4) + flower.call(144, 160, 4) + flower.call(166, 164, 4.6) + flower.call(112, 172, 3.6) + grass
  end

  def islamic_new_year
    # The moon month after month: from the thin crescent to the full moon and back
    phases = [[0.86, 1], [0.35, 1], [-0.35, 1], [0, 0], [-0.35, -1], [0.35, -1], [0.86, -1]].each_with_index.map do |(inner, side), i|
      angle = (-150 + i * 20) * Math::PI / 180
      x = 90 + 92 * Math.cos(angle)
      y = 96 + 82 * Math.sin(angle)
      r = 8.5
      next circle(x, y, r) + [[-3, -2, 1.7], [2.6, 1.4, 1.3], [-1, 3.8, 1.1]].map { |dx, dy, small| circle(x + dx, y + dy, small, 'stroke-width=".5"') }.join if side.zero?

      circle(x, y, r, 'stroke-width=".35" stroke-dasharray="1 1.400"') +
        at(x, y) { path("M0 #{-r}A#{r} #{r} 0 0 #{side.positive? ? 1 : 0} 0 #{r}A#{n(r * inner.abs)} #{r} 0 0 #{(inner.positive? ? side.positive? : side.negative?) ? 0 : 1} 0 #{-r}Z") }
    end
    moon = crescent(88, 66, 22, -28) + star(97, 64, 7.5)
    stars = [[30, 74, 3.4], [52, 84, 2.8], [128, 54, 3], [146, 74, 3.4], [124, 86, 2.8], [54, 56, 3], [164, 92, 3]].map { |x, y, r| star(x, y, r) }.join
    dunes = path("M0 136C30 112 62 118 92 132C120 108 154 110 180 126V190H0Z") + line("M92 132C84 142 84 150 96 158") + path("M0 162C44 142 96 156 180 148V190H0Z") + path("M0 180C50 166 120 182 180 170V190H0Z")
    camel = at(64, 158, 1.05) do
      back = path("M-14 -14l-1 14h-4l1 -15ZM12 -14l3 14h-4l-4 -13Z")
      back + path("M-24 -18C-26 -26 -20 -31 -15 -31C-12 -31 -10 -45 -1 -45C8 -45 9 -31 13 -31C19 -31 21 -36 23 -42C25 -48 27 -52 32 -52C37 -53 42 -50 42 -47C41 -44 36 -45 34 -44C31 -42 31 -34 28 -26C26 -20 22 -14 16 -13L15.500 1h-4.500l-2 -14H-12L-13 1h-4.500l-1 -13C-22 -13 -23 -15 -24 -18Z") +
        path("M31 -51l-1.500 -4l4 2.600Z") + dot(35, -49, 0.8) + line("M38 -45.800l3 -.6M-24.500 -20q-3 4 -1 9") + path("M-11 -36C-6 -33 5 -33 10 -36L13 -20H-14Z") + line("M-12 -30Q0 -26 12 -30M-13 -24Q0 -20 12.500 -24") +
        (-3..3).map { |i| line("M#{i * 4} #{i.abs == 3 ? -20 : -19.6}v4") }.join
    end
    tent = at(122, 160, 0.95) { path("M-30 0L0 -32L30 0Z") + path("M-8 0L0 -32L8 0Z") + line("M0 -32v-6") + path("M0 -38l8 2.500l-8 2.500Z") + line("M-22 -8.500L-5 -12M-15 -16L-3 -19M22 -8.500L5 -12M15 -16L3 -19") }
    phases.join + moon + stars + dunes + palm(20, 160, 40, 0.95) + palm(157, 160, 46, 0.8) + tent + camel +
      [[14, 176], [104, 172], [150, 178]].map { |x, y| path("M#{x} #{y}c2 -5 8 -5 10 0Z") }.join
  end

  # The great wax lantern of the Salé procession, two candles and a bowl of assida
  def mawlid
    arches = ->(cx, base, count, width, height) { Array.new(count) { |i| path(arch(cx + (i - (count - 1) / 2.0) * width * 1.75, base, width, height)) }.join }
    tier = ->(y, width, height) { box(90 - width / 2.0, y - height, width, height) + box(90 - width / 2.0 - 3, y - height - 4, width + 6, 4, 1) }
    tower = tier.call(136, 84, 34) + arches.call(90, 134, 3, 14, 27) +
            [48 + 5.5, 90 - 12.3, 90 + 12.3, 126.5].map { |x| zellige(x, 109, 3.4) }.join +
            tier.call(98, 62, 28) + arches.call(90, 96, 3, 9.6, 20) + tier.call(66, 40, 22) + zellige(90, 55, 9) + [76, 104].map { |x| zellige(x, 55, 3.8) }.join
    dome = path("M74 40C72 26 82 22 90 14C98 22 108 26 106 40Z") + line("M90 14V40M82 40C80 30 84 24 90 14M98 40C100 30 96 24 90 14") + crescent(90, 7, 4.6, -90)
    base = path("M42 136h96l6 9H36Z") + Array.new(8) { |i| at(47 + i * 12.3, 140.5) { path("M0 -3L4 0L0 3L-4 0Z") } }.join + box(33, 145, 114, 6, 2)
    corners = [[46, 98], [134, 98], [57, 66], [123, 66], [68, 40], [112, 40]].map { |x, y| line("M#{x} #{y}v-5") + path("M#{x} #{y - 12}c4 4 3 8 0 8s-4 -4 0 -8Z") }.join
    candle = lambda do |x|
      path("M#{x} 86c6 7 5 13 0 13s-6 -6 0 -13Z") + line("M#{x} 99v4") + box(x - 6, 103, 12, 48, 2) + line("M#{x - 6} 114l12 -6M#{x - 6} 126l12 -6M#{x - 6} 138l12 -6M#{x - 6} 150l12 -6") + path("M#{x - 12} 151h24l-4 6h-16Z")
    end
    bowl = at(90, 183) do
      path("M-34 -13C-26 -25 26 -25 34 -13Z") + oval(0, -18, 11, 3.4) + line("M-7 -18.500q3 -2 6 0t6 0", 'stroke-width=".5"') + path("M-40 -14H40C38 -2 26 5 14 5H-14C-26 5 -38 -2 -40 -14Z") +
        Array.new(7) { |i| at(-27 + i * 9, -6) { path("M0 -4.500L4.500 0L0 4.500L-4.500 0Z") } }.join + line("M-37 -11.500H37")
    end
    flowers = [[20, 176], [160, 176]].map { |x, y| at(x, y) { Array.new(8) { |i| at(0, 0, 1, i * 45) { path("M0 -3.500C-4 -8 -3 -12 0 -14C3 -12 4 -8 0 -3.500Z") } }.join + circle(0, 0, 3.6) } }.join
    stars = [[20, 26, 5], [42, 46, 4], [22, 66, 3.4], [160, 26, 5], [138, 46, 4], [158, 66, 3.4], [48, 18, 3], [132, 18, 3]].map { |x, y, r| star(x, y, r) }.join
    stars + corners + tower + dome + base + candle.call(18) + candle.call(162) + bowl + flowers
  end

  def unity_day
    heart = at(90, 52) do
      path("M0 34C-40 8 -40 -26 -18 -28C-8 -29 -2 -22 0 -15C2 -22 8 -29 18 -28C40 -26 40 8 0 34Z") + path("M0 24C-29 4 -29 -18 -17 -20C-9 -21 -3 -13 0 -5C3 -13 9 -21 17 -20C29 -18 29 4 0 24Z") + star(0, 2, 8)
    end
    rays = Array.new(16) { |i| at(90, 52, 1, i * 22.5) { path("M-2 -40L0 -48L2 -40Z") } }.join
    hills = path("M0 150C34 128 60 130 90 140C122 126 150 128 180 146V190H0Z") + path("M0 178C60 164 120 164 180 178V190H0Z")
    children = [[27, "trousers", "curly"], [69, "dress", "long"], [111, "robe", "hat"], [153, "dress", "scarf"]]
    # Arms open on both sides, so that the hands meet
    row = children.map { |x, clothes, hair| person(x, 176, 1.25, clothes, hair, :left => 18, :right => 18) }.join
    bird = ->(x, y, side) { at(x, y) { path("M#{side * -13} 2C#{side * -6} -5 #{side * 2} -5 #{side * 6} -3C#{side * 8} -8 #{side * 14} -7 #{side * 14} -3l#{side * 4} 1.500l#{side * -4} 1.500C#{side * 12} 6 #{side * 2} 9 #{side * -5} 5Z") + path("M#{side * -3} -2C#{side * -8} -10 #{side * -4} -16 #{side * -8} -20C#{side * 2} -18 #{side * 8} -10 #{side * 5} -1Z") + dot(side * 11, -3.4, 0.8) } }
    rays + heart + bird.call(28, 40, 1) + bird.call(152, 40, -1) + cloud(24, 78, 0.8) + cloud(158, 80, 0.8) + hills + row
  end

  def green_march
    dunes = path("M0 80C28 60 60 62 88 76C118 58 150 58 180 74V190H0Z") + path("M0 98C50 82 120 94 180 86V190H0Z") + path("M0 128C50 114 130 124 180 114V190H0Z")
    front = path("M0 180C50 170 130 172 180 180V190H0Z")
    far = Array.new(9) do |i|
      x = 36 + i * 14.6
      y = 94 - (i * 0.6)
      (i.even? ? pennant(x + 4.6, y - 2, 25) : "") + person(x, y, 0.36, %w[robe trousers dress][i % 3], %w[hat short scarf][i % 3])
    end.join
    # The marchers in front, with plain flags above their heads
    row = [[19, "robe", "hat"], [59, "dress", "scarf"], [99, "trousers", "short"], [139, "robe", "scarf"]].map do |x, clothes, hair|
      at(x + 17.8, 178, 1.15) { pennant(0, 0, 68) } + person(x, 182, 1.2, clothes, hair, :left => 6, :right => 38)
    end.join
    sun(146, 28, 12) + cloud(32, 22, 1.1) + cloud(88, 34, 0.9) + dunes + palm(12, 104, 38, 0.8) + far + front + row
  end

  def independence_day
    # The plane of 16 November 1955
    plane = at(94, 48, 1, -6) do
      path("M-14 -3L-30 -23h8L8 -4Z") + path("M-46 -4C-52 -4 -54 -18 -56 -20h9L-36 -7Z") + path("M-50 -2C-44 -8 -30 -9 0 -9H34C46 -9 54 -3 54 1C54 6 44 8 34 8H-14C-32 8 -46 4 -50 -2Z") +
        path("M-6 3L-24 24h9L22 5Z") + path("M40 -8C46 -7 50 -4 51 -1H40Z") + (0..7).map { |i| circle(-26 + i * 8, -2.4, 2.1) }.join + line("M-46 1.500H52", 'stroke-width=".5"')
    end
    trail = [[14, 56, 0.6], [24, 72, 0.8]].map { |x, y, scale| cloud(x, y, scale) }.join
    # Hassan Tower in Rabat, with its columns
    lattice = lambda do |x, y, w, h|
      box(x, y, w, h) + (0...3).flat_map { |r| (0...3).map { |c| at(x + w * (c + 0.5) / 3, y + h * (r + 0.5) / 3) { path("M0 #{n(-h / 6)}L#{n(w / 6)} 0L0 #{n(h / 6)}L#{n(-w / 6)} 0Z") } } }.join
    end
    tower = box(64, 82, 52, 92) + box(64, 78, 52, 5) + lattice.call(69, 88, 42, 26.0) + path(arch(77, 144, 9, 21)) + path(arch(90, 144, 9, 21)) + path(arch(103, 144, 9, 21)) + line("M64 119H116M64 149H116") + path(arch(90, 174, 13, 21)) + box(69, 154, 8, 14) + box(103, 154, 8, 14)
    column = ->(x, y, h) { box(x - 4, y - h, 8, h) + box(x - 5.5, y - h - 3, 11, 3.4, 1) + box(x - 5.5, y - 3, 11, 3.4, 1) + line("M#{x - 1.4} #{y - h + 1}V#{y - 4}M#{x + 1.4} #{y - h + 1}V#{y - 4}", 'stroke-width=".45"') }
    columns = [[10, 176, 28], [26, 175, 36], [42, 174, 24], [56, 174, 32], [124, 174, 32], [138, 174, 24], [154, 175, 36], [170, 176, 28]].map { |x, y, h| column.call(x, y, h) }.join
    bursts = [[36, 104, 11], [146, 98, 13], [22, 126, 6.5], [160, 126, 7]].map { |x, y, r| Array.new(10) { |i| at(x, y, 1, i * 36) { path("M0 #{n(-r * 0.35)}L#{n(r * 0.14)} #{n(-r * 0.85)}L0 #{n(-r)}L#{n(-r * 0.14)} #{n(-r * 0.85)}Z") } }.join + circle(x, y, r * 0.18) }.join
    ground = path("M0 176C50 172 130 172 180 176V190H0Z") + line("M20 183h30M70 185h40M128 183h34")
    garland(2, 5, 176, 14, 8) + trail + plane + bursts + columns + tower + ground
  end
end
