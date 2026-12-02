// Free Apple ID ("Personal Team") signing can't include the Push Notifications capability.
// With IOS_FREE=1 we strip it so Xcode can sign the app for free. Local notifications
// (vakat + podsjetnici) still work; partner nudges arrive through the in-app feed instead.
const { withEntitlementsPlist, withInfoPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  config = withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
  return withInfoPlist(config, (c) => {
    const modes = (c.modResults.UIBackgroundModes || []).filter((m) => m !== 'remote-notification');
    if (modes.length) c.modResults.UIBackgroundModes = modes;
    else delete c.modResults.UIBackgroundModes;
    return c;
  });
};
