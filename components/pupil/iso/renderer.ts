import * as THREE from 'three'
import { type IsoBody, isoCamera } from './projection'

let renderer: THREE.WebGLRenderer | null = null
let failed = false
const scene = new THREE.Scene()
const camera = isoCamera()
/** How many times larger than its target each frame is rendered before it is shrunk into it, and the largest side allowed. */
const INSIDE = 2
const MAX_SIDE = 4096

/**
 * Draws `body` into `target` at the target's own pixel size. Browsers allow only a few WebGL contexts and a page shows
 * many pupils, so every iso pupil shares one hidden renderer: it draws a frame and the frame is copied into the
 * pupil's 2D canvas at once. Says whether it could; false where the browser cannot open a WebGL context.
 */
export function paint(target: HTMLCanvasElement, body: IsoBody): boolean {
  const context = target.getContext('2d')
  if (failed || !context || !target.width || !target.height) return false
  if (!renderer) {
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      failed = true
      return false
    }
  }
  // Drawn at twice the target's size and shrunk on the copy: WebGL's own antialiasing is not there on every machine (the
  // edges came out in hard steps), so the averaging of the shrink does it. Kept under the GPU's usual texture limit.
  const factor = Math.min(INSIDE, MAX_SIDE / Math.max(target.width, target.height))
  const [w, h] = [Math.round(target.width * factor), Math.round(target.height * factor)]
  const size = renderer.getSize(new THREE.Vector2())
  if (size.x !== w || size.y !== h) renderer.setSize(w, h, false)
  scene.add(body.group)
  renderer.render(scene, camera)
  scene.remove(body.group)
  context.clearRect(0, 0, target.width, target.height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(renderer.domElement, 0, 0, target.width, target.height)
  return true
}
