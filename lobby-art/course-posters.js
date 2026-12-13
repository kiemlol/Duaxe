// Original vector destination cards. A single inline symbol set supplies both
// the big poster and every thumbnail, including in the offline game.
const repeat = (count,draw) => Array.from({length:count},(_,i)=>draw(i)).join('')
const use = (id,x,y,s=1,r=0) => `<use href="#r9-${id}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`
function paint(id, a, b, c) {
  return `<linearGradient id="r9-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".63" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
}
function sky(id,x,y,r) {
  return `<rect width="720" height="420" fill="url(#r9-${id})"/>
    <g fill="#fffabf"><circle cx="${x}" cy="${y}" r="${r*1.38}" opacity=".2"/><circle cx="${x}" cy="${y}" r="${r*1.14}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}"/></g>
    ${use('cloud',-10,104,1.05)}${use('cloud',128,130,.52)}${use('cloud',486,86,.8)}${use('cloud',388,153,.47)}
    ${use('birds',184,84,.85)}${use('birds',465,100,.55)}`
}
const shared = `
  ${paint('sea','#26bfc2','#14799c','#163473')}
  ${paint('gold','#fff68a','#ffb103','#e05a21')}
  ${paint('red','#ffa04f','#f04444','#a21f46')}
  ${paint('fuji','#079ddb','#96f7fc','#ffd47f')}
  ${paint('han','#3871e4','#ef86a8','#ffe485')}
  ${paint('rex','#bf4161','#ff9860','#ffe65a')}
  ${paint('port','#0179bf','#43dbe3','#fdf183')}
  ${paint('nile','#1a72b2','#fec275','#fd6b35')}
  <g id="r9-cloud" fill="#fffee2" opacity=".83">
    <path d="M0 0h36l17-11 18 1q18-29 49-12 16-4 31 10l62 5 44 7Z"/>
    <path d="M62 8h119l-31 5-101-1ZM181-20l44-5 12 4Z"/>
  </g>
  <g id="r9-birds" fill="#222341"><path d="M0 3q10-4 17 3Q26-4 39-2 26 0 18 12 11 6 0 3M36 17q7-2 10 2 7-8 16-6-10 2-16 10Z"/></g>
  <path id="r9-spark" d="M0-17 3-4 14 0 3 3 0 17-3 3-14 0-3-4Z" fill="#fffcd8"/>
  <g id="r9-water">
    <path d="M0 0h720v190H0Z" fill="url(#r9-sea)"/>
    ${repeat(46,i=>`<path d="M${i*113%700} ${i*29%132}l${16+i%6*9} 1-22 ${1+i%4}Z" fill="#b5fffa" opacity=".${2+i%6}"/>`)}
    <path d="M12 29h188l-50 4-51-1ZM334 9h189l-74 6-53-3ZM275 42l142-3-91 9Z" fill="#fff7be"/>
  </g>
  <g id="r9-palm">
    <path d="M6 184 Q35 75 0 0 Q54 53 33 187Z" fill="#653248" stroke="#181833" stroke-width="5"/>
    <path d="M7 12q32 65 7 170l11-2 6-32-10-7 11-3 2-33-9-7 9-2Q31 41 7 12" fill="#a9563c"/>
    ${repeat(6,i=>`<g transform="rotate(${i*55-145})"><path d="M0 0Q29-83 109-15L80-20 59-32 64-20 38-18 20-10 18-15Z" fill="${i%2?'#067366':'#11a86a'}" stroke="#123450" stroke-width="4"/><path d="M1 0Q35-60 105-17 46-53 1 0" fill="#afe942"/></g>`)}
  </g>
  <g id="r9-bloom">
    ${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0Q-20-27-4-28L0-23 4-28Q20-27 0 0" fill="#ffe6e5" stroke="#fa8fba" stroke-width="1.4"/>`)}
    <circle r="6" fill="#ffbd53"/>
  </g>
  <g id="r9-canopy">
    <path d="M-120 40Q-138-19-79-34-51-83 10-47 83-74 91-12 140-7 118 34L60 53 20 42-53 63Z" fill="#d83c88" stroke="#692b60" stroke-width="4"/>
    <path d="M-121 11q-6-38 46-45Q-43-82 6-46q68-28 86 36l26 15-46 18-18-6L8 34-10 17-27 30-61 19-81 32Z" fill="#ff8cbc"/>
    ${repeat(12,i=>use('bloom',-94+i*55%179,-34+i*31%62,.23+i%3*.15,i*72))}
  </g>
`
const japan = `
  ${sky('fuji',219,137,76)}
  <path fill="#557abe" d="M-1 243 156 188 276 117 322 51 383 51 455 130 552 188 720 249V300H0Z"/>
  <path fill="#263a89" d="M351 64l31-12 73 78 121 71-70-11-101-59 28 36-62-46 1 49-24-50-37 90 26-91-36 34Z"/>
  <path fill="#fffef1" d="M222 150l54-35 45-65 17 6 13-8 33 3 77 85-72-42 12 29-35-29-2 10-16-16-25 36 6-27-47 48 14-31Z"/>
  <path fill="#2b8597" d="M0 174 135 210 213 166 329 223 411 197 468 201 582 155 720 182V385H0Z"/>
  <path fill="#254262" d="M0 171h131l44 76 99 14 158-10 52-14 46-58 190-4v245H0Z"/>
  <path fill="#59daff" d="M94 172h42l30 66-7 182H81l34-186ZM533 180h61l-11 64 24 176h-96l5-181Z"/>
  <path fill="#ecffff" d="M100 172h13l16 66-28 182h-7l25-187ZM533 180h20l-17 67 6 157-19-172Z"/>
  <path fill="#d5644a" stroke="#49233a" stroke-width="5" d="M297 245h121l186 175H102Z"/>
  ${repeat(10,i=>`<path d="M${296-i*i*1.87} ${245+i*i*1.82}h${123+i*i*3.75}" stroke="#743544" stroke-width="3"/>`)}
  <g fill="url(#r9-red)" stroke="#381d42" stroke-width="5">
    <path d="M253 115h29l-7 167h-38ZM442 115h27l18 167h-39Z"/>
    <path d="M219 161h285v17H219ZM196 99q165 40 327 0l-23 32q-140 23-284 0Z"/>
    <path d="M185 91q175 28 351 0l-10 15q-183 34-334 0Z" fill="#273255"/>
    <path d="M343 121h33v57h-33Z" fill="#263058" stroke="#ffcb53"/>
    <path d="M334 221q11-3 11-19 13-24 28 0 0 16 11 19Z" fill="url(#r9-gold)"/>
    <path d="M359 180v12M353 226h12"/>
  </g>
  ${use('canopy',102,154,1.1)}${use('canopy',610,157,1.1)}${use('canopy',15,86,1.3)}${use('canopy',681,54,1.45)}
  ${repeat(26,i=>use('bloom',i*113%720,126+i*37%200,.1+i%4*.04,i*37))}
`
const egypt = `
  ${sky('nile',308,138,87)}
  <path fill="#d77041" d="M0 271 151 70 370 279 503 103 720 253v167H0Z"/>
  <path fill="#ffd56a" d="M0 271 151 70 119 249ZM371 258 503 103 467 252Z"/>
  <path fill="#ac503f" d="M150 70 313 225 169 159ZM503 103 686 231 550 177Z"/>
  <path fill="#ffeb80" d="M0 225q161-31 228 18 93 30 186-1 112-61 306-5v183H0Z"/>
  <path fill="#e28233" d="M0 238q192-38 346 43l-178-25 68 45-236 67ZM720 254q-127-56-349 41l349-15Z"/>
  ${repeat(2,i=>`<g transform="translate(${i?720:0} 0) scale(${i?-1:1} 1)">
    <path fill="#eead57" stroke="#46294a" stroke-width="6" d="M17 119h89l34 210H3Z"/>
    <path fill="#134569" stroke="#402b4c" stroke-width="4" d="M9 90h117l-10 30H18ZM41 122h45l12 131H36Z"/>
    <circle cx="64" cy="164" r="16" fill="none" stroke="#ffd153" stroke-width="7"/>
    <path d="M64 178v50m-22-38h44" stroke="#ffd153" stroke-width="7"/>
    ${use('palm',181,231,.53,7)}
  </g>`)}
  <g stroke="#251b35" stroke-linejoin="round" stroke-width="5">
    <path fill="#182448" d="M155 337q29-73 139-106l13-58h127l17 58q93 22 119 106Z"/>
    <path fill="#147e92" stroke="#ffc251" stroke-width="9" d="m239 235 83-28 94-3 73 32-120 90Z"/>
    <path fill="#252035" stroke="#ffba43" stroke-width="7" d="m267 226 66-21h69l59 21-93 73Z"/>
    <path fill="url(#r9-gold)" d="m367 251 24 20-24 39-24-39Z"/>
    <path fill="#193451" d="M292 121q69-73 157-5l24 122-63-18-110 9-49 15Z"/>
    <path fill="#ffbd41" d="M277 151h188l4 19H273Zm-5 40h194l4 18H264Z"/>
    <path fill="#222038" d="m295 163 11-39-9-102q28 19 48 74l44-10q12-43 61-76l-19 118-13 57-41 62-54-5Z"/>
    <path fill="#435071" stroke="none" d="m343 96 51-8 29-40-21 65-42 54-16 55-26-69Z"/>
    <path fill="#f38e57" d="m307 52 26 48-15 9Zm105 41 24-54-12 65Z"/>
    <path fill="#faac24" d="M301 110q49-20 134-18l-4 25q-70-2-127 14Z"/>
    <path fill="#00eae9" d="m351 79 20 28-20 26-19-23Z"/>
    <path fill="#232037" d="m332 166 24-1 26 53-9 28-53-1-16-28Z"/>
    <path fill="#fff575" stroke="#ffac29" stroke-width="4" d="m309 146 22 8-9 7Zm56 7 41-15-16 19Z"/>
    <path fill="#080d23" d="m317 213 43-2-18 20Z"/>
  </g>
  ${use('spark',391,142,.8)}${use('spark',429,90,.52)}
`
const pirate = `
  ${sky('port',251,127,77)}
  <path fill="#1b80a3" d="M0 86 50 128 107 69 205 170 314 188 461 219 603 130 618 144 681 61 720 90V271H0Z"/>
  <path fill="#18486c" d="M0 81 94 180 236 218 383 210 523 223 666 149 720 111V305H0Z"/>
  ${use('water',0,235)}
  <g transform="translate(174 60) rotate(-8)" stroke="#241833" stroke-width="5" stroke-linejoin="round">
    <path fill="#934439" d="m-131 135 69 19 103-4 54-30-27 56-157 13Z"/>
    <path d="M-111 156h181M-36 179V-14M37 176V22"/>
    <path fill="#fff5cf" d="M-83 48q-6 49-40 85 75-13 125 3-26-31 3-89ZM9 66q-5 38-1 64 39-10 68-9-17-18-6-57Z"/>
    <path fill="#e5384d" d="m-34 13 64 9-65 15Z"/>
    <path fill="#232339" d="M-34 0q-32-22-73-14l9 35 64 10Z"/>
    <path fill="#ffefa1" d="M-58 15q16-20-11-20-26 6-10 18l3 9h18Z"/>
    <circle cx="-73" cy="6" r="2"/><circle cx="-62" cy="6" r="2"/>
  </g>
  <g fill="none" stroke-linecap="round">
    ${['M340 277C217 277 304 127 241 144Q206 146 229 184','M462 265C595 253 457 45 586 90Q623 114 587 130','M492 290C632 304 541 166 648 180'].map(d=>`
      <path d="${d}" stroke="#251844" stroke-width="46"/><path d="${d}" stroke="#853bb3" stroke-width="37"/><path d="${d}" stroke="#f18fc3" stroke-width="12" stroke-dasharray="3 20"/>`).join('')}
  </g>
  <g stroke="#221943" stroke-width="6" stroke-linejoin="round">
    <path fill="#6a269a" d="M282 181Q243 62 367 51q164-8 151 116l-19 59q-52 46-20 74H284l22-47Z"/>
    <path fill="#ad56ce" stroke="none" d="M298 147q-37-87 91-87 111 2 118 89l-52-34-6 16-49-37-27 26-32-11Z"/>
    <path fill="#ffe85b" d="M299 141q60 9 71 37-56 49-71-37Zm167-14-15 43q-36 49-60 7Z"/>
    <path fill="#fff" d="m288 125 84 39-21-28Zm106 35 81-54-17 31Z"/>
    <ellipse cx="343" cy="173" rx="6" ry="10"/><ellipse cx="416" cy="173" rx="6" ry="10"/>
    <path fill="#361b45" d="m376 186 23 24-26 30-18-30Z"/>
    <path fill="#e883d1" d="M400 246c-66 94-222-39-256 24-10 22 33 35 49 10 31 16 91 48 146 40M374 262c129-120 144 167 255 12-63 159-167 19-197 8"/>
  </g>
  <path fill="#d0fff8" d="m72 300 137 8-28-38 90 24-36-35 113 57-22-44 96 36 99-44-17 36 164-66-72 72 124 2v55H0Z"/>
  ${use('palm',34,97,1.24,24)}${use('palm',710,211,.78,-20)}
`
const dino = `
  ${sky('rex',185,124,65)}
  <path fill="#833854" d="M0 258 161 165 222 91 286 88 318 155 435 238 628 153 720 204V420H0Z"/>
  <path fill="#ff4a29" d="m108 217 55-49 58-81 65 0 46 90-44-33 38 60-60-63-19-14-27 45 6-42Z"/>
  <path fill="#ffda45" d="m194 162 40-68-24-60 27 26 16-59 7 52 34-31-17 70 21 66-33-51-13 16-7-18Z"/>
  ${repeat(23,i=>`<path transform="translate(${108+i*41%226} ${12+i*17%89}) rotate(${i*36})" d="M-3-6 4 0 3 10-3 0Z" fill="#ffed67"/>`)}
  <path fill="#164556" d="M0 163 68 156 160 247 224 204 348 285 502 221 532 245 647 158 720 183V420H0Z"/>
  ${use('palm',81,158,1.04,6)}${use('palm',655,133,1.16,-8)}
  <g stroke="#331e39" stroke-width="6" stroke-linejoin="round">
    <path fill="#98364a" d="M649 406 441 385 453 230 540 161 552 188 580 184 586 219 606 224 602 254 631 270 622 291 649 314 633 341 673 368Z"/>
    <path fill="url(#r9-red)" d="m495 402-80-108 56-162 59 20q26 87 122 266"/>
    <path fill="#38162c" d="m251 178 169-45q87 55 44 162l-121 37-7-38 50-41-27-43Z"/>
    <path fill="#f55766" d="M346 300q48-77 104-49l-6 35Z"/>
    ${repeat(7,i=>`<path d="M${292+i*21} ${183-i*4}l10 ${48-i%2*15} 16 -${58-i%2*15}Z" fill="#fff6c6" stroke-width="3"/>`)}
    ${repeat(6,i=>`<path d="M${337+i*19} ${306-i*4}l3 -${37-i%2*9} 18 ${33-i%2*9}Z" fill="#fff6c6" stroke-width="3"/>`)}
    <path fill="#ff9f49" d="m323 297 102-20 39-57 32 29-74 88-66 8-21-9Z"/>
    <path fill="#ff7039" d="m251 189-11-49 23-36 78-9 49-47 93 6 67 50 2 88-35 77-48-16-3-51-43-33-86 29-59 6Z"/>
    <path fill="#ae3640" stroke="none" d="m270 141 79-24 17 25 33 12 62-17 36 28 44-32 7 49-40 75-34-11-4-53-42-33-124 31-53-7Z"/>
    <path fill="#ffcd52" stroke="none" d="m246 137 20-28 77-9 50-46 54 1-65 30-20 28-72 12Z"/>
    <path fill="#ffec46" d="m383 115 84-27-22 51q-55 22-62-24Z"/>
    <ellipse cx="414" cy="124" rx="5" ry="14" fill="#201731"/>
    <path fill="#c83440" d="m359 98 118-34 1 26-101 26Z"/>
    <path fill="#1f1832" d="m268 145 31-12-11 17-18 6Z"/>
    <path fill="#f24934" stroke="none" d="m503 87 26 17-31 42Zm-7 88 28-5-17 28ZM476 141l22 17-22 6Z"/>
    <path fill="#ffcc74" stroke="none" d="m329 304 69-12-36 9-15 25ZM447 332l49-49-26 73 13 55h-26Z"/>
  </g>
  ${use('spark',402,122,.39)}
  <path fill="#0c706a" stroke="#1e2d42" stroke-width="5" d="M0 420V231l71 94-17-66 105 83-2-59 132 137ZM720 420V211l-61 97 12-39-85 77v-51l-78 125Z"/>
`
const danang = `
  ${sky('han',262,128,73)}
  <path fill="#5966a2" d="M0 151 91 123 183 168 279 207 429 173 510 105 609 125 720 162V311H0Z"/>
  ${repeat(37,i=>`<g transform="translate(${i*20} ${155+i*53%76})"><rect width="26" height="120" fill="${['#17396a','#435080','#3f4270'][i%3]}"/><path d="M2 3h14M3 14h8M8 24h12M4 37h7M9 49h4" stroke="#ffe090" stroke-width="4"/></g>`)}
  <path d="M122 276q-26-83 5-182 36 55 20 182Z" fill="#314369" stroke="#fb9e71" stroke-width="4"/>
  ${use('water',0,259)}
  ${[[169,81,57],[487,80,43]].map(([x,y,r])=>`<g transform="translate(${x} ${y})">${repeat(18,i=>`<path transform="rotate(${i*20})" d="M0 ${r*.3}v${r*.48}m0 5v4" stroke="${i%2?'#ffe66c':'#fffad6'}" stroke-width="${i%2?3:2}" stroke-linecap="round"/>`)}</g>`).join('')}
  <g stroke="#1d2344" stroke-width="5" stroke-linejoin="round">
    <path fill="#333668" d="m-10 238 740-14v33L-10 281Z"/>
    <path stroke="#ffd794" stroke-width="7" d="m-10 250 740-14M-10 271l740-21"/>
    <path fill="#5b6384" d="m12 274 73-2-20 20-1 41-34 2v-43Zm215-10 69-3-21 20v35h-33l2-34Zm242-8 65-3-20 21v36h-30v-34Zm197-4 59-4-19 22v28h-26v-27Z"/>
    <path d="M-12 229q136-140 264 3 111-156 247-5 110-145 239-16" stroke="#41213c" stroke-width="29" fill="none"/>
    <path d="M-12 229q136-140 264 3 111-156 247-5 110-145 239-16" stroke="#ffb920" stroke-width="21" fill="none"/>
    <path d="M-12 224q136-140 264 3 111-156 247-5 110-145 239-16" stroke="#fff181" stroke-width="5" fill="none"/>
    ${repeat(18,i=>`<path d="M${i*42} 235v-${18+Math.round(47*Math.abs(Math.sin(i*Math.PI/6)))}" stroke="#ffcd53" stroke-width="3"/>`)}
    <path fill="url(#r9-gold)" d="m524 220-57-14-54-42 33-45 49 4-30-21 57-15-64-9-31 10 30-45-70 40 14-44-53 45-32 12-14 17-48-7-14-20-17 26 14 61 71 13 34-8 38 32 25 4 63 30Z"/>
    <path fill="#eb6a24" d="m232 148 40 36 68-8 29 20-17 19-66 4-31-9-28-24 85 1-20-20Z"/>
    <path fill="#302349" d="m244 166 92-10 20 27-96 6Z"/>
    <path fill="#fff4cd" d="m252 164 10 28 14-33 11 18 13-28Z"/>
    <path fill="#113774" d="m313 127 84-32-22 43-42 5Z"/>
    <path fill="#30def4" stroke="none" d="m334 130 44-21-13 22Z"/>
    <path fill="#b95124" d="m248 122 27 8-15 10Zm134 29 54-16-35 35Z"/>
    <path stroke="#fff78e" d="m256 105 16 15 39-1 35-24 37-7M433 185l47 31"/>
    <path d="M234 161q-112-33-167 22 99-30 167-22Z" fill="#fff893" stroke="#fd8153" stroke-width="3"/>
    <path d="m231 188-104 18 40 14Z" fill="#ffb31d" stroke="none"/>
  </g>
  ${use('spark',347,124,.6)}${use('spark',409,86,.73)}${use('spark',191,150,.41)}
  ${use('palm',15,144,1.19,22)}${use('palm',710,202,.96,-21)}
`
export const coursePosters = shared + Object.entries({japan,egypt,pirate,dino,danang})
  .map(([id,body])=>`<g id="r9-art-${id}">${body}</g>`).join('')
