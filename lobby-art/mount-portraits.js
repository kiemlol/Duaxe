// Illustration plates for the stable, in Mount0–8 order. These are character
// portraits, not skin previews. Keep the colours of the base designs even
// when a player equips a dye. The studio and 3D turntable supply that preview.
const ink = '#231b37'
const paper = '#fff8de'
const path = (fill, d, width = 0, stroke = ink) =>
  `<path d="${d}" fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ''}/>`
const contour = (fill, d, width = 4) => path(fill, d, width)
const line = (d, width = 3, stroke = ink) => path('none', d, width, stroke)
const bands = (d, width, color, pattern) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${pattern}" stroke-linecap="butt"/>`
const oval = (x, y, rx, ry, fill, w = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${ink}" stroke-width="${w}"` : ''}/>`
const disc = (x, y, r, fill, w = 0) => oval(x, y, r, r, fill, w)
const place = (x, y, scale, degrees, art) =>
  `<g transform="translate(${x} ${y}) rotate(${degrees}) scale(${scale})">${art}</g>`
const pair = art => art + `<g transform="translate(160 0) scale(-1 1)">${art}</g>`
const star = (x, y, s) => place(x,y,s,0,path('#fffacb','M0-11 3-3 9 0 3 3 0 11-3 3-9 0-3-3Z'))
function eye(x, y, s = 1, tilt = 0, iris = '#ffb22b') {
  return place(x, y, s, tilt,
    oval(0,0,10,13,ink) + oval(0,2,7,9,iris) + oval(0,-1,5,8,ink) +
    disc(-3,-5,3.4,'#fff') + disc(4,4,1.6,paper))
}

// The backgrounds bleed beyond the 4:3 safe frame. On extra-wide buttons the
// landscape continues to the edge without stretching or cropping the face.
const scenes = [
  ['#3689d9','#8ff7ff','#4282bd','#274079','fuji'],
  ['#ff7049','#ffc875','#d13746','#712754','torii'],
  ['#6454ce','#debaff','#8252cb','#582a88','forest'],
  ['#13a7ac','#9afac0','#16988c','#145364','jungle'],
  ['#ed8c37','#fff291','#e5563b','#973949','forest'],
  ['#fa5475','#ffca93','#e95262','#83355b','sea'],
  ['#cb2f50','#ffb65d','#d54e35','#722845','dunes'],
  ['#125681','#46e5e2','#1387a2','#144075','sea'],
  ['#ec61a2','#ffd5df','#f46096','#a83776','fuji'],
]
function landscape(n) {
  const [sky, glow, far, near, kind] = scenes[n]
  const id = `stable-sky-${n}`
  let art = `<defs><linearGradient id="${id}" x1="0" y1="-8" x2="0" y2="96" gradientUnits="userSpaceOnUse"><stop stop-color="${sky}"/><stop offset="1" stop-color="${glow}"/></linearGradient></defs>
    <rect x="-400" y="-200" width="960" height="480" fill="url(#${id})"/>`
  art += `<g opacity=".22">${disc(105,60,61,'#fff8cc')}</g>` + disc(105,60,53,'#ffefa0') +
    `<g opacity=".74">${path('#fffae4','M-400 17H-6L8 23H57L42 27H-400ZM580 34H168L148 40H121L111 45H580Z')}</g>`
  if (kind === 'sea') {
    art += path(far,'M-400 58Q-16 86 47 38L39 68Q112 89 167 48L157 66Q200 57 560 70V210H-400Z') +
      path(near,'M-400 81Q0 122 22 66L29 88Q105 122 170 76L162 91Q224 68 560 92V210H-400Z')
    for (const [x,y,r] of [[23,33,6],[34,22,3],[162,36,6],[147,43,3],[-19,46,7],[204,23,5]]) {
      art += `<g opacity=".42">${disc(x,y,r,'#fff')}</g>` + disc(x-1,y-2,r*.4,'#fff')
    }
  } else if (kind === 'dunes') {
    art += path(far,'M-400 72H-28L20 27 78 73 168 23 206 58 560 44V180H-400Z') +
      path('#f47949','M20 27 4 77-28 72ZM168 23 152 73 78 73Z') +
      path(near,'M-400 95Q-46 50 48 83T180 79L560 58V180H-400Z')
  } else {
    art += path(far,'M-400 62H-20L12 44 26 44 66 72 136 37 153 37 177 61 214 37 560 55V210H-400Z') +
      path(near,'M-400 81-23 59 20 82 36 79 107 91 158 65 170 72 192 60 560 90V210H-400Z')
    if (kind === 'fuji') {
      art += path('#fff9df','M-4 53 12 44H26L45 57 29 54 24 59 16 52 10 56 8 53ZM113 48 136 37H153L168 52 152 47 148 51 142 46 131 51 128 47Z')
    } else if (kind === 'torii') {
      art += path(near,'M-28 25Q14 33 50 25L43 35H32V41H42V47H32V84H25V47H1V83H-6V47H-14V41H-6V35H-19ZM1 35V41H25V35Z')
    } else {
      art += pair(path(near,'M-26 103Q-6 84 2 43Q13 61 10 76L30 51 23 80 47 67 30 102Z') +
        path(far,'M-8 87Q19 89 33 66L24 92 49 80 33 124H-8Z'))
    }
  }
  return art + star(-13,34,.95) + star(178,57,.72) + star(26,27,.65) +
    star(136,18,.64) + star(149,29,.32) + star(11,62,.86)
}

function crane() {
  return contour('#45466b','M49 116Q9 102-9 65Q54 75 86 101Z') +
    contour(ink,'M88 111Q98 22 174 14L161 30 176 27 153 46 167 44 140 66 154 64 132 82 142 81 120 104 119 127Z') +
    contour('#fcfcf5','M70 110Q106 35 160 23L136 45 154 39 127 63 144 59 117 80 132 78 106 113 132 128 52 135Z') +
    path('#9eaed4','M97 111 117 80 132 78 105 112 128 125 79 126 86 109 129 68Z') +
    line('M111 71 136 45M105 87 127 63M102 99 117 80',2.6,'#7d85a9') +
    contour('#fffef7','M34 72Q18 38 47 26Q64 19 85 27L110 19 101 32 118 31 101 43Q96 55 85 61L105 97 121 108 117 126H55L50 112Q41 82 53 76Z') +
    path('#afbde0','M101 32 118 31 100 42Q87 52 83 68L101 95 89 88 92 103 76 85 57 70Z') +
    contour('#373657','M32 51Q71 47 91 38L77 55Q68 61 75 74L96 109 80 103 84 119 64 108 60 119 43 84Q39 72 43 65Z',3.5) +
    path('#171734','M50 70 70 70 83 95 69 89 72 104 54 92Z') +
    contour('#f44444','M30 43Q31 21 50 16Q65 11 83 25L65 29 57 40Z') +
    path('#ff9873','M37 35Q43 18 66 21L54 25 48 33Z') +
    contour('#ffc238','M36 49Q47 53 48 67L4 81Z') +
    path('#ee6b26','M13 76 46 61 46 66Z') + line('M13 76 46 61',2) +
    eye(59,55,1.18,20) + line('M49 43 73 34',4.5) +
    path('#fff7d9','M79 58 95 50 87 59 98 60 84 66Z')
}

function fox() {
  const tail = contour('#ff8829','M0 7Q7-20 38-21Q57-21 68-33Q76 2 49 12Q33 18 0 7Z') +
    path('#fff8d9','M43-19Q61-21 67-28Q72-3 55 6L56-2 44 0 49-10 38-10Z') +
    path('#db3d29','M9 4Q38 10 54 3L54 7Q39 17 9 7Z')
  return place(94,62,.77,-19,tail) + place(100,83,.91,8,tail) + place(95,96,.85,34,tail) +
    contour('#e22646','M40 120 78 85Q110 98 155 79L141 99 160 100Q130 120 100 112L89 127Z') +
    path('#ff9b38','M117 97 146 86 141 93ZM125 111 148 102 137 109Z') +
    contour('#ff8927','M34 54Q30 33 36 9Q53 17 62 36L83 35Q96 19 120 11L114 54 124 70 115 69 123 81 97 99 64 108 26 94 14 77 26 78 21 64 31 65Z') +
    path('#cb3824','M104 24 114 17 109 55 119 68 109 65 112 80 85 86 67 62 85 42Z') +
    path('#ffd06a','M37 51 39 16 46 42 59 40 49 50Z') +
    path(ink,'M42 46 40 20 56 40ZM90 43 113 20 106 52Z') +
    path('#f17066','M95 44 108 30 102 48ZM44 41 44 30 50 39Z') +
    path('#fff6d7','M36 74 21 68 30 82 19 80 34 94 59 103 83 99 112 84 102 83 118 71 97 76 79 89 66 78 54 77 47 86Z') +
    path('#ffe99a','M58 39 67 37 63 45 71 45 61 57 62 49 55 49Z') +
    eye(42,68,.82,-15) + eye(83,66,1.08,13) +
    line('M31 53 50 62M73 60 99 48',5) +
    path('#bf322b','M86 80 102 72 92 81ZM43 79 34 76 41 82Z') +
    oval(58,83,9,5.8,ink) + oval(56,81,4,1.5,'#fff9d0') +
    line('M48 91Q52 95 58 90Q64 96 72 89',2.6) +
    contour('#d82640','M29 93Q58 109 104 93L103 108Q84 119 54 119L40 113Z',3) +
    path('#ff654e','M39 101 75 106 52 110Z') +
    disc(85,111,9,'#ffb92f',3) + star(85,110,.54)
}

function beetle() {
  return pair(contour('#403764','M4 122 19 83 55 98 36 108 25 97 11 123Z') +
      contour('#ef9930','M20 84 30 88 25 98 15 94Z',3)) +
    contour('#51499f','M56 116Q40 54 83 32Q129 12 146 60Q156 90 124 111L138 130Z') +
    path('#887bff','M80 39Q125 17 141 57L126 50 122 63 104 49 94 50Z') +
    path('#352c69','M134 49Q151 85 111 109L116 124 144 134 129 112Q163 90 134 49Z') +
    line('M111 35Q133 47 127 76',3.5) +
    path('#e5deff','M100 33 114 33 121 39 104 37Z') +
    contour('#393468','M34 110Q19 93 33 69Q45 50 78 47Q110 46 122 75Q135 117 76 121Z') +
    path('#6966ce','M33 79Q42 49 77 51Q109 51 116 75L95 67 84 75 71 66 53 78Z') +
    path(ink,'M30 88 55 94Q90 104 121 84Q119 117 67 119Q33 116 30 88Z') +
    contour('#ffb12e','M38 73Q20 56 29 34L50 64ZM87 63 113 27Q116 54 102 70Z') +
    path('#ffef90','M98 55 111 35 106 54ZM31 44 41 60 36 57Z') +
    eye(41,86,.86,-20) + eye(96,81,1.06,20) +
    line('M30 74 48 81M83 78 109 67',5) +
    contour('#443974','M52 83 50 61Q49 39 33 24L36 6 51 20 62 5 68 27 60 36Q80 61 77 85L65 98Z') +
    path('#8f86f9','M39 13 51 24 61 12 64 24 50 32 45 23Z') +
    path('#1c1939','M54 34 60 36Q77 56 75 82L66 95 63 67Z') +
    path('#ada6ff','M53 41 59 54 61 74 56 67Z') +
    line('M52 88 64 96 75 87',3.3,'#ffc03d') +
    pair(contour('#332653','M24 134 34 107 47 108 65 128 47 130 40 116 34 136Z')) +
    star(131,40,.7)
}

function croc() {
  return contour('#ee3b3e','M93 92 115 17 124 46 141 30 140 57 157 50 150 83Z') +
    path('#ff8540','M116 26 119 44 111 45ZM137 39 135 54 127 51ZM150 56 147 68 141 62Z') +
    contour('#118477','M65 125 77 65Q104 33 130 55Q156 75 154 126Z') +
    path('#0a4858','M113 100Q132 77 121 55L142 72 137 81 148 85 145 102 151 110 151 120 120 120Z') +
    path('#56d8a1','M125 69 132 75 126 81 121 76ZM135 90 141 95 136 101 130 95ZM117 97 124 103 118 109 111 104Z') +
    contour('#8ddc9a','M26 90 111 65 98 99Q68 124 35 113Q18 108 26 90Z') +
    contour('#772044','M24 82 112 61Q93 102 46 104Q22 105 24 82Z',3) +
    path('#f3536d','M42 101Q59 86 81 94Q65 102 42 101Z') +
    contour('#fff5d6','M34 87 39 100 48 87 58 99 64 84 75 93 78 80 88 87 90 71Z',2.6) +
    contour('#1bb698','M18 92Q8 75 24 67L39 65Q44 28 59 27L59 18 75 29 88 31 104 17 104 29Q123 44 112 67L122 69 108 76 93 73Q55 99 18 92Z') +
    path('#107970','M18 88Q49 91 78 71L106 60 114 50 111 70 100 69 91 72Q58 95 18 90Z') +
    path('#80f3ba','M16 79Q22 65 40 68L63 61 52 72 36 75 33 71 26 78Z') +
    path('#1c5766','M45 60 53 42 64 49 65 59ZM79 62 83 43 105 37 100 54Z') +
    eye(57,50,.82,-13) + eye(90,47,1.04,11) +
    line('M49 35 66 43M79 40 104 25',5.5) +
    oval(27,78,3.6,4.3,ink) + oval(47,76,4.5,4.5,ink) +
    contour('#ffd04a','M93 65 127 54 140 26 136 56 104 71Z',3) +
    path('#ffed88','M111 64 128 55 134 45 132 55Z')
}

function tanuki() {
  return contour('#ab5631','M87 126Q120 29 144 38Q180 56 126 122Z') +
    path('#402338','M122 53Q141 52 155 71L159 58Q151 41 133 43ZM99 95Q121 86 139 107L149 90Q131 70 109 78Z') +
    contour('#7e3c2a','M36 59Q10 29 35 25Q53 21 57 43L85 41Q96 13 116 27Q137 39 109 63Z') +
    oval(40,42,11,10,'#ffbe78') + oval(103,41,11,10,'#ffbe78') +
    contour('#e93243','M27 100 96 87 135 76 129 97 146 97 120 113 96 110 77 128 38 126Z') +
    path('#ff8b36','M110 98 129 83 125 94Z') +
    contour('#a4522e','M27 65Q37 33 72 35Q106 33 115 62L123 68 118 72 125 80 115 83Q105 108 65 110Q32 108 24 85L16 83 22 75 17 72Z') +
    path('#e08b49','M26 64Q34 40 64 39Q81 39 91 48L68 46 59 57 53 49Z') +
    path('#ffdfac','M25 77 39 81 57 78 69 70 86 78 105 82 119 77 112 82Q99 109 64 107Q39 104 28 86Z') +
    path('#482535','M28 70Q30 54 43 54Q56 56 61 76L44 87Q27 83 28 70ZM70 76Q82 45 101 57Q113 67 104 79L86 88Z') +
    eye(46,70,.91) + eye(87,69,1.03,7) +
    line('M41 51 51 54M80 53 91 49',3.7,'#ffe3a7') +
    oval(36,86,7,3,'#fc8560') + oval(99,85,7,3,'#fc8560') +
    oval(64,84,10,6.5,ink) + oval(62,82,4,1.7,paper) +
    line('M53 94Q58 99 64 92Q69 100 79 92',2.7) +
    contour('#59bb40','M72 38Q54 30 46 11Q65 7 82 14Q98 21 95 39L104 45 93 45Z') +
    path('#bded4c','M52 14Q76 10 88 25L68 20 75 26 61 24Z') +
    line('M63 18Q76 22 96 42',2.8,'#226743') +
    path('#842033','M38 109 64 116 98 104 85 116 59 122Z') +
    star(128,32,.79)
}

function koi() {
  return contour('#f33f43','M99 69Q117 24 165 17Q162 46 143 67Q167 72 172 98Q136 103 99 69Z') +
    path('#fff7df','M152 23 162 20 153 41 140 56 145 40 125 53ZM152 76 163 86 169 96 148 94 141 81 159 90Z') +
    line('M120 57 140 38M125 72 146 83',3,'#a7233e') +
    contour('#ef3646','M54 41 71 14 77 23 87 12 107 37Z') +
    contour('#fff9db','M19 77Q17 48 49 35Q88 19 129 54L127 79Q86 123 41 109Q22 101 19 77Z') +
    path('#d1cada','M22 88Q65 111 104 72L124 65 125 78Q79 120 40 106Z') +
    path('#fa4740','M25 56Q49 28 75 34L65 46 78 60 59 80 44 69 31 72ZM87 35 111 44 109 65 100 73 87 67 81 53ZM115 47 127 55 125 71 116 65Z') +
    path('#ff9044','M35 52Q50 36 65 37L58 44 47 45 44 53Z') +
    line('M87 46Q97 47 97 40M101 56Q109 52 104 46M90 55Q99 58 101 50',2.2,'#be2639') +
    contour('#ef3448','M88 78Q127 69 159 88Q128 111 88 87Z') +
    path('#ff9060','M105 81Q132 77 151 88L130 86 138 91 110 87Z') +
    contour('#ed3540','M62 106 92 99Q94 112 113 119L80 123Z',3) +
    line('M81 53Q94 71 76 92',3,'#c87f75') +
    eye(67,66,1.3,-5) + eye(25,67,.85) +
    line('M23 49 32 50M59 46 72 44',3.5) +
    path('#ff9476','M68 85 80 78 78 84Z') +
    line('M37 85Q13 85 9 69M47 86Q89 110 114 98',6) +
    line('M37 85Q13 85 9 69M47 86Q89 110 114 98',3.1,'#ffb625') +
    oval(40,85,11,7,'#f56764',3) + line('M36 86Q41 83 45 86',2) +
    path('#aff5ff','M-70 105 8 114 4 102 20 110 15 91 43 114 55 111 65 119 100 122 138 105 129 115 166 104 236 124H-70Z') +
    path('#fff','M-14 108 11 116 7 105 25 114 19 100 45 117 58 117 64 121 5 122ZM120 122 162 109 147 122Z')
}

function scorpion() {
  const claw = contour('#eb3540','M21 100Q-6 78 18 47L31 39 26 60 40 62 49 48Q62 77 40 97Z') +
    contour('#ffbf2e','M16 51 31 39 27 58ZM39 62 49 48 54 64Z',3) +
    path('#9a1d41','M9 73 24 88 44 79 52 66 47 86 41 94 22 98Z') +
    path('#ff8548','M14 67 19 57 25 69 19 80Z') +
    line('M29 62 31 74M14 94 40 93',3) + disc(38,81,3,'#ffd335')
  return line('M82 91Q152 39 116 20Q86 3 67 34',24) +
    line('M82 91Q152 39 116 20Q86 3 67 34',16,'#a3293b') +
    bands('M82 91Q152 39 116 20Q86 3 67 34',16,'#ffc242','5 14') +
    line('M129 42Q135 13 97 13',3,'#ff9572') +
    contour('#ca2431','M46 24Q56 11 82 15L75 37 57 43 50 32Z') +
    contour('#ffc132','M53 28 57 43 30 36Z',3.4) +
    pair(contour('#a91a37','M4 125 21 91 48 85 19 125ZM25 127 51 90 74 110 50 129Z')) +
    contour('#ed3840','M40 100Q33 64 69 48Q103 34 122 82L113 123 74 132Z') +
    path('#fe8350','M51 70Q77 39 103 60L78 57 75 73Z') +
    contour('#342442','M42 68 77 80 114 64 109 94 81 111 51 98Z') +
    path('#ffca35','M45 74 68 84 60 94 50 88ZM82 84 106 72 100 91 89 94Z') +
    path('#fffbc0','M51 79 62 85 55 86ZM92 84 102 79 97 87Z') +
    contour('#ffc235','M71 74 76 52 84 75 78 87Z',3) +
    contour('#bd283b','M53 96 76 101 97 95 96 114 83 124 71 124 60 114Z',3) +
    line('M63 106 77 111 90 105M75 104 78 121',3,'#ffb532') +
    pair(place(-7,19,1,0,claw))
}

function mech() {
  const gold = '#ffab51'
  const arm = d => line(d,17) + line(d,11,'#1b969e') +
    bands(d,11,gold,'4 7')
  const lens = (x,y) => disc(x,y,15,gold,3.5) + disc(x,y,10,'#2ee5ef',3.5) +
    disc(x-2,y-2,5.5,'#d9fffb') + disc(x-4,y-4,3,'#fff')
  return pair(arm('M63 74Q18 88 13 51') + disc(13,52,7,'#74f8ff',3) +
    arm('M66 82Q41 121 9 89') + disc(9,89,7,'#74f8ff',3) +
    arm('M75 89Q74 104 39 121')) +
    line('M106 38 127 12',9) + line('M106 38 127 12',4,gold) +
    disc(127,12,7,'#ff7d2f',3) + disc(125,10,2.8,paper) +
    oval(80,58,52,45,'#17b7bd',4) +
    path('#73f5db','M39 38Q57 9 95 18L76 23 62 40Z') +
    path('#137887','M96 18Q123 28 129 53L97 45 109 31Z') +
    line('M54 20Q80 25 106 20',4) +
    contour('#2b3952','M30 38Q80 49 130 38Q138 65 124 81Q80 98 36 81Q22 57 30 38Z') +
    line('M32 39Q80 49 128 39M36 80Q80 96 124 80',5,gold) +
    pair(lens(55,61)) +
    disc(80,79,11,gold,3) + disc(80,79,6,ink) +
    pair(arm('M65 98Q68 124 45 104L42 97') + disc(42,97,7,'#85ffff',3)) +
    star(42,33,.74) + star(138,80,.73)
}

function calf() {
  return pair(contour('#fff6e3','M48 64Q17 64 5 34Q29 28 54 44Z') +
    path('#ff8dac','M44 46Q25 35 11 37Q24 54 45 57Z') +
    contour('#804536','M42 44Q21 31 38 6Q38 26 56 29L61 41Z') +
    path('#cf8b5d','M37 14Q38 28 49 30L41 33Q35 25 37 14Z')) +
    contour('#81313b','M39 85 115 82 100 115 74 125 52 117Z') +
    line('M47 101Q75 124 108 101',4,'#ffbc2f') +
    contour('#ffb121','M63 121Q65 107 77 107Q88 108 91 121Z',3) +
    path('#ffea94','M69 120 72 111 78 110 74 120Z') +
    contour('#fffaeb','M29 73Q29 31 65 26L93 25Q129 33 130 72Q131 106 78 106Q28 106 29 73Z') +
    path('#f98fb7','M31 70Q34 39 55 35L68 38Q73 53 60 67Q49 78 31 70ZM102 30Q124 40 127 59L109 55 104 43 96 39Z') +
    path('#dbc3dc','M110 39Q126 64 113 80L97 92 103 99Q147 83 110 39Z') +
    contour('#a45532','M52 38Q46 26 61 15L64 22Q70 11 84 15L82 22Q96 15 103 25L103 37 96 34 90 43 80 35 67 44 65 37Z') +
    path('#de8a51','M55 34 61 22 61 29 77 19 71 33 65 30ZM85 30 95 24 99 31 94 28Z') +
    eye(52,63,.96,-6) + eye(102,63,.96,6) +
    line('M45 48 55 47M99 47 109 48',3.4) +
    oval(44,79,9,5.2,'#ff7394') + oval(111,79,9,5.2,'#ff7394') +
    oval(76,88,33,19,'#ffa9b1',3.5) +
    path('#ffccd1','M49 86Q55 68 90 74L77 80 66 79Z') +
    oval(64,85,3.6,4.4,'#703043') + oval(88,85,3.6,4.4,'#703043') +
    line('M70 96Q76 100 84 96',2.5) + star(142,69,.74)
}

const plates = [crane, fox, beetle, croc, tanuki, koi, scorpion, mech, calf]
export function mountPortrait(n) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"
    stroke-linecap="round" stroke-linejoin="round">${landscape(n)}${plates[n]()}</svg>`
}
