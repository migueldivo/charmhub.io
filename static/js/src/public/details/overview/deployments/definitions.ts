// What each number counts. Shown in tooltips and in the "About these
// numbers" note, so it's available without hovering.
export const DEFINITIONS = {
  deployments:
    "Each time Juju downloads this charm to deploy or refresh an application. " +
    "Includes automated testing (CI), so it isn't a count of production installs.",
  activeModels:
    "Juju models that checked this charm for updates, as a daily average. " +
    "Shows how many models currently run it.",
  jujuVersions:
    "The Juju version of the active models running this charm, averaged " +
    "over the last 7 days.",
};
