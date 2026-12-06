// Shared by the Node scripts; mirrors src/projection.ts.
export function makeProjection(cfg, geoOrthographic) {
  const p = geoOrthographic().rotate([-cfg.lon0, -cfg.lat0]).scale(cfg.scale).translate([0, 0]).clipAngle(90);
  const [jx, jy] = p(cfg.jerusalem);
  return p.translate([cfg.jerusalemAt[0] - jx, cfg.jerusalemAt[1] - jy]);
}
