export const NOISE = /* glsl */ `
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .54*vn(p)+.27*vn(p*2.03+7.1)+.13*vn(p*4.1+3.7)+.06*vn(p*8.3+1.9);}
const vec3 INFY=vec3(.0003,.1845,.5089),NAVY=vec3(.0033,.0176,.0561),GOLD=vec3(.8714,.3663,0.);
`
