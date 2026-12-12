const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const root = path.resolve(__dirname, '..')
const config = getDefaultConfig(__dirname)
// The shared code lives beside the web app; only these folders are watched, not the web's node_modules or .next.
config.watchFolders = [path.join(root, 'lib'), path.join(root, 'components')]
// A package imported from shared code resolves as if from the app, so it is always the app's React, never the web's.
const fromApp = path.join(__dirname, 'package.json')
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const shared = !context.originModulePath.startsWith(__dirname + path.sep)
  const bare = !moduleName.startsWith('.') && !path.isAbsolute(moduleName)
  return context.resolveRequest(shared && bare ? { ...context, originModulePath: fromApp } : context, moduleName, platform)
}
module.exports = config
