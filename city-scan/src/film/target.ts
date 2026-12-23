import { Matrix4, Vector3 } from "three";

/** The last lit window: 64th floor, south face of the Empire State Building. */
const WALL_MID = new Vector3(4.8, 0, 28.9);
export const NORMAL = new Vector3(-0.487, 0, 0.873).normalize();
export const RIGHT = new Vector3(NORMAL.z, 0, -NORMAL.x);
export const WINDOW = { width: 1.86, height: 2.46 };
export const TARGET = WALL_MID.clone().addScaledVector(RIGHT, -1.56).setY(239.905);
/** Local axes at the window: x right, y up, z out of the building. */
export const TARGET_MATRIX = new Matrix4().makeBasis(RIGHT, new Vector3(0, 1, 0), NORMAL).setPosition(TARGET);
