// What each number counts. Shown in tooltips and in the "About these
// numbers" note, so it's available without hovering.
export const DEFINITIONS = {
  deployments:
    "Each time Juju downloads this charm to deploy or refresh an application. " +
    "Includes automated testing (CI), so it isn't a count of production installs.",
  activeModels:
    "How many Juju models are running this charm. Juju checks Charmhub for " +
    "updates to deployed charms every day, so each model is counted once a " +
    "day. Shown as a daily average.",
  jujuVersions:
    "The Juju versions that the active models running this charm use, " +
    "averaged over the last 7 days.",
};
