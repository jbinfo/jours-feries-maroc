# frozen_string_literal: true

# Builds the picture of the custom calendar page, in each language: real calendars of the tool in an office.
#   LC_ALL=en_US.UTF-8 bundle exec ruby scripts/calendar_picture.rb            all of them
#   LC_ALL=en_US.UTF-8 bundle exec ruby scripts/calendar_picture.rb fr         only this language
# The calendars show the first year of the tool: run it again when the year of the homepage changes.
# Files: assets/img/NAME.jpg (sharing), NAME-1100.webp, NAME-2000.webp, NAME-phone.webp. Needs Google Chrome, magick and cwebp.

require "jekyll"
require "tmpdir"

ROOT = File.expand_path("..", __dir__)
CHROME = ENV["CHROME"] || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NAMES = { "fr" => "calendrier-personnalise-maroc", "en" => "custom-calendar-morocco", "ar" => "calendrier-personnalise-maroc-ar" }.freeze
TEXTS = {
  "fr" => { riad: ["Riad Zitoune", "Maison d'hôtes à Fès"], cafe: ["Café Atlas", "Terrasse et petit déjeuner"], school: ["École Les Oliviers", "Maternelle et primaire"], table: ["Dar Zitoun", "Restaurant marocain"], lawyer: ["Cabinet Alami", "Avocat au barreau de Casablanca"],
            columns: %w[Audiences Délais Notes], logo: "Votre logo", days: "Jours fériés déjà placés", contact: "Vos coordonnées", address: "12, rue des Orangers, Casablanca", note: "Ouvert tous les jours de 7 h à 22 h" },
  "en" => { riad: ["Riad Zitoune", "Guest house in Fez"], cafe: ["Atlas Café", "Terrace and breakfast"], school: ["Olive Tree School", "Preschool and primary"], table: ["Dar Zitoun", "Moroccan restaurant"], lawyer: ["Alami Law Office", "Attorney in Casablanca"],
            columns: %w[Hearings Deadlines Notes], logo: "Your logo", days: "Public holidays already marked", contact: "Your contact details", address: "12, rue des Orangers, Casablanca", note: "Open every day from 7 am to 10 pm" },
  "ar" => { riad: ["رياض الزيتون", "دار ضيافة بفاس"], cafe: ["مقهى الأطلس", "فطور وجلسات"], school: ["مدرسة الزيتون", "تعليم أولي وابتدائي"], table: ["دار الزيتون", "مطعم مغربي"], lawyer: ["مكتب العلمي", "محام بهيئة الدار البيضاء"],
            columns: %w[الجلسات الآجال ملاحظات], logo: "شعار مقاولتك", days: "العطل الرسمية في مكانها", contact: "الهاتف والعنوان", address: "12، زنقة البرتقال، الدار البيضاء", note: "مفتوح كل يوم من 7 صباحا إلى 10 ليلا" }
}.freeze

def run(*command) = system(*command, out: File::NULL, err: File::NULL) || abort("Failed: #{command.join(" ")}")

SCENE = <<~'HTML'
  <!doctype html><html lang="LANG" dir="DIR"><meta charset="utf-8"><style>
  @font-face{font-family:"El Messiri";font-weight:700;src:url(ROOT/css/fonts/el-messiri-arabic.woff2);unicode-range:U+60C-6FF,U+FB50-FEFF}
  @font-face{font-family:"El Messiri";font-weight:700;src:url(ROOT/css/fonts/el-messiri-latin.woff2);unicode-range:U+0-FF,U+131,U+152-153,U+2000-206F,U+20AC}
  @font-face{font-family:Cairo;font-weight:200 1000;src:url(ROOT/css/fonts/cairo-arabic.woff2);unicode-range:U+60C-6FF,U+FB50-FEFF}
  @font-face{font-family:Cairo;font-weight:200 1000;src:url(ROOT/css/fonts/cairo-latin-ext.woff2);unicode-range:U+100-24F,U+1E00-1EFF}
  @font-face{font-family:Cairo;font-weight:200 1000;src:url(ROOT/css/fonts/cairo-latin.woff2);unicode-range:U+0-FF,U+131,U+152-153,U+2000-206F,U+20AC}
  body{margin:0;overflow:hidden} .scene{position:relative;width:1600px;height:840px;overflow:hidden;direction:ltr;background:linear-gradient(100deg,#f8ecd7,#eed8b4 60%,#dfc096)}
  .scene>*{position:absolute} canvas{display:block}
  .back,.front{left:0;top:0;width:100%;height:100%}
  .poster{box-shadow:0 2px 3px rgba(80,45,10,.35),0 18px 30px rgba(80,45,10,.32)}
  .poster:before{content:"";position:absolute;z-index:1;left:-9px;right:-9px;top:-9px;height:16px;border-radius:8px;background:linear-gradient(#b9814f,#7d4c27);box-shadow:0 4px 5px rgba(60,30,5,.3)}
  .string{position:absolute;left:50%;top:-44px;margin-left:-90px}
  .stand{filter:drop-shadow(0 16px 12px rgba(50,22,4,.42))}
  .stand canvas{border-radius:3px;position:relative;z-index:1}
  .stand .foot{position:absolute;left:-10px;right:-10px;bottom:-15px;height:34px;border-radius:4px;background:linear-gradient(#2d3b4b,#17212c);clip-path:polygon(3% 0,97% 0,100% 100%,0 100%)}
  .rings{position:absolute;z-index:2;left:6%;right:6%;top:-9px;height:22px;background:repeating-linear-gradient(90deg,transparent 0 9px,#7c858d 9px 11px,#dfe4e8 11px 13px,transparent 13px 22px);border-radius:8px}
  .pad{transform-origin:50% 100%;transform:perspective(1500px) rotateX(55deg);box-shadow:0 0 0 7px #2b1a10,0 26px 40px rgba(35,14,2,.6)}
  .tag{padding:9px 18px 10px;border-radius:14px;background:#17324a;color:#fff;font:700 21px/1.25 Cairo;text-align:center;box-shadow:0 5px 12px rgba(20,20,40,.3);direction:DIR;width:max-content;box-sizing:border-box}
  </style><body><div class="scene" id="scene"></div>
  <script>window.DATA=JSON_DATA;const T=TEXT_DATA,LANG='LANG',PHONE=IS_PHONE;</script>
  SCRIPTS<script>
  (async function(){
  const scene=document.getElementById('scene'),dense=devicePixelRatio,page=CalendarPage(DATA),year=DATA.years[0];
  for(const f of ['700 20px "El Messiri"','400 20px Cairo','700 20px Cairo'])await Promise.all([document.fonts.load(f,'abc é'),document.fonts.load(f,'يومية')]);
  const put=(html,style,cls)=>{const e=document.createElement('div');e.className=cls||'';e.style.cssText=style;e.innerHTML=html;scene.append(e);return e};
  const image=(inside,w,h)=>new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w*4+'" height="'+h*4+'" viewBox="0 0 '+w+' '+h+'">'+inside+'</svg>')});
  const star=(x,y,r)=>[0,45].map(t=>'<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'" transform="rotate('+t+' '+x+' '+y+')"/>').join('');
  // Invented logos, only for the picture
  const logos={
    riad:'<circle cx="50" cy="50" r="48" fill="#1f4e9e"/><circle cx="50" cy="50" r="42" fill="none" stroke="#e8c15a" stroke-width="2.5"/><path d="M28 78V48c0-8 6-10 10-14 5-5 9-9 12-15 3 6 7 10 12 15 4 4 10 6 10 14v30h-9V54c0-9-26-9-26 0v24z" fill="#fff"/><g fill="#e8c15a">'+star(50,66,5)+'</g>',
    cafe:'<circle cx="50" cy="50" r="48" fill="#5b3219"/><path d="M8 66l22-26 13 14 15-22 34 34c-6 16-22 28-42 28S14 82 8 66z" fill="#8a5631"/><path d="M58 32l9 9-6-1-4 4-5-4z" fill="#fff"/><path d="M26 54h40c0 16-6 27-15 27H41c-9 0-15-11-15-27z" fill="#fff"/><path d="M66 58c12-2 11 13-3 14" fill="none" stroke="#fff" stroke-width="4"/><path d="M38 47c-5-6 5-9 0-15M50 47c-5-6 5-9 0-15" fill="none" stroke="#f4d9a8" stroke-width="3.5" stroke-linecap="round"/>',
    school:'<path d="M50 3l42 15v30c0 26-18 42-42 49C26 90 8 74 8 48V18z" fill="#2f7a4a"/><path d="M50 10l35 12v26c0 21-15 35-35 41-20-6-35-20-35-41V22z" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M50 72V44" stroke="#fff" stroke-width="4"/><g fill="#d9edb8"><circle cx="50" cy="32" r="12"/><circle cx="37" cy="40" r="9"/><circle cx="63" cy="40" r="9"/></g><path d="M27 62c9-4 17-3 23 3 6-6 14-7 23-3v12c-9-4-17-3-23 3-6-6-14-7-23-3z" fill="#fff"/>',
    table:'<circle cx="50" cy="50" r="48" fill="#a83a1c"/><path d="M22 66h56l-6 12H28z" fill="#f3c668"/><path d="M26 62c4-18 14-24 20-34-3-5 0-10 4-10s7 5 4 10c6 10 16 16 20 34z" fill="#fff3dc"/><path d="M34 52l8-6 8 6 8-6 8 6" fill="none" stroke="#a83a1c" stroke-width="3"/>',
    lawyer:'<rect x="3" y="3" width="94" height="94" rx="14" fill="#17324a"/><path d="M50 20v56M34 80h32M24 34h52" stroke="#e8c15a" stroke-width="5" stroke-linecap="round"/><path d="M24 34l-11 24h22zM76 34L65 58h22z" fill="none" stroke="#e8c15a" stroke-width="3" stroke-linejoin="round"/><path d="M12 58h24c-2 11-22 11-24 0zM64 58h24c-2 11-22 11-24 0z" fill="#e8c15a"/>'};
  for(const k in logos)logos[k]=await image(logos[k],100,100);
  const base={color:null,lang:LANG,year:year,wide:false,format:'wall',size:'a4',columns:[],note:'',phone1:'05 22 00 00 00',phone2:'06 61 00 00 00',address:T.address,website:'www.exemple.ma',email:'',plate:true,logoSize:'l',qrCode:null,list:true,school:false,weeks:false,mawlid:false,credit:false,own:[]};
  function calendar(who,width,options,index){
    const s=Object.assign({},base,{name:T[who][0],slogan:T[who][1],logo:logos[who]},options),size=page.size(s),k=width*dense*(options.sharp||1)/size[0],c=document.createElement('canvas');
    c.width=Math.round(size[0]*k);c.height=Math.round(size[1]*k);c.style.width=width+'px';c.style.height=Math.round(width*size[1]/size[0])+'px';
    page.draw(c.getContext('2d'),k,s,index||0);return c}
  const add=(canvas,x,y,cls,extra)=>{const e=put('','left:'+x+'px;top:'+y+'px',cls);e.append(canvas);if(extra)e.insertAdjacentHTML('beforeend',extra);return e};
  const W=PHONE?900:1600,H=PHONE?1000:840,DESK=PHONE?742:606;
  scene.style.width=W+'px';scene.style.height=H+'px';
  // Wall with the light of a window, band of zellige, desk
  const tile=48,row=DESK-tile;let zellige='';
  for(let x=0;x<W;x+=tile)zellige+='<g transform="translate('+x+' '+row+')"><rect width="48" height="48" fill="#fbf4e4"/><path d="M0 0h13l-13 13zM48 0v13l-13-13zM0 48V35l13 13zM48 48H35l13-13z" fill="#1f7a6a"/><g fill="#1f4e9e">'+star(24,24,13)+'</g><g fill="#fbf4e4">'+star(24,24,6.5)+'</g><g fill="#c9912c">'+star(24,24,3)+'</g><path d="M24 0l5 5-5 5-5-5zM24 38l5 5-5 5-5-5zM0 24l5-5 5 5-5 5zM38 24l5-5 5 5-5 5z" fill="#c9912c"/></g>';
  let grain='';for(let i=0;i<26;i++){const y=DESK+16+Math.pow(i/26,1.5)*(H-DESK),b=((i*37)%19)-9;grain+='<path d="M0 '+y+'C'+W*.25+' '+(y+b)+' '+W*.6+' '+(y-b)+' '+W+' '+(y+b/2)+'" stroke="rgba(60,25,5,'+(.10+(i%4)*.05)+')" stroke-width="'+(1+i%3)+'" fill="none"/>'}
  const arch=(x,w,h)=>'<path d="M'+x+' '+h+'V'+h*.42+'C'+x+' '+h*.2+' '+(x+w*.3)+' '+h*.16+' '+(x+w/2)+' 0C'+(x+w*.7)+' '+h*.16+' '+(x+w)+' '+h*.2+' '+(x+w)+' '+h*.42+'V'+h+'z"/>';
  put('<svg width="'+W+'" height="'+H+'"><defs><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d4a25"/><stop offset=".12" stop-color="#a56a3a"/><stop offset="1" stop-color="#8a5229"/></linearGradient><filter id="soft"><feGaussianBlur stdDeviation="7"/></filter></defs>'+
    '<g fill="#fffaf0" opacity=".55" filter="url(#soft)" transform="translate('+(PHONE?330:470)+' -20) skewX(-16)">'+arch(0,210,560)+arch(250,210,560)+'</g>'+zellige+'<rect y="'+(row-7)+'" width="'+W+'" height="7" fill="#17324a"/><rect y="'+row+'" width="'+W+'" height="'+tile+'" fill="url(#shade)"/>'+
    '<rect y="'+DESK+'" width="'+W+'" height="'+(H-DESK)+'" fill="url(#wood)"/>'+grain+'<rect y="'+DESK+'" width="'+W+'" height="5" fill="#c98d56"/><rect y="'+(DESK-9)+'" width="'+W+'" height="9" fill="rgba(50,25,5,.22)"/></svg>','','back');
  const wall=[['zellige','riad'],['cafe','cafe'],['primary','school']];
  const spots=PHONE?[[-150,124,350],[205,66,490],[700,124,350]]:[[78,72,322],[614,46,372],[1200,72,322]];
  [0,2,1].forEach(i=>add(calendar(wall[i][1],spots[i][2],{design:wall[i][0],note:i===1?T.note:'',plate:i===2}),spots[i][0],spots[i][1],'poster','<svg class="string" width="180" height="42"><path d="M10 38L90 7l80 31" fill="none" stroke="#7d5a37" stroke-width="2.5"/><circle cx="90" cy="7" r="5" fill="#5c4630"/></svg>'));
  if(!PHONE){const pad=calendar('lawyer',660,{design:'lawyer',format:'desk',size:'a2',wide:true,columns:T.columns,sharp:1.6});add(pad,470,840-12-parseInt(pad.style.height),'pad')}
  const stand=calendar('table',PHONE?430:352,{design:'moroccan',format:'stand',size:'a5',wide:true,plate:false},4);
  add(stand,PHONE?34:62,PHONE?655:552,'stand','<div class="foot"></div><div class="rings"></div>');
  // Mint tea, teapot and a pot of basil
  const glass=(x,y,z)=>'<g transform="translate('+x+' '+y+') scale('+z+')"><ellipse cx="34" cy="85" rx="32" ry="6" fill="rgba(40,15,0,.35)"/><g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"><path d="M25 18c-5-5 5-9 0-15"/><path d="M36 15c-5-5 5-9 0-15"/></g><path d="M13 27h38l-3.4 17c-.7 3.4-.7 6.6 0 10l2.6 20c.3 5-1.3 8-3.7 8H17.500c-2.400 0-4-3-3.700-8l2.600-20c.7-3.400.7-6.600 0-10z" fill="#fff" fill-opacity=".45"/><path d="M14.600 35h34.800l-1.800 9c-.7 3.400-.7 6.600 0 10l2.600 20c.3 4-1.300 6-3.700 6H17.500c-2.400 0-4-2-3.700-6l2.600-20c.7-3.400.7-6.600 0-10z" fill="#c8821e"/><path d="M28 44c0-6 5-9 11-8 0 6-4 10-11 8zM26 47c-5 1-9-1-10-6 5-1 9 1 10 6z" fill="#3f9a57"/><path d="M13.500 28h37l-.7 3.500H14.200zM17 58h31l.6 3.500H16.400z" fill="#e8b93a"/><path d="M19 34l-1 10c1 4 1 7 0 11l-2 18" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/></g>';
  const teapot=(x,y,z)=>'<g transform="translate('+x+' '+y+') scale('+z+')"><ellipse cx="52" cy="100" rx="46" ry="7" fill="rgba(40,15,0,.35)"/><path d="M76 48c20-6 26 10 14 26-5 7-11 9-18 9" fill="none" stroke="#98a4ad" stroke-width="7"/><path d="M26 62L4 40l7-7 20 14z" fill="#aab5bd"/><path d="M27 44h50c8 16 6 42-8 53H35c-14-11-16-37-8-53z" fill="#d3dade"/><path d="M27 44h16c-7 16-7 38 2 53H35c-14-11-16-37-8-53z" fill="#eef2f4"/><path d="M66 44h11c8 16 6 42-8 53H60c10-14 12-36 6-53z" fill="#aab5bd"/><path d="M30 44c3-17 41-17 44 0z" fill="#bcc6cc"/><path d="M52 14l5 9-5 9-5-9z" fill="#8d99a2"/><path d="M27 44h50v4H27z" fill="#8d99a2"/><g fill="none" stroke="#8d99a2" stroke-width="2"><path d="M52 54l13 16-13 16-13-16z"/><path d="M52 62l6.500 8-6.500 8-6.500-8z"/></g><path d="M34 97h36l4 6H30z" fill="#8d99a2"/></g>';
  const basil=(x,y,z)=>{let l='';[[-26,-8],[24,-10],[0,-30],[-15,-26],[16,-28],[-34,-24],[33,-26],[-6,-12],[9,-13],[-22,-42],[21,-44],[0,-50]].forEach((p,i)=>{l+='<ellipse cx="'+(50+p[0])+'" cy="'+(44+p[1])+'" rx="13" ry="17" fill="'+['#3f8f43','#5bab52','#4d9d49'][i%3]+'" transform="rotate('+p[0]+' '+(50+p[0])+' '+(44+p[1])+')"/>'});return '<g transform="translate('+x+' '+y+') scale('+z+')"><ellipse cx="50" cy="108" rx="34" ry="6" fill="rgba(40,15,0,.35)"/>'+l+'<path d="M20 48h60l-8 60H28z" fill="#1f6fae"/><path d="M16 44h68v13H16z" fill="#2c86c9"/><path d="M24 78l6-9 6 9 6-9 6 9 6-9 6 9 6-9 6 9 4-6" fill="none" stroke="#fbf4e4" stroke-width="3"/></g>'};
  put('<svg width="'+W+'" height="'+H+'">'+(PHONE?basil(766,690,1.5)+teapot(500,780,1.55)+glass(690,822,1.6):basil(1432,548,1.55)+teapot(1172,582,1.85)+glass(1362,666,1.6))+'</svg>','','front');
  // What can be changed: labels and arrows
  // In Arabic the logo is on the right, and the last days of May touch the right edge as those of August do in French
  const RTL=LANG==='ar',spot=spots[1],at=(x,y)=>[spot[0]+spot[2]*x,spot[1]+spot[2]*y],mirror=x=>RTL?1-x:x;
  const logo=at(mirror(.045),.125),days=at(.978,RTL?.757:.73),contact=at(PHONE?.985:.012,1.385);
  const labels=PHONE?[[T.logo,RTL?W-190:20,20,[RTL?W-150:150,RTL?70:70,...logo],RTL?172:0],[T.days,W-186,395,[W-180,440,...days],174],[T.contact,W-206,590,[W-120,640,...contact],192]]
    :[[T.logo,RTL?1014:428,52,[RTL?1060:540,98,...logo],RTL?172:160],[T.days,1012,RTL?270:246,[1020,RTL?320:300,...days],176],[T.contact,418,470,[510,515,...contact],180]];
  let arrows='';labels.forEach(l=>{const a=l[3];if(a[2])arrows+='<path d="M'+a[0]+' '+a[1]+'Q'+(a[0]+(a[2]-a[0])*.15)+' '+(a[1]+(a[3]-a[1])*.75+14)+' '+a[2]+' '+a[3]+'" fill="none" stroke="#17324a" stroke-width="4" stroke-linecap="round" marker-end="url(#dot)"/>'});
  put('<svg width="'+W+'" height="'+H+'"><defs><marker id="dot" markerWidth="6" markerHeight="6" refX="3" refY="3"><circle cx="3" cy="3" r="2" fill="#17324a" stroke="#fff" stroke-width=".8"/></marker></defs>'+arrows+'</svg>','','front');
  labels.forEach(l=>{const e=put('','left:'+l[1]+'px;top:'+l[2]+'px'+(l[4]?';width:'+l[4]+'px':''),'tag');e.textContent=l[0]});
  document.title='ready';
  })().catch(e=>{document.title='failed';document.body.textContent=e.stack});
  </script></body></html>
HTML

site = Jekyll::Site.new(Jekyll.configuration("quiet" => true, "source" => ROOT))
site.reset
site.read
scripts = %w[calendar-designs calendar-amazigh calendar-food calendar-trades calendar-school calendar-page].map { |name| %(<script src="file://#{ROOT}/js/#{name}.js"></script>) }.join
Dir.mktmpdir do |folder|
  (ARGV.empty? ? NAMES.keys : ARGV).each do |lang|
    file = File.join(ROOT, "assets/img", NAMES.fetch(lang))
    shot = lambda do |phone, width, height, density|
      values = { "LANG" => lang, "DIR" => lang == "ar" ? "rtl" : "ltr", "ROOT" => "file://#{ROOT}", "JSON_DATA" => site.data["calendar_tool"][lang]["json"], "TEXT_DATA" => JSON.generate(TEXTS[lang]), "IS_PHONE" => phone.to_s, "SCRIPTS" => scripts }
      page = File.join(folder, "#{lang}-#{phone}.html")
      File.write(page, SCENE.gsub(/JSON_DATA|TEXT_DATA|IS_PHONE|SCRIPTS|LANG|DIR|ROOT/) { |name| values[name] })
      picture = File.join(folder, "#{lang}-#{phone}.png")
      run(CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--user-data-dir=#{folder}/chrome", "--virtual-time-budget=20000", "--window-size=#{width},#{height}", "--force-device-scale-factor=#{density}", "--screenshot=#{picture}", "file://#{page}")
      picture
    end
    wide = shot.call(false, 1600, 840, 1.25)
    phone = shot.call(true, 900, 1000, 1.2)
    run("magick", wide, "-resize", "1600x", "-quality", "84", "-strip", "#{file}.jpg")
    run("cwebp", "-quiet", "-q", "80", "-m", "6", "-sharp_yuv", wide, "-o", "#{file}-2000.webp")
    run("cwebp", "-quiet", "-q", "82", "-m", "6", "-sharp_yuv", "-resize", "1100", "0", wide, "-o", "#{file}-1100.webp")
    run("cwebp", "-quiet", "-q", "80", "-m", "6", "-sharp_yuv", phone, "-o", "#{file}-phone.webp")
    puts "#{lang}: #{Dir["#{file}{.jpg,-*.webp}"].reject { |path| lang == "fr" && path.include?("-ar") }.map { |path| "#{File.basename(path)} #{File.size(path) / 1024} KB" }.join(", ")}"
  end
end
