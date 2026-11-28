/**
 * The Pupilo character: a small 3D notebook with a face on its cover.
 * Depends on a global `THREE` (three.js r128). See README.md for the full contract.
 *
 *   const pupil = PupilNotebook.create(container, { color: '#ff6a4d' })
 *   pupil.setSections({ facts: 14, guesses: 3, doubts: 0, exam: null })
 *   pupil.react('fact.added')
 */
(() => {
  // Both eyes share the same lid, except in `confused` and `curious`: one narrowed eye reads as a facial droop.
  // Lids never tilt inward (that reads as angry) and `unsure` never droops (not knowing is a pupil's normal state).
  const EXPRESSIONS = {
    attentive: {},
    understood: { cheek: 0.62, glint: 0, smile: 1, mouthWidth: 28 },
    curious: { rightScale: 1.28, glintY: -6, smile: 0, mouthOpen: 1, mouthWidth: 10 },
    confused: { rightLid: 0.5, lidTilt: -0.18, smile: -0.35, mouthWidth: 22, mouthX: 8 },
    unsure: { width: 44, height: 56, lid: 0.1, lidTilt: -0.12, glintX: -12, glintY: 4, smile: -0.18, mouthWidth: 13, mouthX: -8 },
    thinking: { glintX: 14, glintY: -8, smile: 0.25, mouthWidth: 12, mouthX: 14 },
    focused: { height: 56, lid: 0.16, glintY: 4, smile: 0.1, mouthWidth: 15 },
    proud: { cheek: 0.5, glint: 0, smile: 1, mouthOpen: 1, mouthWidth: 34 },
  }
  const NEUTRAL = { width: 46, height: 60, lid: 0, rightLid: 0, lidTilt: 0, cheek: 0, glint: 1, glintX: 0, glintY: 0, rightScale: 1, smile: 0.5, mouthOpen: 0, mouthWidth: 24, mouthX: 0 }

  const SECTIONS = [
    { key: 'facts', color: '#7cc6f0', full: 40 },
    { key: 'guesses', color: '#a892f5', full: 10 },
    { key: 'doubts', color: '#ffcc40', full: 6 },
    { key: 'exam', color: '#5fd3a0', full: 6 },
  ]

  // What the pupil does when the app reports an event. `hold` is how long the expression stays before resting.
  const REACTIONS = {
    'turn.waiting': { expression: 'thinking' },
    'fact.added': { expression: 'understood', hop: true, hold: 1600 },
    'fact.removed': { expression: 'attentive', hop: true, hold: 800 },
    'fact.conflict': { expression: 'confused', hold: 4000 },
    'message.unclear': { expression: 'confused', hold: 2600 },
    'question.asked': { expression: 'curious', hold: 4000 },
    'question.unknown': { expression: 'unsure', hold: 3000 },
    'guess.proposed': { expression: 'curious', hop: true, hold: 5000 },
    'guess.confirmed': { expression: 'proud', hop: true, hold: 2000 },
    'guess.rejected': { expression: 'unsure', hold: 1800 },
    'exam.started': { expression: 'focused' },
    'exam.answer.right': { expression: 'proud', hop: true, hold: 1400 },
    'exam.answer.wrong': { expression: 'unsure', hold: 1400 },
    'exam.passed': { expression: 'proud', hop: true, hold: 4000 },
    'exam.failed': { expression: 'unsure', hold: 4000 },
    'source.reading': { activity: 'reading' },
    'source.searching': { activity: 'searching' },
    'rest': { expression: 'attentive', activity: 'idle' },
  }

  const INK = '#1b1c24'
  const WIDTH = 1.86, HEIGHT = 2.62, COVER = 0.05, FLOOR = -HEIGHT / 2, SIZE = 0.6, TAB = 0.5
  const LEFT_EYE = [162, 220], RIGHT_EYE = [350, 220], MOUTH = [256, 346]
  const EYES_ON_COVER = [[-0.278, 0.129], [0.398, 0.129]]

  function create(container, options = {}) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputEncoding = THREE.sRGBEncoding
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc3c6d6, 0.86))
    const key = new THREE.DirectionalLight(0xffffff, 0.34)
    key.position.set(-3.5, 6, 6)
    scene.add(key)

    function slab(width, height, depth, radius, bevel) {
      const w = width / 2 - bevel, h = height / 2 - bevel, r = Math.max(radius - bevel, 0.001)
      const shape = new THREE.Shape()
      shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r)
      shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h)
      shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r)
      shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h)
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 12 })
      geometry.center()
      return geometry
    }
    const matte = (color, roughness = 0.82) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness: 0 })
    const canvas = (width, height) => { const c = document.createElement('canvas'); c.width = width; c.height = height; return [c, c.getContext('2d')] }

    const notebook = new THREE.Group()
    scene.add(notebook)

    // The grain and the pressed groove are one bump map, so both follow the cover colour.
    const [relief, rc] = canvas(512, 720)
    const grain = rc.createImageData(512, 720)
    for (let i = 0; i < grain.data.length; i += 4) { const v = 125 + Math.random() * 6; grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v; grain.data[i + 3] = 255 }
    rc.putImageData(grain, 0, 0)
    const groove = rc.createLinearGradient(40, 0, 76, 0)
    ;[[0, 128], [0.22, 150], [0.5, 46], [0.78, 150], [1, 128]].forEach(([at, v]) => groove.addColorStop(at, `rgb(${v},${v},${v})`))
    rc.fillStyle = groove; rc.fillRect(40, 0, 36, 720)
    const coverMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66, bumpMap: new THREE.CanvasTexture(relief), bumpScale: 0.32 })
    const wrap = (geometry) => {
      const position = geometry.attributes.position, uv = geometry.attributes.uv
      for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / HEIGHT + 0.5)
      return geometry
    }
    const front = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)
    const back = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)

    const [stripes, sc] = canvas(4, 16)
    sc.fillStyle = '#f6f6f9'; sc.fillRect(0, 0, 4, 16)
    sc.fillStyle = '#b3b6c6'; sc.fillRect(0, 0, 4, 4)
    const paper = new THREE.CanvasTexture(stripes)
    paper.wrapS = paper.wrapT = THREE.RepeatWrapping
    const pages = new THREE.Mesh(slab(WIDTH - 0.1, HEIGHT - 0.1, 1, 0.06, 0.005), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.95 }))
    pages.position.x = 0.03
    const spine = new THREE.Mesh(slab(0.1, HEIGHT, 1, 0.04, 0.012), new THREE.MeshStandardMaterial({ roughness: 0.66 }))
    spine.position.x = -WIDTH / 2 + 0.05
    notebook.add(front, back, pages, spine)

    const counts = { facts: 0, guesses: 0, doubts: 0, exam: null }
    const tabs = SECTIONS.map((section, i) => {
      const tab = new THREE.Mesh(slab(TAB, 0.28, 0.018, 0.05, 0.005), matte(section.color, 0.9))
      tab.position.y = 0.82 - i * 0.4
      tab.scale.x = 0.001
      notebook.add(tab)
      return tab
    })
    // The exam tab exists once an exam was taken, even with a score of zero.
    const tabLength = (section) => {
      const value = counts[section.key]
      if (section.key === 'exam') return value == null ? 0.001 : 0.42 + 0.58 * Math.min(1, value / section.full)
      return value ? 0.42 + 0.58 * Math.min(1, value / section.full) : 0.001
    }

    const [faceCanvas, ink] = canvas(512, 512)
    const faceTexture = new THREE.CanvasTexture(faceCanvas)
    faceTexture.encoding = THREE.sRGBEncoding
    faceTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.84), new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false }))
    face.position.x = 0.06
    notebook.add(face)

    const [blob, bc] = canvas(256, 256)
    const fade = bc.createRadialGradient(128, 128, 10, 128, 128, 128)
    fade.addColorStop(0, 'rgba(24,24,50,.34)'); fade.addColorStop(0.45, 'rgba(24,24,50,.2)'); fade.addColorStop(1, 'rgba(24,24,50,0)')
    bc.fillStyle = fade; bc.fillRect(0, 0, 256, 256)
    // The shadow is the notebook's footprint, so it lives in a group that turns with the notebook.
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }))
    shadow.rotation.x = -Math.PI / 2
    const ground = new THREE.Group()
    ground.position.y = FLOOR - 0.001
    ground.add(shadow)
    scene.add(ground)

    const dark = matte(0x23242d, 0.45)
    const glare = (width) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }))
      mesh.rotation.z = 0.8
      return mesh
    }

    const magnifier = new THREE.Group()
    const magnifierShine = glare(0.2)
    magnifierShine.position.set(-0.1, 0.13, 0.012)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 14), dark)
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 16), matte(0xffb020, 0.6))
    stem.position.y = -0.38; grip.position.y = -0.58
    const handle = new THREE.Group()
    handle.add(stem, grip)
    handle.rotation.z = Math.PI / 4
    magnifier.add(
      new THREE.Mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false })),
      new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 14, 56), dark),
      magnifierShine,
      handle,
    )
    notebook.add(magnifier)

    const findings = SECTIONS.slice(0, 3).map((section, i) => {
      const [page, pc] = canvas(160, 120)
      pc.fillStyle = '#ffffff'; pc.fillRect(0, 0, 160, 120)
      pc.fillStyle = section.color; pc.fillRect(0, 0, 160, 22)
      pc.fillStyle = 'rgba(255,255,255,.85)'
      ;[12, 26, 40].forEach((x) => { pc.beginPath(); pc.arc(x, 11, 4, 0, 7); pc.fill() })
      pc.fillStyle = '#d9dbe6'; pc.fillRect(12, 36, 46, 40)
      pc.fillStyle = '#c4c6d4'
      ;[[36, 80], [50, 64], [64, 74]].forEach(([y, w]) => pc.fillRect(68, y, w, 7))
      ;[[90, 136], [104, 110]].forEach(([y, w]) => pc.fillRect(12, y, w, 7))
      const texture = new THREE.CanvasTexture(page)
      texture.encoding = THREE.sRGBEncoding
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }))
      card.userData.angle = [-0.5, 0.55, 2.5][i]
      scene.add(card)
      return card
    })

    let expression = 'attentive', activity = 'idle', eyelid = 1, focused = false, magnified = 1
    const shown = { ...NEUTRAL }
    const gaze = { x: 0, y: 0 }
    const [eyeCanvas, ec] = canvas(220, 220)

    // Each eye is an ellipse cut by a top lid and a cheek, so one set of numbers morphs into another.
    function drawEye([x, y], side, color, drop) {
      const scale = side > 0 ? shown.rightScale * magnified : 1
      const w = shown.width * scale, h = Math.max(shown.height * scale * eyelid, 4)
      const lid = shown.lid + (side > 0 ? shown.rightLid : 0) + (focused ? 0.32 : 0)
      ec.clearRect(0, 0, 220, 220)
      ec.save(); ec.translate(110, 110)
      ec.fillStyle = color
      ec.beginPath(); ec.ellipse(0, 0, w, h, 0, 0, 7); ec.fill()
      if (color === INK && shown.glint > 0.05 && h > 20) {
        ec.fillStyle = '#fff'
        ec.beginPath(); ec.arc(-w * 0.3 + shown.glintX + gaze.x * 0.5, -h * 0.32 + shown.glintY + gaze.y * 0.5, w * 0.22 * shown.glint, 0, 7); ec.fill()
      }
      ec.globalCompositeOperation = 'destination-out'
      ec.fillStyle = '#000'
      if (lid > 0.01) { ec.save(); ec.rotate(shown.lidTilt * -side); ec.fillRect(-160, -h - 160, 320, 160 + lid * 2 * h); ec.restore() }
      if (shown.cheek > 0.01) { const r = w * 1.3; ec.beginPath(); ec.arc(0, h - shown.cheek * 1.5 * h + r, r, 0, 7); ec.fill() }
      ec.restore(); ec.globalCompositeOperation = 'source-over'
      ink.drawImage(eyeCanvas, x - 110, y - 110 + drop)
    }
    function drawMouth(color, drop) {
      const x = MOUTH[0] + shown.mouthX, y = MOUTH[1] + drop, curve = shown.smile * shown.mouthWidth * 0.9
      ink.strokeStyle = ink.fillStyle = color; ink.lineWidth = 11; ink.lineCap = ink.lineJoin = 'round'
      ink.beginPath(); ink.moveTo(x - shown.mouthWidth, y); ink.quadraticCurveTo(x, y + curve, x + shown.mouthWidth, y)
      if (shown.mouthOpen > 0.05) { ink.quadraticCurveTo(x, y + curve + shown.mouthOpen * 34, x - shown.mouthWidth, y); ink.closePath(); ink.fill() }
      ink.stroke()
    }
    function drawFace() {
      const target = { ...NEUTRAL, ...EXPRESSIONS[expression] }
      for (const name in NEUTRAL) shown[name] += (target[name] - shown[name]) * (still ? 1 : 0.22)
      ink.clearRect(0, 0, 512, 512)
      // A faint light copy below the ink reads as the edge of a pressed shape.
      for (const [color, drop] of [['rgba(255,255,255,.32)', 2.5], [INK, 0]]) { drawEye(LEFT_EYE, -1, color, drop); drawEye(RIGHT_EYE, 1, color, drop); drawMouth(color, drop) }
      faceTexture.needsUpdate = true
    }

    function layOut() {
      const thickness = 0.12 + (Math.min(50, counts.facts + counts.guesses) / 50) * 0.36
      pages.scale.z = thickness
      front.position.z = thickness / 2 + COVER / 2
      back.position.z = -front.position.z
      spine.scale.z = thickness + COVER
      face.position.z = front.position.z + COVER / 2 + 0.004
      tabs.forEach((tab, i) => (tab.position.z = thickness * (0.3 - i * 0.2)))
      paper.repeat.y = Math.max(3, Math.round(thickness * 20))
      shadow.scale.set(SIZE * (WIDTH + 0.7), SIZE * (thickness + 0.9), 1)
    }

    const pointer = { x: 0, y: 0 }, lean = { x: 0, y: 0 }
    let spin = 0, tilt = 0, momentum = 0, drag = null
    const element = renderer.domElement
    element.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'
    const release = () => { drag = null }
    const onDown = (e) => { drag = { x: e.clientX, y: e.clientY }; momentum = 0; element.setPointerCapture(e.pointerId) }
    const onMove = (e) => {
      if (drag) {
        momentum = (e.clientX - drag.x) * 0.01
        spin += momentum
        tilt = Math.max(-0.5, Math.min(0.5, tilt + (e.clientY - drag.y) * 0.006))
        drag = { x: e.clientX, y: e.clientY }
        pointer.x = pointer.y = 0
        return
      }
      const box = element.getBoundingClientRect()
      pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1
      pointer.y = ((e.clientY - box.top) / box.height) * 2 - 1
    }
    const onLeave = () => { pointer.x = pointer.y = 0 }
    const faceFront = () => { spin = tilt = momentum = 0 }
    element.addEventListener('pointerdown', onDown)
    element.addEventListener('pointerup', release)
    element.addEventListener('pointercancel', release)
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerleave', onLeave)
    element.addEventListener('dblclick', faceFront)

    function resize() {
      const w = container.clientWidth, h = container.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const distance = Math.max(1, 0.8 / camera.aspect)
      const middle = FLOOR * (1 - SIZE)
      if (options.tight) { camera.position.set(0, middle + 0.4, 5.3 * distance); camera.lookAt(0, middle, 0) }
      else { camera.position.set(0, 1.5 * distance, 10.5 * distance); camera.lookAt(0, -0.12, 0) }
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    let hop = 0, entrance = 0, nextBlink = 2.2, frame = 0, restTimer = 0
    function render(ms) {
      const t = ms / 1000
      lean.x += (pointer.x - lean.x) * 0.08
      lean.y += (pointer.y - lean.y) * 0.08
      hop *= 0.9
      entrance *= 0.9
      const jump = Math.sin(hop * Math.PI) * 0.3
      const drop = Math.sin(entrance * Math.PI) * 0.5 * entrance
      const breath = still ? 0 : Math.sin(t * 1.6) * 0.004
      const reading = activity === 'reading', searching = activity === 'searching'
      shadow.material.opacity = 1 - jump * 1.6
      ground.scale.setScalar(1 + jump * 0.5)
      notebook.scale.set(SIZE * (1 - breath), SIZE * (1 + breath - jump * 0.06), SIZE)
      notebook.position.y = FLOOR * (1 - SIZE) + jump * 0.6 + (SIZE * HEIGHT * (breath - jump * 0.06)) / 2
      if (!drag) { spin += momentum; momentum *= 0.94 }
      notebook.rotation.set(tilt + lean.y * 0.06, -0.4 + spin + lean.x * 0.3 + (reading || searching ? 0.22 : 0), 0)
      ground.rotation.y = notebook.rotation.y
      ground.position.x = notebook.position.x

      magnifier.visible = searching
      findings.forEach((card) => (card.visible = searching))
      focused = reading
      magnified = searching ? 1.25 : 1
      gaze.x = gaze.y = 0
      if (reading) {
        const pace = still ? 0.5 : t * 2.6, along = pace % 1
        gaze.x = -22 + (along < 0.86 ? along / 0.86 : 1 - (along - 0.86) / 0.14) * 44
        gaze.y = 16
        notebook.position.y += still ? 0 : Math.abs(Math.sin(pace * Math.PI)) * 0.012
      }
      if (searching) {
        const sweep = still ? 0 : t * 1.5
        magnifier.position.set(EYES_ON_COVER[1][0] + Math.sin(sweep) * 0.045, EYES_ON_COVER[1][1] + Math.sin(sweep * 2) * 0.03 + drop, face.position.z + 0.2)
        magnifier.rotation.z = Math.sin(sweep) * 0.12
        gaze.x = Math.sin(sweep) * 12; gaze.y = -Math.sin(sweep * 2) * 6
        const into = new THREE.Vector3(notebook.position.x + 0.62, 0.05, 0)
        findings.forEach((card, i) => {
          const phase = still ? 0.35 : (t * 0.42 + i / 3) % 1, angle = card.userData.angle
          const from = new THREE.Vector3(notebook.position.x + Math.cos(angle) * 1.9, 0.1 + Math.sin(angle) * 1.0, 0.7)
          const eased = phase * phase * (3 - 2 * phase)
          card.position.lerpVectors(from, into, eased)
          card.position.y += Math.sin(phase * Math.PI) * 0.3
          card.scale.setScalar(Math.min(1, phase * 7) * (1 - Math.pow(phase, 4)) * 0.72 + 0.001)
          card.rotation.set(0, (1 - eased) * (Math.cos(angle) > 0 ? -0.5 : 0.5), Math.sin(phase * 6 + i) * 0.1)
        })
      }
      if (!still && t > nextBlink) {
        const phase = (t - nextBlink) / 0.16
        eyelid = phase < 1 ? Math.abs(1 - phase * 2) : 1
        if (phase >= 1) nextBlink = t + 2.4 + Math.random() * 2.6
      }
      tabs.forEach((tab, i) => {
        tab.scale.x += (tabLength(SECTIONS[i]) - tab.scale.x) * (still ? 1 : 0.18)
        tab.visible = tab.scale.x > 0.02
        tab.position.x = WIDTH / 2 - 0.08 + (TAB * tab.scale.x) / 2
      })
      drawFace()
      renderer.render(scene, camera)
      frame = requestAnimationFrame(render)
    }

    const pupil = {
      setColor(color) {
        coverMaterial.color.set(color).convertSRGBToLinear()
        spine.material.color.copy(coverMaterial.color)
      },
      setSections(next) {
        Object.assign(counts, next)
        layOut()
      },
      setExpression(name) {
        if (!EXPRESSIONS[name]) throw new Error(`Unknown expression: ${name}`)
        if (name !== expression && !still) hop = 1
        expression = name
        eyelid = 1
      },
      setActivity(name) {
        if (name !== activity && !still) entrance = 1
        activity = name
      },
      react(event) {
        const reaction = REACTIONS[event]
        if (!reaction) throw new Error(`Unknown event: ${event}`)
        clearTimeout(restTimer)
        if (reaction.activity) pupil.setActivity(reaction.activity)
        if (reaction.expression) {
          expression = reaction.expression
          eyelid = 1
          if (reaction.hop && !still) hop = 1
        }
        if (reaction.hold) restTimer = setTimeout(() => { expression = 'attentive' }, reaction.hold)
      },
      dispose() {
        cancelAnimationFrame(frame)
        clearTimeout(restTimer)
        observer.disconnect()
        renderer.dispose()
        element.remove()
      },
    }

    pupil.setColor(options.color ?? '#fbfbfd')
    pupil.setSections(options.sections ?? {})
    resize()
    frame = requestAnimationFrame(render)
    return pupil
  }

  globalThis.PupilNotebook = { create, EXPRESSIONS: Object.keys(EXPRESSIONS), EVENTS: Object.keys(REACTIONS), SECTIONS }
})()
