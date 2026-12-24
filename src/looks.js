// The three looks of space that you can choose in Settings: how colourful the skies are, and how strongly everything glows.
// A look never changes where things are: planets, rocks and stars keep their places.
import { settings } from './input.js';

const VIVID = {   // deep space, cloud, second cloud, bright veins, sunlight, how thick, a hue from the other side of the wheel, how much of a nova hangs around the sun
  ember: ['#3a1464', '#f0451c', '#ffab35', '#ffe9b0', '#ffdcae', 1.05, '#c22a86', .55], teal: ['#0b2f78', '#0aa6b4', '#45f2c4', '#e4fff2', '#fff0d2', 1, '#b04ae0', 0], violet: ['#241a86', '#8a35f0', '#ff58c4', '#ffd2f0', '#ffe6f6', 1.1, '#2496ff', 0], azure: ['#14308e', '#1f78ff', '#58d8ff', '#ecfbff', '#fff0d0', 1, '#b85cf4', 0], crimson: ['#3c0c5e', '#dc1a40', '#ff7a35', '#ffdca0', '#ffd0a6', 1.1, '#8a3cf4', 1],
  gold: ['#4a1f4e', '#ec8c26', '#ffd452', '#fffad4', '#ffeabc', 1, '#e8487c', .3], jade: ['#0a3f5e', '#18b866', '#b4f452', '#f8ffd4', '#fffbe0', 1, '#1c8cf0', 0], dusk: ['#1c2684', '#6a58f0', '#ff945c', '#ffe6c8', '#ffe0c0', 1.1, '#14b4d4', 0], pale: ['#34508e', '#86a8f4', '#ffc4dc', '#ffffff', '#fff6ee', 1, '#5cdce6', 0], void: ['#14205e', '#3448d4', '#8a62f0', '#ccd8ff', '#fff4e0', .8, '#e84c84', 0], rose: ['#3c1470', '#f050a4', '#ffb47c', '#fff2dc', '#ffe6d6', 1.05, '#4684ff', .5], dawn: ['#1c2a72', '#5a62d8', '#ff9a8c', '#fff0e0', '#ffe2c4', .95, '#3a9ad4', 0],
};
const CALM = {
  ember: ['#1a1230', '#a8452e', '#d08a52', '#f0d2a8', '#ffe2c0', 1, '#6a3a6a', .3], teal: ['#0c1c36', '#1c7480', '#4cb0a0', '#d0ece2', '#fff2dc', .95, '#4a4a86', 0], violet: ['#161440', '#5a3e9e', '#a05a9c', '#e6cce2', '#f6ecf6', 1, '#34589c', 0], azure: ['#0e1c40', '#2c5ea8', '#5a9ec4', '#d6e8f0', '#fff4e0', .95, '#54488c', 0], crimson: ['#1c1030', '#9a3040', '#c46a4a', '#f0cca8', '#ffdcc0', 1, '#4c3a7c', .55],
  gold: ['#1c1630', '#9a6a36', '#ccaa66', '#f0e4c4', '#fff0d0', .95, '#7a4458', .15], jade: ['#0c2030', '#2c7a58', '#88ac66', '#e2ecd0', '#fffbe6', .95, '#30608c', 0], dusk: ['#121838', '#4a4a94', '#b0745c', '#ecd8c8', '#ffe8d0', 1, '#2e6880', 0], pale: ['#1a2440', '#5c7098', '#a896a8', '#eef0f4', '#fff8f2', .9, '#4c7a88', 0], void: ['#0a1026', '#28386e', '#544a80', '#c4cce4', '#fff6e8', .7, '#643c5a', 0], rose: ['#1a1230', '#9a4a72', '#c8907a', '#eedccc', '#ffeee0', .95, '#3e5490', .25], dawn: ['#101a3e', '#3c4a8c', '#c48478', '#f0e0d4', '#ffe8d2', .85, '#2e6488', 0],
};
const VIVID_ROCK = { rock: ['#93807c', '#5e5068', '#c4ac98'], rust: ['#b8643c', '#6e3a40', '#eaa468'], ice: ['#8accf4', '#4e8cd0', '#ecfbff'], coal: ['#525274', '#323056', '#8482b4'], crystal: ['#6450c0', '#3c2c84', '#a896f8'], ember: ['#66343a', '#3e2030', '#a05848'] };
const CALM_ROCK = { rock: ['#7c716c', '#504a52', '#a69a8e'], rust: ['#90604a', '#583a38', '#b88a68'], ice: ['#94b8d0', '#6286a8', '#dceaf2'], coal: ['#44465a', '#2a2a3c', '#6c6e88'], crystal: ['#56508c', '#363060', '#8c84bc'], ember: ['#4c3034', '#30202a', '#7a4c42'] };

const VIVID_SKY = `void main(){ vec3 p = normalize(d), q = p + sd; float w1 = fbm(q * 1.5), w2 = fbm(q * 1.7 + 11.), n = fbm(q * 1.9 + vec3(w1, w2, w1) * 1.9), m = fbm(q * 3.6 + vec3(w2, n, w1) * 2.3), dk = fbm(q * 2.7 + n * 2.2 + 21.), hu = smoothstep(.4, .62, fbm(q * .9 + 33.) * .6 + w2 * .4); float bd = dot(p, ax) * 1.7, band = exp(-bd * bd), dens = smoothstep(.32, .78, n * .64 + band * .34) * th;
      // a soft wash of colour everywhere, like dusk, so space is never just black
      vec3 c = mix(c0, mix(c1, c4, hu), smoothstep(.15, 1.15, band * .6 + w1 * .7) * .42) * (.42 + .72 * band);
      // clouds in two hues, and a third one that takes over in places
      vec3 cl = mix(mix(c1, c2, smoothstep(.4, .64, m)), mix(c4, c2, smoothstep(.52, .74, m)), hu * .85); c += cl * (pow(dens, 1.5) * .95 + dens * .1);
      float ve = pow(rid(q * 2.2 + vec3(n, m, w1) * 1.6), 3.), b2 = smoothstep(.5, .82, m) * dens; c += c3 * ve * dens * dens * .7 + mix(c2, c3, b2 * .5) * b2 * b2 * 1.1;
      // lanes of dust, in the deep colour
      float ln = smoothstep(.47, .68, dk) * smoothstep(.1, .6, dens + .2); c = mix(c, c0 * .34, ln * .74);
      float s = max(dot(p, sun), 0.), an = acos(min(s, 1.)); c += sunC * (pow(s, 4.) * .13 + pow(s, 40.) * .4) * (.5 + dens);
      if (nv > 0.) { float R = .5 + (fbm(q * 2.6 + 5.) - .5) * .5, fl = pow(rid(q * 5. + vec3(m, n, w2) * 1.8), 2.5), sh = exp(-pow((an - R) / .085, 2.)); vec3 t = normalize(p - sun * dot(p, sun) + 1e-4); float ray = pow(vn(t * 9. + sd), 2.4) * smoothstep(R * 1.5, .1, an) * smoothstep(.0, .12, an); vec3 hot = mix(vec3(1., .07, .05), vec3(1., .5, .12), fl); c += nv * (hot * sh * (.22 + 1.5 * fl) + vec3(1., .16, .1) * (ray * .6 + smoothstep(R, 0., an) * .13) + vec3(1., .32, .4) * exp(-pow((an - R * 1.45) / .05, 2.)) * fl * .4); }
      float g = dot(c, vec3(.3, .55, .15)); c = max(mix(vec3(g), c, 1.12), 0.) * .62; gl_FragColor = vec4(c, 1.); }`;
const CALM_SKY = `void main(){ vec3 p = normalize(d), q = p + sd; float w1 = fb3(q * 1.1), w2 = fb3(q * 1.2 + 11.), n = fbm(q * 1.25 + vec3(w1, w2, w1) * 1.5), m = fb3(q * 1.9 + vec3(w2, n, w1) * 1.4), dk = fb3(q * 1.8 + n * 1.5 + 21.), hu = smoothstep(.42, .66, fb3(q * .8 + 33.)); float bd = dot(p, ax) * 1.7, band = exp(-bd * bd), dens = smoothstep(.3, .74, n * .66 + band * .3) * th;
      // deep space, a little lighter along the band
      vec3 c = mix(c0, c1, smoothstep(.25, 1.1, band * .6 + w1 * .7) * .3) * (.62 + .5 * band);
      // one soft cloud colour that leans gently to its neighbours, with calm dark sky left between the clouds
      vec3 cl = mix(mix(c1, c2, smoothstep(.42, .78, m) * .6), c4, hu * .45); c += cl * pow(dens, 1.6) * .95;
      float ve = pow(rid(q * 1.5 + vec3(n, m, w1)), 3.), b2 = smoothstep(.5, .85, m) * dens; c += (c3 * ve * .26 + c2 * b2 * .5) * dens * dens;
      // wide lanes of dust, in the deep colour
      c = mix(c, c0 * .22, smoothstep(.46, .74, dk) * smoothstep(.1, .7, dens + .15) * .65);
      float s = max(dot(p, sun), 0.), an = acos(min(s, 1.)); c += sunC * (pow(s, 5.) * .07 + pow(s, 40.) * .22) * (.5 + dens);
      if (nv > 0.) { float R = .46 + (fb3(q * 1.8 + 5.) - .5) * .4, fl = pow(rid(q * 3. + vec3(m, n, w2) * 1.2), 2.5), sh = exp(-pow((an - R) / .12, 2.)); vec3 hot = mix(vec3(.75, .14, .12), vec3(.9, .45, .2), fl); c += nv * (hot * sh * (.12 + .5 * fl) + vec3(.8, .22, .16) * smoothstep(R, 0., an) * .1); }
      c = max(c, 0.) * .62; gl_FragColor = vec4(c, 1.); }`;

const vivid = { name: 'Colourful', about: 'Bright skies in three colours, with strong light.', sky: VIVID_SKY, skies: VIVID, rocks: VIVID_ROCK, lava: [['#5a2c34', '#2c1424', '#90483c', '#ff6418'], ['#4a2c5a', '#241038', '#8a4a80', '#ff3a6a']], hot: 2.4, paint: 1, ink: 1,
  stars: [700, 1500, 2300], star: [.5, 7, 7], dust: [140, 220, 320], streak: .8, halo: [7200, .7], disc: [1500, 26], env: 1.15, amb: .012, sun: 5, rim: .55,
  glow: .62, split: .12, flare: [.34, .1], sat: 1.14, edge: .26, fire: [4.4, 2.4, .8], blush: [.8, .06, .3], blast: [[2.4, 2.1, 2], [.9, .6, .5]], flash: [260, 6, .55, .06], wave: [1.1, 1.1], bolt: [1.1, 1.6], lamp: [1, .85] };
const calm = { air: .74, name: 'Calm', about: 'Dark, quiet skies with soft light.', sky: CALM_SKY, skies: CALM, rocks: CALM_ROCK, lava: [['#5a2c34', '#2c1424', '#90483c', '#ff6418'], ['#4a2c5a', '#241038', '#6a4458', '#e8543a']], hot: 1.6, paint: .78, ink: .92,
  stars: [420, 800, 1200], star: [.35, 9, 5], dust: [90, 130, 180], streak: .45, halo: [6000, .42], disc: [1300, 20], env: 1.45, amb: .014, sun: 5, rim: .55,
  glow: .5, split: .045, flare: [.34, .1], sat: 1.02, edge: .34, fire: [3.2, 1.7, .85], blush: [.4, .07, .12], blast: [[1.7, 1.5, 1.4], [.6, .42, .35]], flash: [260, 6, .55, .06], wave: [.6, .55], bolt: [1.1, 1.6], lamp: [1, .85] };
const glow = { ...calm, air: .84, name: 'Calm, bright lights', about: 'Quiet skies, with lasers, blasts and the sun turned up.',
  halo: [6600, .62], disc: [1400, 26], sun: 5.4, rim: .7, glow: .68, flare: [.5, .17], sat: 1.07, fire: [4, 2, .84], blast: [[2.1, 1.8, 1.7], [.95, .62, .5]], flash: [340, 8.5, .65, .07], wave: [.75, .55], bolt: [1.75, 1.8], lamp: [1.4, 1.35] };
export const LOOKS = { vivid, calm, glow };
export const look = () => LOOKS[settings.light] || glow;
