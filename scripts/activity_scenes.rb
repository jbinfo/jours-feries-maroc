# frozen_string_literal: true

# More colouring pages, drawn like the ones of activity_drawings.rb: black outlines in a 180 x 190 frame.
# First the characters and the objects, then five holidays, then the family "Morocco to colour".
# No portrait of a real person. The flags are plain.
module ActivityDrawings
  module_function

  # --- Characters ---

  # A hand with its thumb and four fingers, pointing down. The thumb is on the left
  def hand(x, y, scale = 1, turn = 0)
    at(x, y, scale, turn) do
      path("M-2.700 -.4C-3.200 1 -4.800 1.900 -5 3.700C-5 5 -3.700 5.100 -3.100 4L-2.700 3.400V7.200C-2.700 8.500 -1.100 8.500 -1 7.200V8C-.9 9.300 .6 9.300 .7 8V7.700C.8 8.800 2.200 8.700 2.300 7.500V6.600C2.500 7.600 3.600 7.400 3.700 6.300C3.800 4 3.400 2 2.900 -.4Z", 'stroke-width=".6"') +
        line("M-1 7.200V4.900M.7 7.700V5M2.300 6.600V4.900", 'stroke-width=".45"')
    end
  end

  # A child, or a grown-up with a larger scale, about 63 high. The arms go up from 0 (down) to 180.
  # calm: a small closed mouth. clothes: jellaba, caftan, shirt, dress. hair: short, curly, long, braids, scarf, fez, cap, party. beard for a grandfather
  def kid(x, y, scale, clothes, hair, left: 12, right: 12, beard: false, look: 0, calm: false)
    sleeve = clothes == "shirt" ? "M-3.600 -2C-4.200 3 -4 6 -3.800 8H3.800C4 5 3.800 2 3 -2Z" : "M-3.400 -2C-4 5 -4.400 10 -4.600 15.500H4.600C4.600 10 4 4 3 -2Z"
    arm = lambda do |side, turn|
      inner = (clothes == "shirt" ? path("M-2.300 7H2.300L2 15.500H-2Z") : "") + hand(0, 15.300, 0.92) + path(sleeve) + (clothes == "shirt" ? "" : line("M-4.500 12.600H4.500", 'stroke-width=".5"'))
      %(<g transform="translate(#{side * 7.2} -35) scale(#{side} 1) rotate(#{-turn})">#{inner}</g>)
    end
    slippers = path("M-9 -2.500C-11.500 0 -11 2 -7 2H-2C-1.200 .5 -1.500 -1.500 -2 -3Z") + path("M9 -2.500C11.500 0 11 2 7 2H2C1.200 .5 1.500 -1.500 2 -3Z")
    shoes = [-1, 1].map { |s| path("M#{s * 1.2} -13H#{s * 6.6}L#{s * 6} -2H#{s * 1.4}Z") + path("M#{s * 1} 1.800V-1.500C#{s * 3} -3.500 #{s * 6} -3 #{s * 7} -1.500C#{s * 9.500} -1 #{s * 9.600} 1.800 #{s * 8.500} 1.800Z") }.join
    body = case clothes
           when "jellaba"
             slippers + path("M-6.500 -38C-10 -28 -11.500 -14 -13 -3C-5 -1 5 -1 13 -3C11.500 -14 10 -28 6.500 -38Z") + line("M-1.500 -33V-1.700M1.500 -33V-1.700M-6 -30L-8 -2.200M6 -30L8 -2.200M-12.600 -6.500C-5 -4.500 5 -4.500 12.600 -6.500", 'stroke-width=".5"') +
               path("M-9 -37.500C-7 -30.500 7 -30.500 9 -37.500C6 -34.500 -6 -34.500 -9 -37.500Z") + [-28, -23, -18].map { |k| circle(0, k, 0.9) }.join
           when "caftan"
             slippers + path("M-6.500 -38C-8 -31 -7 -26 -6.500 -23.500C-9 -17 -12 -9 -13.500 -3C-5 -1 5 -1 13.500 -3C12 -9 9 -17 6.500 -23.500C7 -26 8 -31 6.500 -38Z") + path("M-7 -26.500H7V-22.500H-7Z") + path("M-2 -27.200H2V-21.800H-2Z") + line("M-2 -37V-27.200M2 -37V-27.200M-2 -21.800L-3 -1.800M2 -21.800L3 -1.800", 'stroke-width=".5"') +
               [-34, -30].map { |k| path("M0 #{k - 1.6}L1.400 #{k}L0 #{k + 1.6}L-1.400 #{k}Z", 'stroke-width=".5"') }.join + [-17, -12, -7].map { |k| path("M0 #{k - 1.9}L1.800 #{k}L0 #{k + 1.9}L-1.800 #{k}Z", 'stroke-width=".5"') }.join +
               line("M-12.500 -7C-9 -5.600 -6 -5 -2.800 -4.800M12.500 -7C9 -5.600 6 -5 2.800 -4.800", 'stroke-width=".5"') + [-9.5, -6.5, 6.5, 9.5].map { |k| circle(k, -10, 1, 'stroke-width=".5"') }.join
           when "dress"
             shoes + path("M-6.500 -38C-7.500 -32 -7 -28 -6 -25L-12.500 -9H12.500L6 -25C7 -28 7.500 -32 6.500 -38Z") + line("M-6 -25Q0 -23 6 -25M-11.300 -12Q0 -9.500 11.300 -12", 'stroke-width=".5"') + star(0, -31, 2.8)
           else
             shoes + path("M-8 -37.500C-3 -39 3 -39 8 -37.500L8 -13H-8Z") + line("M-8 -28H8M-8 -23H8", 'stroke-width=".5"') + path("M-8 -16.500H8V-11.500H.8L0 -13.500L-.8 -11.500H-8Z")
           end
    eye = ->(s) { %(<ellipse cx="#{s * 4.3 + look}" cy="-49.500" rx="1.550" ry="2.050" fill="#111" stroke="none"/><circle cx="#{s * 4.3 + look + 0.5}" cy="-50.300" r=".6" fill="#fff" stroke="none"/>) }
    face = eye.call(-1) + eye.call(1) + line("M-6.200 -53.600Q-4.400 -54.900 -2.700 -53.900M6.200 -53.600Q4.400 -54.900 2.700 -53.900", 'stroke-width=".6"') + line("M#{look - 0.6} -47.200Q#{look} -46.200 #{look + 0.7} -47.200", 'stroke-width=".5"') +
           [-1, 1].map { |s| circle(s * 7.4, -45.6, 1.5, 'stroke-width=".4"') }.join + (beard ? "" : calm ? line("M-2.600 -42.800Q0 -41.600 2.600 -42.800") : path("M-3.600 -44.500Q0 -43.700 3.600 -44.500Q2.600 -40.700 0 -40.700T-3.600 -44.500Z", 'stroke-width=".6"'))
    ears = circle(-11.4, -48.5, 2.2) + circle(11.4, -48.5, 2.2)
    skull = path("M-11.600 -50C-11.600 -65 11.600 -65 11.600 -50C11.600 -42 6 -37.600 0 -37.600S-11.600 -42 -11.600 -50Z")
    fringe = path("M-11.700 -49.500C-14 -67 14 -67 11.700 -49.500C10.500 -53 8.500 -55.500 6 -56.500C3 -54.500 -5 -54.500 -7.500 -56.500C-9.500 -55 -11 -53 -11.700 -49.500Z")
    back = front = ""
    case hair
    when "short" then front = path("M-11.700 -50C-14.500 -66 -4 -65 -1 -64.500C8 -67 14.500 -60 11.700 -50C10.500 -54 9 -56 7.500 -57C3 -55 0 -55 -3 -57.500C-5 -55.500 -10 -55 -11.700 -50Z")
    when "curly" then front = [[-11, -53], [-10, -58], [-6, -62], [-1, -63.8], [4.5, -63], [9, -59.6], [11.3, -54.5]].map { |a, b| circle(a, b, 3.6) }.join + [[-6, -57.5], [0, -58.6], [6, -57.5]].map { |a, b| circle(a, b, 3) }.join
    when "long"
      back = path("M-12.500 -53C-17 -44 -16.500 -35 -14 -29H14C16.500 -35 17 -44 12.500 -53Z")
      front = fringe
      ears = ""
    when "braids"
      back = [-1, 1].map { |s| [0, 1, 2, 3].map { |i| oval(s * (12.5 + i * 0.5), -43 + i * 4.6, 2.5, 2.9) }.join + path("M#{s * 13} -25.500l-2.200 5h5.600Z") }.join
      front = fringe + line("M0 -64V-55.200", 'stroke-width=".5"')
    when "scarf"
      back = path("M-13.500 -51C-14 -69 14 -69 13.500 -51C13.500 -42 12 -37 9 -34H-9C-12 -37 -13.500 -42 -13.500 -51Z")
      front = path("M-11.600 -49C-11 -60 11 -60 11.600 -49C9 -55.500 5 -57 0 -57S-9 -55.500 -11.600 -49Z")
      ears = ""
    when "fez" then front = path("M-9.500 -57L-7.500 -70.500Q0 -72 7.500 -70.500L9.500 -57Q0 -53.700 -9.500 -57Z") + line("M0 -71.300Q9 -72.500 11 -66", 'stroke-width=".7"') + path("M9.600 -66h3l.9 5h-4.800Z")
    when "cap" then front = path("M-11.800 -53.500C-12 -67.500 12 -67.500 11.800 -53.500Q0 -57.500 -11.800 -53.500Z") + path("M-11.800 -53.500Q0 -57.500 11.800 -53.500L16.500 -51.500Q15 -49.800 11 -51.500Q0 -54.500 -11 -51.300Z") + circle(0, -64.6, 1.3)
    when "party" then back = path("M-12.300 -53C-14 -46 -13 -41 -12 -38H12C13 -41 14 -46 12.300 -53Z") and front = fringe + path("M-7 -61L0 -79L7 -61Q0 -58.500 -7 -61Z") + circle(0, -80, 2) + line("M-5 -66Q0 -64 5 -66M-3 -71Q0 -69.500 3 -71", 'stroke-width=".5"')
    end
    whiskers = beard ? path("M-11 -46C-11 -35 -5 -30.500 0 -30.500S11 -35 11 -46C8 -45 6 -46.500 3.500 -46.500C2 -46.500 1 -45.700 0 -45C-1 -45.700 -2 -46.500 -3.500 -46.500C-6 -46.500 -8 -45 -11 -46Z") + line("M-2.500 -42Q0 -40.300 2.500 -42M-5 -37.500l1 2M0 -36.500v2.500M5 -37.500l-1 2", 'stroke-width=".5"') : ""
    at(x, y, scale) { back + body + arm.call(-1, left) + arm.call(1, right) + ears + skull + face + whiskers + front }
  end

  # --- Animals and objects ---

  def camel(x, y, scale = 1)
    at(x, y, scale) do
      path("M-14 -14l-1 14h-4l1 -15ZM12 -14l3 14h-4l-4 -13Z") +
        path("M-24 -18C-26 -26 -20 -31 -15 -31C-12 -31 -10 -45 -1 -45C8 -45 9 -31 13 -31C19 -31 21 -36 23 -42C25 -48 27 -52 32 -52C37 -53 42 -50 42 -47C41 -44 36 -45 34 -44C31 -42 31 -34 28 -26C26 -20 22 -14 16 -13L15.500 1h-4.500l-2 -14H-12L-13 1h-4.500l-1 -13C-22 -13 -23 -15 -24 -18Z") +
        path("M31 -51l-1.500 -4l4 2.600Z") + dot(35, -49, 0.8) + line("M38 -45.800l3 -.6M-24.500 -20q-3 4 -1 9") + path("M-11 -36C-6 -33 5 -33 10 -36L13 -20H-14Z") + line("M-12 -30Q0 -26 12 -30M-13 -24Q0 -20 12.500 -24") +
        (-3..3).map { |i| line("M#{i * 4} #{i.abs == 3 ? -20 : -19.6}v4") }.join
    end
  end

  def goat(x, y, scale = 1, flip = 1)
    %(<g transform="translate(#{n(x)} #{n(y)}) scale(#{n(scale * flip)} #{n(scale)})">) +
      path("M-9 -9l-1 9h3l1.500 -9ZM7 -9l1 9h-3l-1.500 -9Z") + path("M-14 -19C-17 -21 -17 -24 -15.500 -25.500C-14 -23 -13 -22 -11 -21C-5 -23 3 -22 8 -23C10 -27 11 -30 13 -31C16 -33 20 -31 22 -27.500C22.500 -25.500 20 -25 17.500 -25C17 -19 14 -13 10 -11L10 0H7L5.500 -10C0 -9 -5 -9 -9 -10L-10.500 0H-13.500L-13 -11C-14.500 -13 -15 -16 -14 -19Z") +
      path("M13 -31C10 -36 6 -37 3 -36C7 -35 9 -33 10.500 -29.500Z") + path("M12 -28.500C9 -28.500 7.500 -27 7 -25C10 -24.500 12 -26 13 -27.500Z") + dot(17, -29, 0.95) + line("M18 -25C18 -22 17.500 -20.500 17 -19.500M20.500 -26.600l1.200 -.2") + "</g>"
  end

  def stork(x, y, scale = 1, flip = 1)
    %(<g transform="translate(#{n(x)} #{n(y)}) scale(#{n(scale * flip)} #{n(scale)})">) + line("M-1 -15V0M4 -15V0M-1 0h4M4 0h4", 'stroke-width="1.300"') +
      path("M-20 -19C-14 -32 0 -34 7 -31C9 -36 7 -42 10 -46C13 -50 19 -49 20 -45C21 -42 18 -40 16 -39C14 -34 15 -26 11 -20C7 -14 -4 -13 -10 -16Z") + path("M20 -46.500L38 -42L19.500 -42.600Z") + dot(15.5, -45.3, 1) +
      path("M-22 -17C-16 -24 -8 -29 3 -27C3 -21 -4 -17 -10 -16C-14 -15.500 -19 -15 -22 -17Z") + line("M-16 -18.500l6 -4M-10 -17.500l6 -5M-4 -18.500l4.500 -5", 'stroke-width=".6"') + "</g>"
  end

  def cat(x, y, scale = 1)
    at(x, y, scale) do
      line("M9 -3C18 -2 19 -10 15 -14", 'stroke-width="4"') + line("M9 -3C18 -2 19 -10 15 -14", 'stroke="#fff" stroke-width="2.400"') + path("M-9 0C-10 -9 -6 -16 0 -16S10 -9 9 0Z") + path("M-5 0v-4a2 2 0 0 1 4 0v4ZM1 0v-4a2 2 0 0 1 4 0v4Z") +
        path("M-8 -21L-8.500 -29L-3.500 -26.500Q0 -27.300 3.500 -26.500L8.500 -29L8 -21C8 -15.500 4 -13.500 0 -13.500S-8 -15.500 -8 -21Z") + dot(-3, -21, 1) + dot(3, -21, 1) + path("M-1 -18.800h2l-1 1.200Z") + line("M0 -17.600Q-1.500 -15.800 -3 -17M0 -17.600Q1.500 -15.800 3 -17M-6 -18.600l-5 -.8M-6 -17.400l-5 .8M6 -18.600l5 -.8M6 -17.400l5 .8", 'stroke-width=".5"')
    end
  end

  def donkey(x, y, scale = 1)
    at(x, y, scale) do
      path("M-14 -14l-1 14h4.500l1.500 -13ZM10 -14l2 14h4.500l-1 -14Z") + path("M-19 -26C-14 -32 10 -31 14 -31C17 -38 20 -45 25 -47C31 -49 36 -44 39 -39C41 -35 38 -32 34 -33C31 -34 29 -35 28 -34C25 -27 22 -18 18 -14L17 0H12L10.500 -12H-9L-10.500 0H-15.500L-16 -13C-20 -16 -21 -21 -19 -26Z") +
        path("M22 -46C17 -54 17 -60 20 -62C24 -58 26 -53 26 -47Z") + path("M27 -47C27 -55 30 -60 33 -61C35 -56 33 -51 30 -46.500Z") + dot(29, -41.5, 1.2) + dot(37, -37, 0.6) + line("M33 -35.200Q36 -34 38 -35.500M-19.500 -24C-24 -20 -24 -14 -23 -10", 'stroke-width=".8"') + path("M-24.500 -11l1 -.2l1.600 -.2l.6 6h-3.800Z") +
        path("M-9 -31.500C-5 -36 5 -36 8 -31.500L10 -16C5 -9 -6 -9 -11 -16Z") + line("M-10 -26Q-1 -22 9 -26M-10.600 -20Q-1 -15.500 9.700 -20M-6 -32l-1.500 18M-1 -33v21M4 -32l1.500 18", 'stroke-width=".55"') + [-5, -1, 3].map { |i| oval(i, -34.6 + (i + 1).abs * 0.2, 2.3, 1.7) }.join
    end
  end

  def fish(x, y, scale = 1, flip = 1)
    %(<g transform="translate(#{n(x)} #{n(y)}) scale(#{n(scale * flip)} #{n(scale)})">) + path("M-12 0L-20 -7Q-17.500 0 -20 7Z") + path("M-13 0C-7 -9.500 6 -9.500 13 0C6 9.500 -7 9.500 -13 0Z") + path("M-3 -7C0 -12 5 -11 6 -6.500Z") + line("M6 -5Q3.500 0 6 5M-6 -3q2.500 3 0 6M-1.500 -4q2.500 4 0 8", 'stroke-width=".6"') + circle(8.6, -1.6, 1.1, 'fill="#111" stroke="none"') + "</g>"
  end

  def gull(x, y, scale = 1)
    at(x, y, scale) { path("M0 0C-4 -7 -10 -8 -16 -5C-11 -5 -7 -2 -3 3Q0 5 3 3C7 -2 11 -5 16 -5C10 -8 4 -7 0 0Z") }
  end

  def tajine(x, y, scale = 1)
    at(x, y, scale) do
      path("M-24 -7C-20 -9 -12 -30 -4 -40H4C12 -30 20 -9 24 -7Z") + circle(0, -43, 4) + line("M-19.500 -14Q0 -8 19.500 -14M-14 -24Q0 -19 14 -24M-19.500 -14l4 -4l3.500 5.600l4.500 -4.500l4 5.500l3.500 -5l3.500 5l4 -5.500l4.500 4.500l3.500 -5.600l4 4") + path("M-28 -7H28L22 2H-22Z") + line("M-25 -3.500H25", 'stroke-width=".5"') + path("M-14 2h28l2 4h-32Z")
    end
  end

  def balloon(x, y, scale = 1)
    at(x, y, scale) { path("M0 0C-12 -3 -12 -24 0 -24S12 -3 0 0Z") + path("M0 0l-2 3h4Z") + line("M0 3q-4 8 0 15t-1 14", 'stroke-width=".6"') + line("M-6 -16q1 -4 4 -4.500", 'stroke-width=".6"') }
  end

  def burst(x, y, r, count = 12)
    Array.new(count) { |i| at(x, y, 1, i * 360.0 / count) { path("M0 #{n(-r * 0.3)}L#{n(r * 0.1)} #{n(-r * 0.8)}L0 #{n(-r)}L#{n(-r * 0.1)} #{n(-r * 0.8)}Z") + (i.even? ? circle(0, -r * 1.16, r * 0.06) : "") } }.join + circle(x, y, r * 0.15)
  end

  def pot(x, y, scale = 1)
    at(x, y, scale) { path("M-5 -24H5V-21C11 -18 13 -10 6 0H-6C-13 -10 -11 -18 -5 -21Z") + path("M-6.500 -26.500H6.500V-23.500H-6.500Z") + line("M-10 -13Q0 -9.500 10 -13M-9.800 -9Q0 -5.500 9.800 -9", 'stroke-width=".6"') + (-2..2).map { |i| path("M#{i * 3.6} -11.800l1.500 1.700l-1.500 1.700l-1.500 -1.700Z", 'stroke-width=".45"') }.join }
  end

  # Boat of Essaouira, seen from the side, its bow on the right
  def boat(x, y, scale = 1)
    at(x, y, scale) do
      path("M-34 -12H26C31 -13 36 -17 39 -21C38 -10 32 0 24 4H-24C-31 2 -34 -5 -34 -12Z") + line("M-33.500 -7H33M-31 -2H29.500", 'stroke-width=".6"') + line("M-6 -12V-36M-6 -34L22 -13M-6 -30L-30 -13") + path("M-6 -36l9 2.600l-9 2.600Z") + path("M-22 -12v-6h9v6Z") + (0..3).map { |i| circle(4 + i * 5, -12.6, 2.6) }.join
    end
  end

  def waves(y, step = 12, height = 3)
    line("M0 #{y}#{"q#{step / 4.0} -#{height} #{step / 2.0} 0t#{step / 2.0} 0" * (180 / step)}")
  end

  # --- Five more holidays ---

  def new_year
    face = at(90, 74) do
      Array.new(24) { |i| at(0, 0, 1, i * 15) { path("M-4.800 -37.600Q0 -46.500 4.800 -37.600Z") } }.join + circle(0, 0, 38) + circle(0, 0, 32) + (0..11).map { |i| at(0, 0, 1, i * 30) { i % 3 == 0 ? "" : circle(0, -26, 1.2) } }.join +
        [["12", 0, -21], ["3", 24.5, 4], ["6", 0, 29], ["9", -24.5, 4]].map { |t, a, b| %(<text class="outline" x="#{a}" y="#{b}" style="font-size:11px" stroke-width=".7">#{t}</text>) }.join + zellige(0, 0, 9) + path("M-1.400 0L0 -17L1.400 0Z", 'transform="rotate(-8)"') + path("M-1.200 0L0 -25L1.200 0Z") + circle(0, 0, 2)
    end
    cake = at(90, 178) do
      path("M-33 0H33V-13H-33Z") + path("M-24 -13H24V-25H-24Z") + path("M-15 -25H15V-35H-15Z") + [[-33, 33, -13], [-24, 24, -25], [-15, 15, -35]].map { |a, b, c| count = ((b - a) / 6.0).round; Array.new(count) { |i| w = (b - a) / count.to_f; path("M#{n(a + i * w)} #{c}h#{n(w)}v1.500q#{n(-w / 2)} 5.500 #{n(-w)} 0Z", 'stroke-width=".6"') }.join }.join +
        [-10, -3.4, 3.4, 10].map { |a| box(a - 1.1, -44, 2.2, 9) + path("M#{a} -51.500c2.600 3 2 6 0 6s-2.600 -3 0 -6Z") }.join + path("M-40 0H40L36 5H-36Z") + [-22, -11, 0, 11, 22].map { |a| circle(a, -5, 1.7) }.join
    end
    garland(2, 6, 176, 13, 7) + burst(28, 46, 15) + burst(152, 46, 15) + burst(24, 88, 8, 10) + burst(156, 88, 8, 10) + face + balloon(15, 132, 0.95) + balloon(165, 132, 0.95) + star(60, 124, 4) + star(120, 124, 4) + star(90, 122, 3) +
      kid(33, 182, 0.92, "caftan", "party", :left => 28, :right => 70) + kid(147, 182, 0.92, "shirt", "party", :left => 70, :right => 28) + cake + line("M4 184.500H46M134 184.500H176")
  end

  # The gate of a palace, decorated for the day
  def throne_day
    door = lambda do |x, w, h|
      outer = path(arch(x, 172, w + 9, h + 7)) + path(arch(x, 172, w + 4, h + 3))
      r = w * 0.56
      cy = 172 - h + r
      rays = Array.new(9) { |i| a = Math::PI * (1.08 + i * 0.105); line("M#{n(x + (r + 1.6) * Math.cos(a))} #{n(cy + (r + 1.6) * Math.sin(a))}L#{n(x + (r + 4) * Math.cos(a))} #{n(cy + (r + 4) * Math.sin(a))}", 'stroke-width=".6"') }.join
      outer + rays + path(arch(x, 172, w, h)) + line("M#{x} #{n(172 - h)}V172")
    end
    studs = ->(x, w, top) { (0..3).flat_map { |r| [-1, 1].map { |s| path("M#{n(x + s * w * 0.25)} #{n(top + r * 9 - 3)}l2.600 3l-2.600 3l-2.600 -3Z", 'stroke-width=".6"') } }.join }
    roof = lambda do |x0, x1, y|
      path("M#{x0 - 3} #{y}L#{x0 + 3} #{y - 9}H#{x1 - 3}L#{x1 + 3} #{y}Z") + (1...((x1 - x0) / 6.0).round).map { |i| a = x0 + i * (x1 - x0) / ((x1 - x0) / 6.0).round.to_f; line("M#{n(a)} #{y}V#{y - 9}", 'stroke-width=".6"') }.join
    end
    wall = box(8, 92, 164, 80) + box(52, 68, 76, 104) + roof.call(52, 128, 68) + roof.call(8, 50, 92) + roof.call(130, 172, 92)
    stars = Array.new(5) { |i| zellige(62 + i * 14, 78, 5.8) }.join + line("M52 70.500H128M52 85.500H128") + [16, 29, 42, 138, 151, 164].map { |x| zellige(x, 101, 5) }.join + line("M8 94.500H50M8 107.500H50M130 94.500H172M130 107.500H172")
    flags = [[14, 83], [146, 83]].map { |x, y| pennant(x - 0.7, y, 34) }.join + pennant(74, 59, 30) + pennant(105, 59, 30)
    people = kid(42, 183, 0.6, "jellaba", "fez", :left => 14, :right => 150) + kid(138, 183, 0.6, "caftan", "long", :left => 150, :right => 14) + pennant(49.8, 158, 30) + %(<g transform="translate(130.200 158) scale(-1 1)">#{pennant(0, 0, 30)}</g>)
    burst(42, 26, 14) + burst(150, 26, 14) + burst(97, 14, 7, 10) + star(16, 20, 3.6) + star(122, 12, 3) + star(64, 40, 3) + star(132, 44, 3) + flags + wall + stars + door.call(90, 38, 72) + studs.call(90, 38, 134) + door.call(29, 20, 48) + door.call(151, 20, 48) + studs.call(29, 20, 142) + studs.call(151, 20, 142) +
      path("M0 172H180V190H0Z") + line("M72 172L58 190M108 172L122 190") + people + palm(8, 184, 44, 0.62) + palm(170, 184, 44, 0.62)
  end

  # The lagoon of Dakhla, between the dunes and the ocean
  def oued_eddahab
    kite = path("M96 22C112 6 146 8 158 30C146 22 116 20 96 22Z") + line("M112 12.500L114 21M128 10L129 21.600M144 15.500L143 23.500") + ""
    surfer = at(66, 106, 1, -6) { path("M-20 -1C-14 4 14 4 22 -3C14 -1 -10 0 -20 -1Z") } + kid(64, 103, 0.5, "shirt", "curly", :left => 95, :right => 130)
    sea = path("M0 84H180V146H0Z") + waves(96, 18, 3) + waves(112, 18, 3) + waves(126, 18, 3)
    flamingo = lambda do |x, y, s, flip|
      %(<g transform="translate(#{x} #{y}) scale(#{s * flip} #{s})">) + line("M-1 -16V2M4 -16V2", 'stroke-width="1.200"') + path("M-14 -21C-8 -29 4 -29 9 -24C13 -28 8 -34 9 -40C10 -46 18 -46 19 -40C19.500 -37 18 -35 17 -33.500L15 -36C15.500 -38 15.500 -40 14 -40.500C12 -41 12 -38 13 -35C15 -28 15 -20 7 -17C0 -14 -9 -16 -14 -21Z") + dot(15.6, -41.6, 0.8) + line("M-8 -21q5 4 11 0", 'stroke-width=".6"') + "</g>"
    end
    dunes = path("M0 146C24 132 60 134 90 146C120 132 152 130 180 140V190H0Z") + line("M90 146C84 154 86 162 96 168", 'stroke-width=".6"') + path("M0 172C50 160 120 176 180 164V190H0Z")
    hills = path("M0 84C20 70 44 72 60 80C84 64 112 70 130 80C148 70 166 72 180 78V84Z")
    sun(30, 32, 13) + cloud(74, 30, 0.9) + gull(60, 56, 0.6) + gull(30, 66, 0.5) + kite + hills + sea + surfer + line("M97 22L74.500 80M157 30L75.500 80", 'stroke-width=".5"') + flamingo.call(108, 128, 0.9, 1) + flamingo.call(146, 134, 0.85, -1) + flamingo.call(160, 116, 0.6, 1) + dunes +
      camel(48, 182, 0.92) + at(124, 180, 0.95) { path("M-30 0L-24 -20C-14 -27 14 -27 24 -20L30 0Z") + path("M-9 0L-6 -23.800H6L9 0Z") + line("M-24 -20C-10 -16 10 -16 24 -20M-19 0L-15 -20M19 0L15 -20M-14 -22l-4 -6M14 -22l4 -6") } + teapot(166, 185, 0.44) + fish(20, 120, 0.5) + fish(88, 119, 0.45, -1) + [[88, 186], [8, 180]].map { |x, y| path("M#{x} #{y}c2 -4 7 -4 9 0Z") }.join
  end

  # August 1953: the family listens to the news on the radio
  def revolution_day
    window = path(arch(90, 84, 46, 62)) + path(arch(90, 84, 38, 54)) + crescent(82, 48, 8, -24) + star(100, 42, 3) + star(98, 56, 2) + minaret(97, 84, 7, 15) + path("M71 84v-9h8v4h7v5Z") + box(62, 84, 56, 5, 1)
    tiles = [0, 1, 2, 3, 8, 9, 10, 11].map { |i| zellige(7.5 + i * 15, 122, 6) }.join + line("M0 113H180M0 131H180")
    radio = at(90, 139) { box(-23, -31, 46, 29, 5) + path(arch(-10, -8, 16, 18)) + line("M-17 -13h14M-17.500 -17h15M-16.500 -21h13", 'stroke-width=".6"') + box(3, -26, 15, 7, 1) + line("M6 -24v3M10 -24v3M14 -24v3", 'stroke-width=".5"') + circle(6, -11, 3) + circle(15, -11, 3) + line("M6 -14v3M15 -14v3", 'stroke-width=".6"') + line("M17 -31L23 -42") + circle(23.4, -43, 1.3) + line("M-29 -24q-4 6 0 12M-34 -28q-6 10 0 20M29 -24q4 6 0 12M34 -28q6 10 0 20") }
    table = path("M56 139H124L119 145H61Z") + path("M64 145h6l-2 22h-4ZM110 145h6v22h-4Z")
    rug = path("M6 178H174L180 190H0Z") + Array.new(11) { |i| path("M#{15 + i * 15} 180l5 4l-5 4l-5 -4Z", 'stroke-width=".6"') }.join
    frames = [[24, 52], [156, 52]].map { |x, y| box(x - 13, y - 16, 26, 32, 2) + box(x - 10, y - 13, 20, 26, 1) }.join + at(23, 63, 0.4) { palm(0, 0, 34, 0.9) } + at(156, 52, 0.9) { path("M0 9C-3 2 -12 1 -11 -5C-9 -10 -2 -8 0 -3C2 -8 9 -10 11 -5C12 1 3 2 0 9Z") }
    lantern(54, 26, 0.7, 40) + lantern(126, 26, 0.7, 40) + window + frames + tiles + rug + table + radio +
      kid(22, 180, 1.08, "jellaba", "fez", :left => 10, :right => 40, :beard => true, :look => 0.8, :calm => true) + kid(158, 180, 1.02, "caftan", "scarf", :left => 44, :right => 10, :look => -0.8, :calm => true) + kid(51, 184, 0.72, "dress", "braids", :left => 14, :right => 30, :look => 0.8, :calm => true) + kid(130, 184, 0.7, "shirt", "curly", :left => 30, :right => 14, :look => -0.8, :calm => true) + cat(90, 185, 0.8)
  end

  def youth_day
    ball = ->(x, y, r) { circle(x, y, r) + at(x, y) { path(polygon(Array.new(5) { |i| a = (-90 + i * 72) * Math::PI / 180; [r * 0.42 * Math.cos(a), r * 0.42 * Math.sin(a)] })) + Array.new(5) { |i| a = (-90 + i * 72) * Math::PI / 180; line("M#{n(r * 0.42 * Math.cos(a))} #{n(r * 0.42 * Math.sin(a))}L#{n(r * 0.8 * Math.cos(a))} #{n(r * 0.8 * Math.sin(a))}") }.join } }
    kite = at(48, 30, 1, 24) { path("M0 -17L12 0L0 20L-12 0Z") + line("M0 -17V20M-12 0H12") } + line("M40 48C34 58 46 64 41 74S48 90 48.500 101", 'stroke-width=".6"') + [[38.5, 58], [42, 70]].map { |x, y| path("M#{x} #{y}l-5 -3v6ZM#{x} #{y}l5 -3v6Z") }.join
    hills = path("M0 104C30 88 64 90 92 102C120 86 154 88 180 100V190H0Z") + path("M0 148C50 136 130 140 180 146V190H0Z")
    slide = at(140, 104) { line("M-16 0V-30M-8 0V-30M-16 -24h8M-16 -17h8M-16 -10h8M-16 -3h8") + path("M-8 -30C4 -30 8 -6 24 -3V1C4 -1 2 -24 -8 -26Z") + path("M-20 -40H-4L-12 -50Z") + line("M-18 -40V-30M-6 -40V-30M-18 -30h12") }
    easel = at(147, 178) { line("M-12 0L-3 -46M12 0L3 -46M0 -8V-46") + box(-15, -44, 30, 26, 1) + at(0, -31, 0.52) { sun(-14, -8, 6) + path("M-26 20C-14 2 -4 4 4 12C10 6 20 6 26 14V20Z") } + line("M-16 -17.500h32") }
    guitar = at(82, 158, 0.6, -62) { path("M-3 -10h6V-42h-6Z") + path("M-4 -51h8v9h-8Z") + path("M0 -14C10 -16 11 -6 8 -2C16 4 13 19 0 19S-16 4 -8 -2C-11 -6 -10 -16 0 -14Z") + circle(0, 2, 4) + line("M-1 -42V12M1 -42V12", 'stroke-width=".5"') }
    sun(150, 26, 11) + cloud(98, 24, 1) + cloud(18, 58, 0.7) + gull(112, 48, 0.6) + hills + slide + kite + kid(57, 130, 0.56, "dress", "braids", :left => 146, :right => 14) + kid(105, 128, 0.56, "shirt", "cap", :left => 60, :right => 60) + ball.call(121, 113, 4.6) +
      kid(30, 183, 0.92, "shirt", "short", :left => 50, :right => 34) + ball.call(53, 176, 8) + kid(83, 184, 0.92, "caftan", "long", :left => 62, :right => 26) + guitar + easel + kid(122, 184, 0.86, "shirt", "curly", :left => 16, :right => 96) + [[8, 160], [172, 160]].map { |x, y| line("M#{x} #{y}l-2 -5M#{x} #{y}v-7M#{x} #{y}l2.500 -5") }.join
  end
end
