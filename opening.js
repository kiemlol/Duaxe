import * as T from 'three'
import {
  camera,
  sky,
  scene,
  frame,
  updateWorld,
  rideHeight,
  egypt,
  courseId,
  danangSeaArt,
  valley,
  wrap,
} from './world.js'
import { note } from './audio.js'
import { danangCoastShot } from './danang-coast-v4.js'
import { dinoRexShot } from './dino-art.js'
export const animalNames = [
  'Hạc đỉnh đỏ',
  'Cáo ba đuôi',
  'Bọ cánh cứng',
  'Cá sấu',
  'Tanuki',
  'Cá koi',
  'Bò cạp',
  'Bạch tuộc máy',
  'Bò đốm hồng',
]
import { courses } from './courses.js'
export const course = () => courses[courseId].name
const $ = (id) => document.getElementById(id),
  { sin, cos, PI } = Math
export function wipe() {
  const el = $('iris')
  el.getAnimations().forEach((a) => a.cancel())
  el.animate(
    [
      { transform: 'translateX(-105%) skew(-22deg)' },
      { transform: 'translateX(105%) skew(-22deg)' },
    ],
    { duration: 389, easing: 'ease-in-out' },
  )
  note(730, 0.173, 0.102, 0, 'sine', 96)
}
export function pop(el) {
  el.getAnimations().forEach((a) => a.cancel())
  el.animate(
    [
      { scale: '1.42', opacity: 0.25 },
      { scale: '.94', offset: 0.67 },
      { scale: '1', opacity: 1 },
    ],
    { duration: 250 },
  )
}
export const introDuration = 12.2
export function makeOpening(renderer, rs) {
  const me = rs[0],
    cap = $('caption')
  let shot = -1
  function render(d, t, eye, look, fov, rexDistance=null) {
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.fov = fov
    camera.updateProjectionMatrix()
    sky.position.copy(eye)
    updateWorld(d, t, t, true)
    valley?.previewRex?.(rexDistance,t)
    renderer.render(scene, camera)
  }
  function prepare(r, f, x, t, angle, action = 0) {
    const k = r.kind
    r.root.visible = true
    r.root.position.copy(f.at(x))
    r.root.quaternion.copy(f.q)
    r.root.rotateY(angle)
    r.stars.visible = false
    r.shadow.visible = true
    r.body.position.set(
      0,
      rideHeight[k] + (k === 0 ? 0.082 * sin(3 * t) : 0),
      0,
    )
    r.body.rotation.set(0, 0, 0.017 * sin(t * 3))
    r.pilot.rotation.set(-0.08 - 0.039 * cos(t * 4), 0, 0)
    r.sash.rotation.set(0.14 * sin(6 * t), 0.16 * cos(5 * t), 0)
    const p = t * 2.4 + r.i,
      w = action
    r.gesture(
      0.057 * sin(p) - w * 0.13,
      0.24 * sin(p * 0.54) + w * 0.202,
      w * [1.73, 0, 1.66, 0.12, 1.52, 0.2][r.i],
      w * [0.15, 1.94, 1.66, 1.8, 1.29, 2][r.i],
      w * 0.382,
    )
    const phase =
      k === 0 ? t * 0.589 : k === 5 || k === 7 ? t * 0.66 : t * 0.22 + 0.12
    r.pose(phase, 0, k === 0 ? 10 : 38, 0)
  }
  function home(t) {
    const narrow = camera.aspect <= 1,
      a = frame(5)
    for (let r of rs) r.root.visible = false
    const k = me.kind
    const unit = [5.07, 4.13, 3.94, 4.48, 4.15, 4.05, 4.72, 4.55, 4.45][k]
    const width = narrow
      ? unit * 1.247
      : Math.max(
          unit * 2.01,
          (k === 7 ? 5.52 : k === 8 ? 4.91 : 4.39) * camera.aspect,
        )
    const scale = width / camera.aspect,
      target =
        (k === 7 ? 1.76 : k === 8 ? 1.54 : k === 6 ? 1.4 : 1.19) +
        (narrow ? 0.027 * scale : 0)
    const dist = Math.max(4.48, scale * 1.275)
    const shift = narrow ? 0 : width * 0.213
    prepare(
      me,
      a,
      shift,
      t,
      2.49 + 0.163 * sin(t * 0.66),
      Math.max(0, cos(0.8 * t)) ** 14,
    )
    render(
      3,
      t,
      a.at(0.095 * sin(t * 0.65), target + 0.159 * dist, -dist),
      a.at(0, target),
      (Math.atan(scale / (2 * dist)) * 360) / PI,
    )
  }
  function intro(t) {
    const k =
      t < 2.7
        ? 0
        : t < 4.94
          ? 1
          : t < 7.04
            ? 2
            : 3 + Math.min(5, Math.floor((t - 7.04) / 0.86))
    const a =
      t < 2.7
        ? t / 2.7
        : k === 1
          ? (t - 2.7) / 2.24
          : k === 2
            ? (t - 4.94) / 2.1
            : (t - 7.04 - (k - 3) * 0.86) / 0.86
    const order = [5, 4, 3, 1, 2, 0]
    const pilot = rs[order[k - 3]]
    const mobile = camera.aspect < 1
    if (shot !== k) {
      shot = k
      const tags = [
        [
          courses[courseId].region,
          course(),
          courses[courseId].length.toLocaleString('vi-VN') + ' M   •   3 VÒNG',
        ],
        courseId==='dino'&&valley?.previewRex ? ['SINH VẬT TRÊN ĐẢO','T-REX',''] : ['TOÀN CẢNH',courses[courseId].point,''],
        [danangSeaArt ? 'NGOÀI KHƠI' : 'ĐƯỜNG BAY', courses[courseId].air, ''],
      ]
      let [label, name, detail] = tags[k] || [
        pilot.i ? 'TAY ĐUA   /   0' + (k - 2) : 'BẠN   /   06',
        pilot.name,
        animalNames[pilot.kind].toUpperCase(),
      ]
      cap.children[0].textContent = label
      cap.children[1].textContent = name
      cap.children[2].textContent = detail
      cap.children[2].hidden = !detail
      cap.animate(
        [
          { translate: '-16vw', opacity: 0 },
          { translate: '0', opacity: 1 },
        ],
        { duration: 239, easing: 'ease-out' },
      )
      if (k > 0) {
        note(391 + k * 42, 0.16, 0.19, 0, 'triangle', 156)
        note(127, 0.178, 0.31, 0, 'sine', 36)
      }
    }
    $('takebar').firstElementChild.style.transform =
      'scaleX(' + t / introDuration + ')'
    for (let r of rs) r.root.visible = false
    if (k < 3) {
      const d = courses[courseId].intro[k],
        fr = frame(d)
      let pos, look, rexDistance=null
      if (courseId === 'danang') {
        if (k === 0) {
          pos = fr.at(27-17*a, 23-11*a, -39+18*a)
          look = fr.at(-1, 4.3, 29-7*a)
        } else if (k === 1) {
          // A short side orbit reveals the actual layered head profile
          // before moving along the bridge's golden arches.
          if (a < .53) {
            const q=a/.53
            pos=fr.at(30-4*q,11-2*q, -2+12*q)
            look=frame(449).at(-10.1,7.45,0)
          } else {
            const q=(a-.53)/.47
            pos=fr.at(26-8*q,9+2*q,10+10*q)
            look=frame(449+31*q).at(-10.1,7.45+1.3*q)
          }
        } else if (danangSeaArt) {
          const coast = danangCoastShot(a)
          pos = coast.pos
          look = coast.look
        } else {
          pos = fr.at(17-12*a, 14-4*a, -27+18*a)
          look = fr.at(-5, 2.2, 34+15*a)
        }
      } else if (courseId==='dino'&&k===1&&valley?.previewRex){
        const rex=dinoRexShot(frame,a)
        pos=rex.pos;look=rex.look;rexDistance=rex.dino
      } else if (k === 0) {
        pos = fr.at(26 - 19 * a, 30 - 16 * a, -56 + a * 35)
        look = fr.at(0, 4, 36 - 13 * a)
      } else if (k === 1) {
        pos = fr.at(-3 + 4 * a, 5.6 - 3 * a, -29 + 26 * a)
        look = fr.at(0, 4, 5 + 13 * a)
      } else {
        pos = fr.at(-4 + 10 * a, 10 - a * 5, -33 + 40 * a)
        look = fr.at(0, egypt ? -3 : 3, 19 + 21 * a)
      }
      render((rexDistance??d) - 28,t,pos,look,(mobile ? 74 : 54)-4*a,rexDistance)
    } else {
      const fr = frame(pilot.d),
        side = pilot.x > 0 ? -1 : 1
      for (let r of rs) {
        if (r !== pilot && r.d > pilot.d - 3) continue
        prepare(
          r,
          frame(r.d),
          r.x,
          t + r.i * 0.6,
          0,
          r === pilot ? sin(a * PI) : 0,
        )
      }
      const radius = (mobile ? 7.9 : 5.03) - 0.54 * a
      const yaw = (0.52 + 0.41 * a) * side
      render(
        pilot.d,
        t,
        fr.at(pilot.x + sin(yaw) * radius, 1.84 + 0.68 * a, cos(yaw) * radius),
        fr.at(pilot.x, pilot.kind === 7 ? 1.69 : 1.24),
        mobile ? 62 : pilot.kind === 7 ? 57 : pilot.kind >= 6 ? 52 : 45,
      )
    }
  }
  return {
    home,
    intro,
    restart() {
      shot = -1
    },
  }
}
