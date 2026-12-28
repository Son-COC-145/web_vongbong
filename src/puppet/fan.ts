import body from '../assets/puppet/fan/body.webp'
import bodyShadow from '../assets/puppet/fan/body-shadow.webp'
import foreLeft from '../assets/puppet/fan/fore-left.webp'
import foreLeftShadow from '../assets/puppet/fan/fore-left-shadow.webp'
import foreRight from '../assets/puppet/fan/fore-right.webp'
import foreRightShadow from '../assets/puppet/fan/fore-right-shadow.webp'
import head from '../assets/puppet/fan/head.webp'
import headShadow from '../assets/puppet/fan/head-shadow.webp'
import skirt from '../assets/puppet/fan/skirt.webp'
import skirtShadow from '../assets/puppet/fan/skirt-shadow.webp'
import upperLeft from '../assets/puppet/fan/upper-left.webp'
import upperLeftShadow from '../assets/puppet/fan/upper-left-shadow.webp'
import upperRight from '../assets/puppet/fan/upper-right.webp'
import upperRightShadow from '../assets/puppet/fan/upper-right-shadow.webp'
import type { Puppet } from './rig'

/** Cô múa quạt. Toạ độ theo điểm ảnh của home/intro/fan-large.webp;
    khung từng khớp do puppet-parts.py in ra, chạy lại script thì chép lại. */
export const FAN: Puppet = {
  name: 'Cô múa quạt',
  width: 969,
  height: 916,
  // Từ sau ra trước
  parts: [
    { joint: 'upperLeft', src: upperLeft, shadow: upperLeftShadow, x: 227, y: 233, width: 157, height: 134 },
    { joint: 'upperRight', src: upperRight, shadow: upperRightShadow, x: 544, y: 229, width: 165, height: 288 },
    { joint: 'skirt', src: skirt, shadow: skirtShadow, x: 145, y: 427, width: 745, height: 489 },
    { joint: 'body', src: body, shadow: bodyShadow, x: 360, y: 199, width: 238, height: 260 },
    { joint: 'head', src: head, shadow: headShadow, x: 343, y: 1, width: 229, height: 236 },
    { joint: 'foreLeft', src: foreLeft, shadow: foreLeftShadow, x: 11, y: 43, width: 325, height: 511 },
    { joint: 'foreRight', src: foreRight, shadow: foreRightShadow, x: 630, y: 370, width: 330, height: 311 },
  ],
  waist: { x: 468, y: 440 },
  neck: { x: 473, y: 212 },
  arms: {
    left: { shoulder: { x: 358, y: 285 }, elbow: { x: 268, y: 326 }, hand: { x: 105, y: 225 } },
    right: { shoulder: { x: 578, y: 272 }, elbow: { x: 680, y: 408 }, hand: { x: 812, y: 480 } },
  },
}
