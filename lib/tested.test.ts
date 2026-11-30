import { existsSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'

/**
 * The modules with no test beside them, each for a stated reason. A new `.ts` module needs a test or a line here,
 * and a line leaves when its module gets a test. Screens (`.tsx`) are not counted.
 */
const UNTESTED = [
  'components/dialog/useDialog.ts', // native dialog and animation events
  'components/pupil/color.ts', // one line over the computed style
  'components/pupil/scene.ts', // WebGL
  'components/room/useIdle.ts', // timers over window input
  'components/room/useVoice.ts', // speech recognition and synthesis
  'lib/haptic.ts', // one line over navigator.vibrate
]

const modules = ['app/api', 'components', 'lib']
  .flatMap((folder) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((file) => `${folder}/${file}`))
  .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts') && !file.endsWith('.d.ts'))

it('finds a test beside every module, except the ones listed with a reason', () => {
  expect(modules.filter((file) => !existsSync(file.replace(/\.ts$/, '.test.ts'))).sort()).toEqual(UNTESTED)
})
