import boxes from './parts.json'
import type { Puppet } from './rig'
import drumFace from '../assets/home/intro/drum-small.webp'
import fanFace from '../assets/home/intro/fan-small.webp'
import fiddleFace from '../assets/home/intro/fiddle-small.webp'

const images = import.meta.glob<string>('../assets/puppet/*/*.webp', { eager: true, query: '?url', import: 'default' })

/** Ghép ảnh với khung do puppet-parts.py ghi trong parts.json. `names` xếp từ sau ra trước;
    'ảnh:khớp' là ảnh đi theo khớp khác tên. */
function parts<T extends keyof typeof boxes>(puppet: T, names: (string & keyof (typeof boxes)[T] | `${string & keyof (typeof boxes)[T]}:${string}`)[]) {
  return names.map((name) => {
    const [image, joint = image] = name.split(':')
    const box = (boxes[puppet] as Record<string, { x: number; y: number; width: number; height: number }>)[image]
    const file = (suffix: string) => images[`../assets/puppet/${puppet}/${image}${suffix}.webp`]
    return { joint, atop: image.startsWith('cap-'), image: file(''), shadow: file('-shadow'), ...box }
  })
}

// Toạ độ khớp tính theo điểm ảnh của hình gốc trước khi cắt (xem puppet-parts.py).

/** Các nếp tay áo xoè giữa bắp tay (0) và quạt (1); đủ dày thì mép vải mới tròn */
const CUFF_SHARES = [1, 0.86, 0.72, 0.58, 0.44, 0.3, 0.15]

const fan: Puppet = {
  id: 'fan',
  name: 'Cô múa quạt',
  voice: 'zither',
  tip: 'Lướt tay để gảy đàn tranh, tay càng cao nốt càng cao',
  face: { src: fanFace, width: 465, height: 440 },
  width: 969,
  height: 916,
  parts: parts('fan', [
    'skirt',
    'body',
    ...CUFF_SHARES.map((share) => `cuff-right:cuff-${share}` as const),
    'drape-right',
    'upper-left',
    'upper-right',
    'cap-left',
    'cap-right',
    'drape-left',
    'head',
    'fore-left',
    'fore-right',
    'veil-left',
    'veil-right',
  ]),
  shadows: [
    { x: -34, y: 5, opacity: 0.5 },
    { x: -17, y: 3, opacity: 1 },
  ],
  waist: { x: 468, y: 440 },
  neck: { x: 473, y: 212 },
  arms: {
    left: { shoulder: { x: 358, y: 285 }, elbow: { x: 268, y: 326 }, hand: { x: 105, y: 225 }, inner: 300, freeElbow: true, gusset: { top: { x: 372, y: 270 }, body: { x: 402, y: 384 }, arm: { x: 292, y: 358 }, cloth: [{ x: 358, y: 285 }, { x: 292, y: 285 }, { x: 295, y: 350 }] }, yoke: { top: { x: 358, y: 285 }, body: { x: 372, y: 232 }, arm: { x: 300, y: 268 }, cloth: [{ x: 330, y: 330 }, { x: 370, y: 275 }, { x: 290, y: 300 }] } },
    right: { shoulder: { x: 578, y: 272 }, elbow: { x: 680, y: 408 }, hand: { x: 812, y: 480 }, inner: 640, gusset: { top: { x: 572, y: 265 }, body: { x: 545, y: 392 }, arm: { x: 616, y: 430 }, cloth: [{ x: 602, y: 280 }, { x: 640, y: 370 }, { x: 574, y: 386 }] } },
  },
  folds: CUFF_SHARES.map((share) => ({ joint: `cuff-${share}`, side: 'right', share })),
  sink: 150,
  lift: { up: 60, down: 50 },
  hanging: [
    { joint: 'drape-left', parent: 'upper-left', pivot: { x: 268, y: 326 }, follow: 0.15, rate: 7, damping: 0.35, swing: 0.0005, limit: 0.5 },
    { joint: 'drape-right', parent: 'upper-right', pivot: { x: 680, y: 408 }, follow: 0.15, rate: 7, damping: 0.35, swing: 0.0005, limit: 0.5 },
    { joint: 'skirt', parent: 'root', pivot: { x: 468, y: 440 }, follow: 1, rate: 6.5, damping: 0.28, swing: 0.00026, limit: 0.13 },
    { joint: 'veil-left', parent: 'fore-left', pivot: { x: 62, y: 246 }, follow: 0.12, rate: 7, damping: 0.3, swing: 0.0007, limit: 0.7 },
    { joint: 'veil-right', parent: 'fore-right', pivot: { x: 856, y: 442 }, follow: 0.12, rate: 7, damping: 0.3, swing: 0.0007, limit: 0.7 },
  ],
}

const drum: Puppet = {
  id: 'drum',
  name: 'Rối đánh trống',
  voice: 'drum',
  tip: 'Vung tay xuống để gõ trống, hai tay là hai tiếng',
  instrument: { joint: 'ground', at: { x: 352, y: 800 } },
  face: { src: drumFace, width: 262, height: 320 },
  width: 874,
  height: 1065,
  // Chân và trống nằm yên trên sàn, chỉ thân trên cúi và nghiêng
  parts: parts('drum', ['tail', 'legs:ground', 'body', 'upper-left', 'upper-right', 'cap-left:upper-left', 'cap-right:upper-right', 'barrel:ground', 'head', 'fore-left', 'fore-right']),
  shadows: [
    { x: 58, y: 24, opacity: 0.42 },
    { x: 29, y: 12, opacity: 1 },
  ],
  waist: { x: 450, y: 780 },
  neck: { x: 465, y: 300 },
  arms: {
    left: { shoulder: { x: 284, y: 404 }, elbow: { x: 262, y: 648 }, hand: { x: 125, y: 530 }, inner: 400, freeElbow: true, gusset: { top: { x: 302, y: 404 }, body: { x: 348, y: 590 }, arm: { x: 290, y: 580 }, cloth: [{ x: 276, y: 405 }, { x: 218, y: 560 }, { x: 312, y: 560 }] }, yoke: { top: { x: 300, y: 404 }, body: { x: 322, y: 350 }, arm: { x: 236, y: 442 }, cloth: [{ x: 262, y: 600 }, { x: 290, y: 470 }, { x: 230, y: 500 }] } },
    right: { shoulder: { x: 642, y: 402 }, elbow: { x: 796, y: 590 }, hand: { x: 510, y: 680 }, inner: 480, freeElbow: true, gusset: { top: { x: 588, y: 400 }, body: { x: 582, y: 580 }, arm: { x: 662, y: 590 }, cloth: [{ x: 642, y: 402 }, { x: 692, y: 500 }, { x: 634, y: 565 }] }, yoke: { top: { x: 590, y: 480 }, body: { x: 592, y: 340 }, arm: { x: 690, y: 430 }, cloth: [{ x: 650, y: 560 }, { x: 625, y: 450 }, { x: 685, y: 470 }] } },
  },
  sink: 50,
  lift: { up: 22, down: 14 },
  hanging: [
    { joint: 'tail', parent: 'head', pivot: { x: 630, y: 172 }, follow: 0.35, rate: 6, damping: 0.25, swing: 0.0005, limit: 0.3 },
  ],
}

const fiddle: Puppet = {
  id: 'fiddle',
  name: 'Rối kéo nhị',
  voice: 'fiddle',
  tip: 'Tay phải kéo vĩ là ra giai điệu',
  instrument: { joint: 'erhu', at: { x: 340, y: 652 } },
  face: { src: fiddleFace, width: 272, height: 360 },
  width: 907,
  height: 1200,
  parts: parts('fiddle', ['leg-left', 'leg-right', 'body', 'upper-left', 'upper-right', 'cap-left', 'cap-right:upper-right', 'head', 'erhu', 'fore-left', 'bow', 'fore-right']),
  shadows: [
    { x: -70, y: 48, opacity: 0.1 },
    { x: -35, y: 24, opacity: 0.38 },
  ],
  waist: { x: 410, y: 740 },
  neck: { x: 490, y: 405 },
  arms: {
    left: { shoulder: { x: 338, y: 480 }, elbow: { x: 215, y: 600 }, hand: { x: 265, y: 390 }, inner: 330, floor: 560, keepOut: { x: 480, y: 660, radius: 344 }, gusset: { top: { x: 362, y: 470 }, body: { x: 362, y: 600 }, arm: { x: 300, y: 590 }, cloth: [{ x: 350, y: 470 }, { x: 270, y: 522 }, { x: 318, y: 572 }] }, yoke: { top: { x: 350, y: 490 }, body: { x: 372, y: 425 }, arm: { x: 268, y: 462 }, cloth: [{ x: 300, y: 540 }, { x: 335, y: 470 }, { x: 280, y: 480 }] } },
    right: { shoulder: { x: 612, y: 500 }, elbow: { x: 742, y: 645 }, hand: { x: 835, y: 600 }, inner: 560, freeElbow: true, gusset: { top: { x: 578, y: 480 }, body: { x: 552, y: 606 }, arm: { x: 596, y: 622 }, cloth: [{ x: 612, y: 482 }, { x: 680, y: 576 }, { x: 582, y: 590 }] } },
  },
  sink: 24,
  // Rối có chân: giơ cao hai tay thì nhún nhảy lên khỏi mặt sàn
  lift: { up: 110, down: 0 },
  hanging: [
    { joint: 'leg-left', parent: 'root', pivot: { x: 292, y: 762 }, follow: 0.4, rate: 8, damping: 0.3, swing: 0.0005, limit: 0.4 },
    { joint: 'leg-right', parent: 'root', pivot: { x: 508, y: 770 }, follow: 0.4, rate: 9, damping: 0.3, swing: 0.0005, limit: 0.4 },
  ],
  held: { joint: 'erhu', side: 'left', on: 'body', rest: { x: 353, y: 700 }, grip: { x: 275, y: 388 }, slide: { up: 110, down: 180 }, tilt: { left: 0.68, right: 0.3 } },
  bow: { joint: 'bow', parent: 'fore-right', pivot: { x: 772, y: 576 }, on: 'erhu', touch: { x: 341, y: 652 }, limit: 1.2 },
}

export const PUPPETS = [fan, drum, fiddle]
