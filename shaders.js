"use strict";

Lumen.shaders = {
  vertex: `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 details;
layout(location=3) in mat4 model;
layout(location=7) in vec4 tint;
layout(location=8) in vec4 state;
uniform mat4 view;
uniform float clock;
uniform vec4 contact;
out vec3 world;
out vec3 local;
out vec3 nrm;
out vec2 aux;
flat out vec4 color;
flat out vec4 data;

void main() {
  vec3 p = position;
  if (state.x == 2.0 || state.x == 3.0 || state.x == 5.0 || state.x == 22.0) {
    float t = clock * 1.6 + state.y;
    p *= 1.0 + 0.028 * sin(p.y * 4.8 + t) * cos(p.x * 3.7 + p.z * 5.1 - t * 0.73);
  }
  if (state.x == 1.0) {
    p.z += 0.038 * sin(p.x * 3.0 + state.y + clock * 0.8) * p.y;
  }
  if (state.x == 12.0) p *= 1.0 + 0.042 * sin(clock * 1.8);
  if (state.x == 13.0 && details.y > 0.9 && state.z > -0.9) {
    p.x += smoothstep(0.97, 1.96, p.y) * 0.57 * sin(clock * 5.6 + model[3].x * 0.29 + p.y);
  }
  if (state.x == 26.0) {
    p.y += 0.14*sin(position.x*0.63-state.y*3.4+position.z*0.58) + 0.25*cos(position.x*0.3-state.y*1.62);
  }
  if (state.x == 15.0) {
    float beat = pow(max(0.0, sin(clock * 6.2 - model[3].x * 0.035)), 4.0);
    p.xy *= 1.0 + 0.095 * beat;
    p.z *= 1.0 - 0.05 * beat;
  }
  if (state.x == 19.0) {
    float beat = pow(max(0.0,sin(clock*7.29 + (position.z+model[3].z)*0.032)),4.0);
    float stretch = state.y == 3.0 ? -3.1 : state.y == 0.0 ? 0.98 : 0.08;
    float angle = details.x * 0.39269908;
    p.xy += stretch * max(details.y,0.0) * beat * vec2(cos(angle),sin(angle));
  }
  if (state.x == 20.0) {
    float open = smoothstep(-0.25,0.55,sin(clock*7.29 + state.y));
    p.xy *= 1.0 - 0.26 * (1.0-open) * details.y;
    p.z -= 0.12 * open * details.y;
  }
  mat3 m = mat3(model);
  // Fold the projecting branches on the contact face away from the other
  // cell. Keep the membrane and its protein attachment sites in place.
  if (state.x == 3.0 && contact.w > 0.0) {
    vec3 axis = (contact.xyz - model[3].xyz) * m;
    axis /= max(length(axis), 0.0001);
    p -= axis * max(0.0, dot(p, axis) - 1.15) * 0.94;
  }
  vec3 scale2 = vec3(dot(m[0],m[0]), dot(m[1],m[1]), dot(m[2],m[2]));
  nrm = normalize(m * (normal / max(vec3(0.0001), scale2)));
  world = (model * vec4(p, 1.0)).xyz;
  local = position;
  aux = details;
  color = tint;
  data = state;
  gl_Position = view * vec4(world, 1.0);
}`,
  fragment: `#version 300 es
precision highp float;
precision highp sampler3D;
in vec3 world;
in vec3 local;
in vec3 nrm;
in vec2 aux;
flat in vec4 color;
flat in vec4 data;
uniform vec3 eye;
uniform float clock;
uniform sampler3D volume;
uniform vec3 gate;
uniform vec3 aperture;
uniform vec3 focus;
uniform vec4 scan;
uniform float tissue;
uniform float circulation;
uniform bool cutaway;
uniform bool dissection;
uniform bool journey;
uniform float survey;
uniform vec3 tissueFog;
out vec4 pixel;

float sat(float x) { return clamp(x, 0.0, 1.0); }
float noise(vec3 p) { return texture(volume, (p + 0.5) / 64.0).r; }
float sq(float x) { return x*x; }
vec2 random2(vec2 p) {
  p.x = mod(p.x, 16.0);
  vec3 s = fract(vec3(p.xyx)*vec3(0.1031,0.11369,0.13787));
  s += dot(s,s.yzx + 19.19);
  return fract((s.xx + s.yz)*s.zy);
}
// Endothelial tile centers, borders and pigmentation in unwrapped vessel coordinates.
vec3 tiles(vec2 uv) {
  vec2 cell = floor(uv), f = fract(uv);
  float d1 = 10.0, d2 = 10.0, id = 0.0;
  for (int y=-1;y<=1;y++) {
    for (int x=-1;x<=1;x++) {
      vec2 k = vec2(float(x), float(y));
      vec2 j = random2(cell+k);
      vec2 d = k + 0.2 + j*0.6 - f;
      float d0 = dot(d,d);
      if (d0 < d1) { d2 = d1; d1 = d0; id = j.x; }
      else d2 = min(d2,d0);
    }
  }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), id);
}
vec3 perturb(vec3 n, float height, float amount) {
  vec3 dx = dFdx(world), dy = dFdy(world);
  vec3 a = cross(dy, n), b = cross(n, dx);
  float det = dot(dx, a);
  vec3 gradient = dFdx(height)*a + dFdy(height)*b;
  return normalize(n * max(abs(det),0.00000001) - amount * sign(det) * gradient);
}
float spec(vec3 n, vec3 v, vec3 l, float gloss) {
  return pow(sat(dot(n, normalize(v+l))), gloss);
}
vec3 fogColor(vec3 d, float blue) {
  float shaft = sq(sat(0.6 - d.z * 0.4 - d.x * 0.3));
  if (journey) {
    float light = pow(sat(dot(d, normalize(vec3(-0.3,0.6,-0.7)))), 5.0);
    return tissueFog * (0.38 + 0.41 * shaft + 0.4 * d.y) + vec3(0.03,0.24,0.24) * light;
  }
  if (dissection) return mix(vec3(0.016,0.035,0.068),vec3(0.07,0.21,0.25),
    sat(0.4+0.26*shaft+0.31*d.y));
  if (circulation >= 0.0) {
    if (cutaway) return vec3(0.028,0.059,0.097)*(1.0+0.52*shaft);
    vec3 plasma = mix(vec3(0.13,0.022,0.077),vec3(0.27,0.032,0.061),circulation);
    return plasma * (0.67+0.43*shaft);
  }
  vec3 warm = mix(vec3(0.15,0.012,0.052),vec3(0.56,0.115,0.147),shaft);
  return mix(warm, tissueFog * (1.12 + d.y * 0.48), blue);
}
void main() {
  vec3 V = normalize(eye-world);
  float depth = distance(eye,world);
  float gDist = distance(world,gate);
  vec3 N = normalize(nrm);
  int kind = int(data.x+0.1);
  if ((kind==0 || kind==10 || kind==19) && cutaway && dot(N,V)>-0.07) discard;
  if (kind==7 && cutaway) discard;
  if (kind==9) {
    float through = 1.0-smoothstep(6.4,9.5,distance(eye-V*distance(eye,gate),gate));
    pixel = vec4(fogColor(-V,max(tissue,through)),1.0);
    return;
  }
  if (dot(N,V)<0.0) N = -N;
  vec3 L = normalize(vec3(-0.48,0.82,0.42));
  vec3 back = normalize(vec3(0.44,0.65,-0.63));
  float seed = data.y;
  float glow = data.z;
  float a = color.a;
  vec3 albedo = color.rgb;
  vec3 rgb;
  vec3 t = local + seed;
  float rim = 1.0 - sat(dot(V,N));
  float k = noise(t * 5.3);
  float fine = noise(t * 28.2);
  float tex = 0.55*k + 0.30*fine + 0.15*noise(t*53.6);
  float light = dot(N,L);
  float haze = tissue;
  float z = world.z;
  float bend = smoothstep(0.0,1.0,(4.0-z)/56.0);
  vec2 center = vec2(-33.0,-4.0)*bend+vec2(1.8*sin(0.046*z),1.1*sin(0.084*z));
  vec2 delta = world.xy-center;
  // In a close-up, cut back foreground fibers to the farther participant.
  if (kind==4 && (journey ? depth < distance(eye,focus)+4.0 : length(delta)<22.0)) discard;
  if ((kind==25 || kind==26) && depth < distance(eye,focus)-1.0 &&
      length(cross(eye-focus,V)) < 6.0) discard;
  if (circulation < 0.0 && !cutaway && kind!=0 && kind!=1 && kind!=6) haze = max(tissue,smoothstep(21.0,31.0,length(delta)));

  if (kind == 23) {
    float face = sat(0.47 + 0.53 * dot(N,L));
    float base = smoothstep(-0.04,0.68,local.z);
    vec3 protein = mix(albedo*vec3(0.35,0.41,0.49),albedo,0.17 + 0.83*base);
    rgb = protein*(0.32+0.67*face+0.12*aux.y+0.2*rim*rim);
    rgb += vec3(1.0,0.97,0.88)*(0.54*spec(N,V,L,30.0)+0.2*spec(N,V,back,15.0));
    rgb += albedo * (0.14*base+0.23*sq(rim)+0.19*sat(glow));
    rgb *= 1.0 + glow*0.58;
    rgb += smoothstep(1.08,1.3,aux.y)*vec3(0.73,0.38,0.06);
  } else if (kind == 19) {
    float muscle = step(2.5,seed);
    float capillary = 1.0-step(0.1,abs(seed-2.0));
    float grain = noise(world * 0.22) + 0.34*noise(world * 0.91);
    float fibers = noise(world * vec3(0.77,0.77,0.15));
    float pulse = pow(max(0.0,sin(clock*7.29+z*0.032)),4.0);
    vec2 uv = vec2(aux.x,z/18.6) + 0.27*vec2(grain,noise(world*0.15-6.0));
    vec3 cell = tiles(uv);
    float border = 1.0-smoothstep(0.012,0.093,cell.y);
    float nucleus = 1.0-smoothstep(0.016,0.236,cell.x);
    float ridge = exp(-sq((cell.y-0.12)*12.0));
    float ribbon = sin(7.0*aux.x + 0.09*z + 2.5*grain);
    float skin = 0.29*grain + 0.22*fibers + 0.026*ribbon;
    skin += (0.21*nucleus+0.05*ridge-0.092*border) * (1.0-0.7*muscle);
    N = perturb(N,skin,1.18);
    float warmth = 0.14 + 0.62*grain + 0.24*cell.z + 0.17*ribbon*muscle;
    float broad = sat(0.53+0.37*dot(N,L)+0.21*dot(N,back));
    vec3 base = mix(vec3(0.068,0.012,0.045),albedo,0.23+0.49*warmth);
    rgb = base*(0.36+0.71*broad+0.24*grain+0.17*sat(dot(N,V)));
    rgb *= 1.0-(0.27*border+0.35*nucleus-0.12*ridge)*(1.0-0.8*muscle);
    rgb += vec3(0.59,0.14,0.08)*(0.23*sq(rim)+0.2*sq(sat(dot(N,back))))*warmth;
    rgb += vec3(1.0,0.54,0.47)*(0.51*spec(N,V,L,33.0)+0.38*spec(N,V,back,21.0));
    rgb += vec3(0.23,0.06,0.055)*(0.23*tex+0.61*pulse*(1.0-step(0.1,seed)));
    float ridgeLight = max(-aux.y,0.0);
    rgb += vec3(0.79,0.29,0.18)*ridgeLight*(0.39+0.41*grain+0.32*rim);
    rgb += capillary*vec3(0.29,0.09,0.06)*grain;
    rgb *= mix(0.52,1.0,smoothstep(0.0,11.0,depth));
  } else if (kind == 20) {
    float fold = noise(world*0.57);
    N = perturb(N,fold,0.15);
    rgb = albedo*(0.39+0.26*fold+0.42*sat(dot(N,L))) + vec3(0.46,0.27,0.26)*rim;
    rgb += vec3(0.33,0.22,0.18)*(smoothstep(0.90,1.0,aux.x)+spec(N,V,L,19.0));
  } else if (kind == 21) {
    if (!dissection) {
      if (cutaway && dot(delta,V.xy)>0.0) discard;
      if (length(delta)<27.0 && length(vec2((atan(delta.y,delta.x)-aperture.x)*20.0,
          (z-aperture.y)*1.32))<aperture.z) discard;
    }
    float grain = noise(world*0.68)*0.62 + noise(world*3.4)*0.38;
    N = perturb(N,grain,0.13);
    vec3 base = mix(albedo,albedo*vec3(0.53,0.36,0.72),0.9*aux.y);
    rgb = base * (0.43+0.57*sat(dot(N,L))+0.28*grain+0.32*sq(rim)) * aux.x;
    rgb += (0.34*spec(N,V,L,24.0)+0.28*spec(N,V,back,14.0))*vec3(0.99,0.97,0.94);
    rgb += (0.12*tex+0.16*rim)*albedo;
    rgb *= 1.0 + glow;
  } else if (kind == 22) {
    float granule = noise(t*14.0 + 0.13*sin(clock*1.3));
    float layer = noise(t*3.1) + 0.22*noise(t*7.0);
    float folds = 1.0-smoothstep(0.01,0.103,abs(layer-0.55));
    N = perturb(N,0.49*granule+0.32*tex+0.19*folds,0.066);
    float lit = 0.34+0.61*sat(0.29+dot(N,L))+0.16*tex;
    vec3 tint = mix(albedo*vec3(0.31,0.19,0.42),albedo,smoothstep(0.21,0.81,layer));
    rgb = tint*lit*aux.x + albedo*(0.24*folds+0.36*sq(rim)+0.18*granule+0.11*aux.y);
    rgb += vec3(0.95,0.87,0.76)*(0.37*spec(N,V,L,31.0)+0.22*spec(N,V,back,23.0));
    rgb += albedo*glow*(0.11+0.35*pow(rim,2.4));
    rgb = mix(rgb, mix(vec3(0.96,0.76,0.58),vec3(1.0,0.98,0.73),glow),smoothstep(0.8,0.99,aux.y));
  } else if (kind == 0) {
    float angle = atan(delta.y,delta.x);
    float mouth = length(vec2((angle-aperture.x)*20.0,(z-aperture.y)*1.32))-aperture.z;
    if (mouth < 0.0) discard;
    float fibril = noise(world*vec3(0.82,0.82,0.21));
    float coarse = noise(world*0.155);
    float ripple = noise(world*1.9);
    vec2 uv = vec2(angle*2.546479,z/16.2);
    uv += vec2(coarse+0.23*fibril, noise(world*0.129+41.0)) * 0.39;
    vec3 cell = tiles(uv);
    float edge = 1.0-smoothstep(0.005,0.098,cell.y);
    float lip = exp(-sq((cell.y-0.103)*12.0));
    float nucleus = 1.0-smoothstep(0.04,0.26,cell.x);
    float grain = 0.58*coarse+0.29*fibril+0.13*ripple;
    N = perturb(N,grain - 0.072*edge + 0.14*nucleus,1.52);
    float lit = 0.56+0.22*dot(N,L)+0.28*grain;
    vec3 dark = vec3(0.076,0.011,0.057);
    vec3 coral = vec3(0.585,0.092,0.154);
    float c = sat(0.06+0.49*grain+0.27*cell.z+0.16*sin(z*0.24+angle)+0.12*cos(4.0*angle));
    rgb = mix(dark,coral,c) * (lit+0.3*grain);
    rgb *= 1.0-0.41*edge-0.33*nucleus + 0.12*lip;
    rgb += vec3(0.55,0.125,0.095)*pow(sat(dot(N,back)),3.0)*grain;
    rgb += vec3(0.8,0.28,0.3)*(0.29*spec(N,V,back,19.0)+0.22*spec(N,V,L,22.0));
    rgb += vec3(0.102,0.029,0.041) * (ripple+tex+lip-0.98);
    rgb *= (0.82+0.25*aux.x)*(0.5+0.5*smoothstep(2.0,18.0,depth));
    rgb += exp(-max(0.0,mouth)*0.19)*vec3(0.06,0.46,0.43)*(0.4+grain);
    if (tissue > 0.4) rgb *= 1.0-0.25*tissue;
  } else if (kind == 1) {
    N = perturb(N,tex,0.022);
    float face = dot(N,L);
    float r = pow(rim,2.0);
    float bounce = pow(sat(dot(N,back)),2.8);
    float diffuse = smoothstep(-0.65,0.97,face);
    rgb = mix(vec3(0.22,0.002,0.037),vec3(1.0,0.129,0.104),diffuse);
    rgb *= albedo * (0.72+0.31*aux.y) * (0.94+0.12*tex);
    rgb += (0.075+0.53*bounce)*vec3(0.9,0.28,0.124);
    rgb += vec3(0.92,0.15,0.11)*r*(0.48+sat(face)*0.78);
    rgb += vec3(1.0,0.65,0.52)*(0.68*spec(N,V,L,37.0)+0.68*spec(N,V,back,45.0));
    rgb += vec3(0.73,0.28,0.2)*spec(N,V,normalize(vec3(0.65,0.52,0.58)),18.0);
    rgb += vec3(0.32,0.14,0.19)*spec(N,V,vec3(-0.9,-0.1,0.4),16.0);
    rgb *= 1.0-0.18*sq(1.0-aux.y);
    if (circulation >= 0.0) rgb *= mix(vec3(0.77,0.69,0.88),vec3(1.0),sat((albedo.r-0.62)/0.43));
    haze = cutaway ? 0.18 : tissue;
  } else if (kind == 2 || kind == 3) {
    float clumps = noise(t*3.35) + 0.35*k;
    float fleck = smoothstep(0.46,0.84,fine);
    float core = smoothstep(0.24,0.85,clumps);
    N = perturb(N, tex, kind==3 ? 0.088 : 0.055);
    float diffuse = 0.26+0.66*sat(0.42+0.6*dot(N,L));
    vec3 tint = mix(albedo*vec3(0.29,0.36,0.57),albedo,0.16+0.84*core);
    tint = mix(tint,vec3(1.0),0.16*fleck+0.24*aux.y);
    rgb = tint*diffuse*(0.72+0.52*tex) * aux.x;
    rgb += albedo*(0.23*sat(dot(N,back))+0.12*fleck+0.17*aux.y);
    rgb += (0.19*spec(N,V,L,15.0)+0.36*spec(N,V,back,25.0))*vec3(0.83,0.98,1.0);
    rgb += pow(rim,2.3)*mix(albedo,vec3(1.0),0.35)*0.52;
    rgb += glow*albedo*(0.28+0.37*rim);
    if (kind==3) {
      float ridge = 1.0-smoothstep(0.0,0.11,abs(noise(local*12.7+seed)-0.52));
      rgb = rgb*(0.77+0.12*ridge) + vec3(0.017,0.046,0.07) + albedo*0.06*fleck;
      rgb += 0.12*sq(rim)*vec3(0.76,0.98,1.0);
      if (dissection) rgb *= 0.79;
    }
  } else if (kind == 4) {
    rgb = albedo*(0.24+0.47*sat(light)+0.19*tex+0.24*rim+0.12*aux.y);
    rgb += 0.35*spec(N,V,L,18.0)+0.2*spec(N,V,back,22.0);
  } else if (kind == 5) {
    rgb = albedo*(0.49+0.79*sat(light)+0.21*tex+0.86*aux.y)*aux.x;
    rgb += albedo*(0.42*rim+0.25*sin(clock*3.0+seed)+0.31)+0.21*aux.y;
  } else if (kind == 6) {
    float spots = noise(world*vec3(2.0,1.0,1.5));
    N = perturb(N,spots,0.25);
    rgb = mix(vec3(0.21,0.11,0.17),vec3(0.19,0.96,0.86),aux.y+0.07*spots);
    rgb *= 0.42 + 0.46*sat(dot(N,L))+0.24*rim+0.45*spots;
    rgb += vec3(0.2,0.43,0.52)*(pow(rim,3.0)+spec(N,V,L,13.0));
    rgb += vec3(0.52,0.82,0.81)*smoothstep(0.65,0.95,aux.y)*(0.96+0.17*sin(clock*2.0+world.z));
  } else if (kind == 7) {
    N = perturb(N,tex,0.69);
    rgb = albedo*(0.12+0.29*tex+0.34*sat(dot(N,L))+0.33*rim);
    rgb += 0.17*vec3(0.26,0.84,0.97)*spec(N,V,L,9.0);
  } else if (kind == 10) {
    // Blue endfoot mosaic on the outer surface of the perivascular sleeve.
    vec2 uv = vec2(atan(delta.y,delta.x)*5.092958, z/11.5);
    float grain = noise(world*0.21) + 0.32*noise(world*0.92);
    vec3 cell = tiles(uv + 0.51*vec2(grain,noise(world*0.28)));
    float seam = 1.0-smoothstep(0.02,0.13,cell.y);
    float edge = exp(-sq((cell.y-0.09)*18.0));
    N = perturb(N,grain-0.2*seam,0.56);
    vec3 hue = mix(vec3(0.09,0.13,0.36),vec3(0.11,0.56,0.65),cell.z*0.72+0.28*grain);
    rgb = hue*(0.52 + 0.27*sat(dot(N,L)) + 0.38*grain - 0.36*seam);
    rgb += vec3(0.21,0.66,0.75)*(0.32*edge+0.36*rim*rim+0.32*spec(N,V,L,24.0));
    rgb += 0.08*vec3(0.12,0.42,0.77)*sin(z*0.32+clock*0.64);
  } else if (kind == 11) {
    // Opaque somata, branching processes and a traveling light along myelin segments.
    float sheath = step(0.59,aux.y) * (1.0-step(0.65,aux.y));
    float impulse = exp(-sq((fract(0.47*local.z - clock*0.32 + seed*0.23)-0.5)*17.0));
    float centerGlow = (1.0-smoothstep(0.04,0.88,rim))*(1.0-step(0.2,aux.y));
    N = perturb(N,tex,0.044);
    rgb = albedo*(0.28+0.46*sat(dot(N,L))+0.32*tex+0.55*rim*rim+0.16*aux.y);
    rgb += vec3(1.0,0.86,0.69)*centerGlow*(0.21+0.42*tex);
    rgb += (0.23+0.37*sheath)*spec(N,V,back,19.0);
    rgb += vec3(0.49,0.86,1.0)*impulse*sheath;
    rgb += vec3(0.21,0.16,0.1)*step(0.96,aux.y);
  } else if (kind >= 12 && kind <= 17) {
    float grain = noise(t*11.0);
    N = perturb(N,grain,0.058);
    float diffuse = 0.34+0.58*sat(dot(N,L))+0.25*grain+0.22*rim;
    float shine = 0.22*spec(N,V,L,18.0)+0.16*spec(N,V,back,32.0);
    rgb = albedo*diffuse*aux.x + shine;
    if (kind == 12) {
      vec3 vein = mix(vec3(0.66,0.12,0.27),vec3(0.34,0.12,0.39),grain);
      rgb = mix(rgb,vein*diffuse,step(0.9,aux.y)) + vec3(1.0,0.71,0.52)*0.37*rim*rim;
      rgb += vec3(0.26,0.08,0.06)*smoothstep(0.26,0.46,aux.y);
    } else if (kind == 13) {
      rgb = mix(rgb,vec3(0.66,1.0,0.91)*diffuse,aux.y);
      rgb *= 0.73+0.27*smoothstep(-0.2,1.6,local.y);
    } else if (kind == 14) {
      vec3 epithelial = tiles(vec2(atan(local.z,local.x)*2.546479,local.y*7.0));
      rgb *= 0.74+0.28*smoothstep(0.004,0.086,epithelial.y)+0.12*epithelial.z;
      rgb += 0.24*vec3(0.98,0.66,0.25)*smoothstep(0.5,0.97,local.y);
    } else if (kind == 15) {
      float stripe = local.z*75.4+grain*0.42;
      rgb *= 0.77+0.14*sin(stripe)+0.08*sin(stripe*2.0);
      rgb *= 1.0-0.54*smoothstep(0.9,1.0,cos(stripe/6.0));
      rgb = mix(rgb,vec3(0.31,0.11,0.29)*diffuse,aux.y);
    } else if (kind == 16) {
      rgb = mix(rgb,vec3(0.46,0.14,0.33)*diffuse,aux.y);
    } else {
      rgb += 0.32*rim*rim + vec3(0.73,0.52,0.2)*aux.y;
    }
  } else if (kind == 25) {
    float tissueNoise = noise(world*0.21) + 0.3*noise(world*0.92);
    float bands = sin(32.0*aux.x + 6.0*tissueNoise + 0.7*world.z);
    N = perturb(N,tissueNoise+0.04*bands,0.27);
    float diffuse = 0.24+0.43*sat(dot(N,L))+0.27*tissueNoise+0.08*bands;
    rgb = albedo*(diffuse+0.2*aux.y+0.3*rim*rim);
    rgb += vec3(1.0,0.89,0.73)*(0.22*spec(N,V,L,24.0)+0.18*spec(N,V,back,18.0));
    rgb += albedo*aux.y*0.17*sat(sin(world.x*0.6+clock*0.75));
  } else if (kind == 26) {
    vec3 v = vec3(world.x-seed*5.45,world.y,world.z);
    float streaks = noise(v*vec3(0.19,0.81,0.68)) + 0.31*noise(v*1.46);
    N = perturb(N,streaks,0.15);
    rgb = albedo*(0.43+0.41*sat(dot(N,L))+0.48*streaks+0.28*rim);
    rgb += vec3(0.93,1.0,0.82)*(0.5*spec(N,V,L,32.0)+0.42*spec(N,V,back,22.0)+0.25*sq(rim));
    a *= 0.34 + 0.35*streaks + 0.29*rim;
  } else if (kind == 24) {
    float pole = smoothstep(-0.45,0.78,local.y);
    float granules = smoothstep(0.36,0.76,noise(local*6.0+0.015*clock));
    N = perturb(N,tex+0.4*pole*granules,0.042);
    vec3 base = mix(albedo*vec3(0.23,0.38,0.64),albedo,pole);
    if (aux.y>0.9) base=vec3(0.94,0.92,0.56);
    else if (aux.y>0.1) base=vec3(0.21,0.18,0.34);
    rgb=base*(0.44+0.54*sat(dot(N,L))+0.25*tex+0.25*granules*pole);
    rgb+=vec3(0.64,1.0,0.92)*(0.46*spec(N,V,L,30.0)+0.29*sq(rim));
  } else if (kind == 18) {
    N = perturb(N,tex,0.064);
    vec3 badge = mix(albedo,vec3(1.0,0.46,0.13),aux.y);
    rgb = badge * (0.35 + 0.52*sat(dot(N,L)) + 0.26*tex + 0.23*rim);
    rgb += vec3(1.0,0.82,0.56)*(0.44*spec(N,V,L,23.0)+0.18*spec(N,V,back,16.0));
    rgb += badge * glow * (0.09+0.21*rim);
  } else {
    rgb = albedo*(0.72+0.49*sat(light)+0.4*rim)+0.14;
  }
  if (circulation < 0.0 && !dissection && !journey && kind!=3 && kind!=18 && kind!=22 && kind!=23) {
    rgb += vec3(0.04,0.22,0.21)*exp(-sq(gDist/12.4));
    rgb += vec3(0.26,0.078,0.019)*exp(-sq(distance(world,focus)/9.5))*tissue;
  }
  float fogDist = max(0.0,depth-9.0);
  float attenuation = exp(-sq(fogDist*(cutaway?0.0058:circulation>=0.0?0.0068:mix(0.015,0.017,haze))));
  if (dissection) attenuation = 1.0;
  if (journey) attenuation = exp(-sq(fogDist*0.022));
  if (survey > 0.0) attenuation = exp(-sq(max(0.0,depth-survey)*0.027));
  if (kind==6) attenuation = max(0.82,attenuation);
  rgb = mix(fogColor(-V,haze),rgb,attenuation);
  if (scan.w>0.0) {
    float s = abs(distance(scan.xyz,world)-scan.w);
    rgb += vec3(0.22,0.81,0.89)*exp(-0.52*s)*(1.0-smoothstep(68.0,95.0,scan.w))*(kind==22 ? 0.34 : 1.0);
  }
  pixel = vec4(rgb, a);
}`,
  pointVertex: `#version 300 es
precision highp float;
layout(location=0) in vec4 pos;
layout(location=1) in vec4 tint;
uniform mat4 view;
uniform float size;
out vec4 shade;
void main() {
  gl_Position = view*vec4(pos.xyz,1.0);
  float z = gl_Position.w;
  gl_PointSize = clamp(pos.w*size/max(0.3,z),1.2,480.0);
  shade = tint;
  shade.a *= smoothstep(0.2,3.5,z)*(1.0-smoothstep(71.0,170.0,z));
}`,
  pointFragment: `#version 300 es
precision highp float;
in vec4 shade;
out vec4 pixel;
void main() {
  vec2 q = gl_PointCoord*2.0 - 1.0;
  float r = dot(q,q);
  if (r>1.0) discard;
  float light = exp(-4.6*r) * (1.0-r);
  pixel = vec4(shade.rgb, shade.a*light);
}`
};
