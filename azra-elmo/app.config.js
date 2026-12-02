// Dynamic config on top of app.json.
//   IOS_FREE=1 npx expo prebuild -p ios   → build for iPhone with a free Apple ID (no push entitlement)
module.exports = ({ config }) => {
  const plugins = [...(config.plugins ?? [])];
  // registered first so its mod runs last (mods execute in reverse order), after expo-notifications
  if (process.env.IOS_FREE === '1') plugins.unshift('./plugins/withoutPushEntitlement');
  return { ...config, plugins };
};
