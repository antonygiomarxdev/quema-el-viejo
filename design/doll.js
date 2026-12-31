/* The viejo in 3D. Import the doll from here; each part has its own file in doll/ */
export { build, PIECES } from "./doll/pieces.js";
export { POWDER } from "./doll/powder.js";
export { FUSE, programOf, SHOW, SILENCE, turnAt, WISHES } from "./doll/program.js";
export { DollScene, FULL, isSideways, LIGHTS } from "./doll/scene.js";
export { CLOTH_COLORS, CLOTH_NAMES, DYES } from "./doll/shapes.js";
export { paintSky } from "./doll/sky.js";
export { isSoundAwake, isSoundOn, playSound, setSound, wakeSound } from "./doll/sound.js";
export { MOST_WISHES, Wishes } from "./doll/wishes.js";
