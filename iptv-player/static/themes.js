// Ten looks: colours, layout and an original illustration each. Everything here is static markup.
const THEMES = (() => {
  // A football as a truncated icosahedron projected onto a sphere.
  function ball(cx, cy, r, o = {}) {
    const g = (1 + Math.sqrt(5)) / 2, V = [], unit = p => { const l = Math.hypot(...p); return p.map(x => x / l); };
    for (const a of [-1, 1]) for (const b of [-g, g]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
    const near = (a, b) => Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < .01;
    const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), [rx, ry] = o.rot || [.45, .3];
    const turn = p => { let [x, y, z] = unit(p); [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]; [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), z * Math.cos(ry) - x * Math.sin(ry)]; return [x, y, z]; };
    const ring = (c, pts) => {
      const n = unit(c), u = unit(mix(pts[0], c.map(x => 0), 0).map((x, i) => x - n[i] * pts[0].reduce((s, y, k) => s + y * n[k], 0)));
      const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], ang = p => Math.atan2(p.reduce((s, x, i) => s + x * w[i], 0), p.reduce((s, x, i) => s + x * u[i], 0));
      return pts.sort((a, b) => ang(a) - ang(b));
    };
    const face = (pts, fill) => {
      if (turn(pts.reduce((s, p) => s.map((x, i) => x + p[i]), [0, 0, 0]))[2] < -.25) return '';
      const out = [];
      pts.forEach((p, i) => { for (let t = 0; t < 1; t += .25) { let [x, y, z] = turn(mix(p, pts[(i + 1) % pts.length], t)); if (z < 0) { const l = Math.hypot(x, y); x /= l; y /= l; } out.push((cx + x * r).toFixed(1) + ' ' + (cy + y * r).toFixed(1)); } });
      return `<path d="M${out.join('L')}Z" fill="${fill}"/>`;
    };
    let hex = '', pent = '';
    V.forEach((a, i) => {
      const nb = V.filter(b => near(a, b));
      pent += face(ring(a, nb.map(b => mix(a, b, 1 / 3))), o.dark || '#15181f');
      V.forEach((b, j) => V.forEach((c, k) => { if (i < j && j < k && near(a, b) && near(b, c) && near(a, c))
        hex += face([mix(a, b, 1 / 3), mix(a, b, 2 / 3), mix(b, c, 1 / 3), mix(b, c, 2 / 3), mix(c, a, 1 / 3), mix(c, a, 2 / 3)], o.light || '#f4f5f7'); }));
    });
    const id = 'b' + Math.round(cx) + Math.round(r);
    return `<radialGradient id="${id}" cx=".35" cy=".28" r=".8"><stop stop-color="#fff" stop-opacity="${o.flat ? 0 : .4}"/><stop offset=".45" stop-color="#000" stop-opacity="${o.flat ? 0 : .06}"/><stop offset="1" stop-color="${o.shade || '#000'}" stop-opacity="${o.flat ? 0 : .8}"/></radialGradient>
      <g stroke="${o.seam || '#8b909c'}" stroke-width="${o.w || Math.max(1, r / 70)}" stroke-linejoin="round">${hex}${pent}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`;
  }
  const R = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const many = (n, seed, f) => { const r = R(seed); return Array.from({length: n}, (_, i) => f(r, i)).join(''); };
  const lin = (id, a, b, attr = 'x2="0" y2="1"', mid = '') => `<linearGradient id="${id}" ${attr}><stop stop-color="${a}"/>${mid}<stop offset="1" stop-color="${b}"/></linearGradient>`;
  const glow = (id, c, o = .8) => `<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const blur = (id, n) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
  const sky = c => `<rect width="1420" height="420" fill="${c}"/>`;
  const bokeh = (n, seed, colors, y0, y1, max) => many(n, seed, r => `<circle cx="${(r() * 1420).toFixed()}" cy="${(y0 + r() * (y1 - y0)).toFixed()}" r="${(2 + r() * max).toFixed(1)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${(.15 + r() * .5).toFixed(2)}"/>`);
  const beam = (x, tx, w, id) => `<path d="M${x} -10 ${tx - w} 420H${tx + w}Z" fill="url(#${id})"/>`;

  const royal = () => {
    const cup = `<g transform="translate(985 66) scale(.86)"><ellipse cx="0" cy="330" rx="210" ry="34" fill="#2b0f4a"/><path d="M-210 330v60h420v-60q-210 60-420 0Z" fill="#1c0833"/><ellipse cx="0" cy="326" rx="210" ry="32" fill="#4c1d80"/>
      <path d="M-86 40C-170 30-164 150-52 168M86 40C170 30 164 150 52 168" fill="none" stroke="url(#ro-m)" stroke-width="17"/><path d="M-94 14H94C94 130 58 194 18 206L22 262H-22L-18 206C-58 194-94 130-94 14Z" fill="url(#ro-m)"/>
      <ellipse cx="0" cy="14" rx="94" ry="17" fill="#7d4d06"/><ellipse cx="0" cy="14" rx="94" ry="17" fill="none" stroke="#fff1b8" stroke-width="4"/><path d="M-70 40Q-62 140-24 182" stroke="#fffbe6" stroke-width="10" stroke-linecap="round" fill="none" opacity=".75"/>
      <path d="M-24 262h48l14 26h-76Z" fill="url(#ro-m)"/><path d="M-62 288H62L74 324H-74Z" fill="#241038"/><path d="M-62 288H62" stroke="#ffd978" stroke-width="4"/><path d="m0 66 13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4Z" fill="#8a5608"/></g>`;
    return `<defs>${lin('ro-s', '#1a0733', '#4a1577')}${lin('ro-m', '#fff0b0', '#9a5f0a', 'x2="1" y2="0"', '<stop offset=".35" stop-color="#e9ae37"/><stop offset=".6" stop-color="#ffe59a"/>')}${glow('ro-g', '#ffc94d', .7)}${lin('ro-b', '#e6c4ff66', '#e6c4ff00')}</defs>${sky('url(#ro-s)')}
      ${bokeh(60, 5, ['#c77dff', '#ffd978', '#7b2cbf'], 0, 300, 16)}${beam(720, 900, 120, 'ro-b')}${beam(985, 985, 150, 'ro-b')}${beam(1260, 1080, 120, 'ro-b')}<circle cx="985" cy="150" r="290" fill="url(#ro-g)"/>${cup}
      ${many(80, 9, r => `<rect x="${(480 + r() * 940).toFixed()}" y="${(r() * 400).toFixed()}" width="${(4 + r() * 6).toFixed()}" height="${(8 + r() * 8).toFixed()}" rx="1" fill="${['#ffd978', '#ff5fa2', '#c77dff', '#fff'][Math.floor(r() * 4)]}" transform="rotate(${(r() * 90).toFixed()} ${(480 + r() * 940).toFixed()} 200)" opacity=".85"/>`)}`;
  };
  const grass = (n, seed, y, c) => many(n, seed, r => { const x = r() * 1420, h = 14 + r() * 34; return `<path d="M${x.toFixed()} ${y}q${(r() * 8 - 4).toFixed()} ${(-h / 2).toFixed()} ${(r() * 20 - 10).toFixed()} ${(-h).toFixed()}q2 ${(h / 2).toFixed()} 6 ${h.toFixed()}Z" fill="${c[Math.floor(r() * c.length)]}"/>`; });
  const final = () => `<defs>${lin('fi-s', '#030a1c', '#12386f')}${lin('fi-p', '#1d6b45', '#06251c')}${glow('fi-g', '#dbeaff', .95)}${blur('fi-b', 5)}${blur('fi-c', 12)}</defs>${sky('url(#fi-s)')}
      <g filter="url(#fi-b)"><path d="M0 120Q710 20 1420 120V270H0Z" fill="#0a1f42"/>${bokeh(260, 3, ['#8fb8ff', '#fff', '#ffd98a', '#4d7fd6'], 90, 262, 5)}<path d="M0 118Q710 18 1420 118" stroke="#9cc3ff" stroke-width="6" fill="none"/></g>
      ${[110, 420, 760, 1080, 1330].map((x, i) => `<g><circle cx="${x}" cy="${[62, 38, 30, 42, 70][i]}" r="120" fill="url(#fi-g)" opacity=".55"/>${[0, 1, 2, 3, 4].map(k => `<circle cx="${x - 36 + k * 18}" cy="${[62, 38, 30, 42, 70][i]}" r="6" fill="#fff"/>`).join('')}</g>`).join('')}
      <path d="M0 262H1420V420H0Z" fill="url(#fi-p)"/><path d="M0 300H1420M700 262 640 420" stroke="#e8f5ff" stroke-opacity=".5" stroke-width="5" filter="url(#fi-b)"/><ellipse cx="400" cy="372" rx="170" ry="20" fill="#000" opacity=".6" filter="url(#fi-c)"/>
      ${ball(390, 222, 150, {rot: [.5, .35], shade: '#04102b', dark: '#0c2a63'})}${grass(210, 7, 424, ['#1f8a55', '#12623c', '#2fae6d'])}`;
  const fire = () => `<defs>${lin('fr-s', '#0a0303', '#3a0a02')}${glow('fr-g', '#ff6a00', .75)}${lin('fr-f', '#ff3b0000', '#ffb300', 'x2="1" y2="0"', '<stop offset=".45" stop-color="#ff3b00"/>')}${lin('fr-h', '#ffb30000', '#fff3b0', 'x2="1" y2="0"', '<stop offset=".5" stop-color="#ffc400"/>')}
      <filter id="fr-t" x="-20%" y="-40%" width="140%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".011 .035" numOctaves="4" seed="8"/><feDisplacementMap in="SourceGraphic" scale="95" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2.5"/></filter>${blur('fr-b', 16)}</defs>${sky('url(#fr-s)')}
      <circle cx="610" cy="190" r="420" fill="url(#fr-g)"/><g transform="rotate(-14 610 190)"><path d="M-160 215Q240 40 610 62A128 128 0 0 1 610 318Q240 350-160 215Z" fill="#ff4d00" opacity=".6" filter="url(#fr-b)"/>
      <g filter="url(#fr-t)"><path d="M-120 200Q260 50 625 52A140 140 0 0 1 625 332Q260 340-120 200Z" fill="url(#fr-f)"/><path d="M130 195Q360 90 625 80A112 112 0 0 1 625 304Q360 300 130 195Z" fill="url(#fr-h)"/></g></g>
      ${ball(625, 186, 112, {rot: [.2, .8], dark: '#1a0502', light: '#ffe9c9', seam: '#a63a00', shade: '#5a0f00'})}
      ${many(110, 21, r => { const x = r() * 900, y = r() * 410; return `<path d="M${x.toFixed()} ${y.toFixed()}l${(6 + r() * 16).toFixed()} -${(2 + r() * 5).toFixed()}" stroke="${['#ffd54a', '#ff7a00', '#fff1c4'][Math.floor(r() * 3)]}" stroke-width="${(1 + r() * 2.4).toFixed(1)}" stroke-linecap="round" opacity="${(.4 + r() * .6).toFixed(2)}"/>`; })}`;
  const neon = () => {
    const tube = (d, c, w = 5) => `<path d="${d}" stroke="${c}" stroke-width="${w * 3.4}" fill="none" opacity=".55" filter="url(#ne-b)"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="#fff" stroke-width="${w * .35}" fill="none"/>`;
    return `<defs>${lin('ne-s', '#07021a', '#1d0540')}${glow('ne-g', '#ff2bd6', .5)}${glow('ne-c', '#00e5ff', .45)}${blur('ne-b', 7)}</defs>${sky('url(#ne-s)')}<circle cx="240" cy="230" r="360" fill="url(#ne-c)"/><circle cx="1180" cy="230" r="360" fill="url(#ne-g)"/>
      <g stroke="#7a3cff" stroke-width="1.6" opacity=".75">${Array.from({length: 41}, (_, i) => `<path d="M${710 + (i - 20) * 40} 290L${710 + (i - 20) * 190} 420"/>`).join('')}${[290, 297, 308, 324, 346, 376, 414].map(y => `<path d="M0 ${y}H1420"/>`).join('')}</g>
      <g stroke="#00e5ff" stroke-width="1" opacity=".5">${Array.from({length: 12}, (_, i) => `<path d="M${92 + i * 28} 92V318M80 ${98 + i * 20}H410"/>`).join('')}</g>${tube('M80 334V86H410V334', '#00e5ff', 7)}
      <g filter="url(#ne-b)" opacity=".8">${ball(1165, 205, 128, {flat: 1, light: 'none', dark: 'none', seam: '#ff2bd6', w: 9, rot: [.3, .5]})}</g>${ball(1165, 205, 128, {flat: 1, light: '#1a0533', dark: '#ff2bd633', seam: '#ff8bea', w: 3, rot: [.3, .5]})}
      ${tube('M470 60 540 20M905 26 975 70M450 240 500 262M930 262 985 238', '#b6ff3c', 4)}${bokeh(60, 13, ['#fff', '#00e5ff', '#ff2bd6'], 0, 280, 1.6)}`;
  };
  const emerald = () => `<defs>${lin('em-s', '#021c14', '#06402b')}${glow('em-g', '#ffd76a', .55)}${blur('em-b', 9)}</defs>${sky('url(#em-s)')}
      <g transform="translate(760 -120) skewX(-24) scale(1 .82)">${Array.from({length: 11}, (_, i) => `<rect x="${-420 + i * 110}" width="110" height="800" fill="${i % 2 ? '#0c6a43' : '#0a5937'}"/>`).join('')}
      <g fill="none" stroke="#e9fff2" stroke-opacity=".75" stroke-width="5"><rect x="-360" y="180" width="1100" height="430"/><path d="M190 180V610"/><circle cx="190" cy="395" r="92"/><path d="M740 285H600V505H740M740 340H680V450H740M600 350q-46 45 0 90M-360 285H-220V505H-360"/></g><circle cx="190" cy="395" r="7" fill="#fff"/></g>
      <g fill="none" stroke="#ffd76a" stroke-width="4" stroke-dasharray="14 11"><path d="M560 330Q720 200 830 292"/><path d="M1180 110Q1270 210 1360 170"/></g><g fill="#ffd76a"><path d="m842 300-24-3 16-19ZM1372 166l-22 12-1-22Z"/><circle cx="556" cy="334" r="13"/><circle cx="1176" cy="104" r="13"/></g><g stroke="#ff7a6b" stroke-width="7"><path d="m640 128 26 26m0-26-26 26M1290 316l26 26m0-26-26 26"/></g>
      <circle cx="1010" cy="200" r="300" fill="url(#em-g)"/><ellipse cx="1010" cy="376" rx="150" ry="20" fill="#000" opacity=".55" filter="url(#em-b)"/><use href="#cobra" x="850" y="52" width="320" height="325"/>`;
  const baghdad = () => {
    const palm = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-5 0Q6-70-2-150H6Q16-70 9 0Z"/>${[-170, -145, -115, -85, -60, -30, -5].map(a => `<path transform="translate(2 -150) rotate(${a})" d="M0 0Q38-22 78 10Q38-4 0 6Z"/>`).join('')}<circle cx="-5" cy="-141" r="6"/><circle cx="9" cy="-140" r="6"/></g>`;
    const tower = Array.from({length: 6}, (_, i) => `<path d="M${-74 + i * 11} ${-i * 34}L${-66 + i * 11} ${-34 - i * 34}H${66 - i * 11}L${74 - i * 11} ${-i * 34 - 9}V${-i * 34}Z" fill="${i % 2 ? '#4d1a22' : '#5d2227'}"/><path d="M${-74 + i * 11} ${-i * 34}L${74 - i * 11} ${-i * 34 - 16}" stroke="#ffb45c" stroke-width="3" opacity=".7"/>`).join('');
    const dome = (x, w, h, f) => `<g transform="translate(${x} 330)" fill="${f}"><path d="M${-w} 0V-52H${w}V0ZM${-w * .82} -52C${-w * 1.1} ${-52 - h * .6} ${-w * .3} ${-52 - h * .8} 0 ${-62 - h}C${w * .3} ${-52 - h * .8} ${w * 1.1} ${-52 - h * .6} ${w * .82} -52Z"/><path d="M-2 ${-60 - h}h4v-20h-4Z"/><path d="M${-w * .3} 0V-24a${w * .3} ${w * .3} 0 0 1 ${w * .6} 0V0Z" fill="#ffb45c" opacity=".65"/></g>`;
    const minaret = x => `<g transform="translate(${x} 330)" fill="#3a1420"><path d="M-9 0-7-170H7L9 0ZM-14-170H14V-160H-14ZM-6-170V-200Q0-222 6-200V-170Z"/><path d="M-1-214h2v-18h-2Z"/></g>`;
    return `<defs>${lin('ba-s', '#1b1440', '#ffb055', 'x2="0" y2="1"', '<stop offset=".38" stop-color="#8a2f5b"/><stop offset=".68" stop-color="#e8613c"/>')}${glow('ba-g', '#fff0b8', .8)}${lin('ba-w', '#d9653f', '#2a1238')}</defs>${sky('url(#ba-s)')}
      ${bokeh(40, 31, ['#fff'], 0, 110, 1)}<circle cx="930" cy="205" r="300" fill="url(#ba-g)"/>${ball(930, 200, 118, {light: '#fff1cf', dark: '#e2743a', seam: '#d98a4a', shade: '#c2451f', rot: [.35, .2]})}
      <g stroke="#ffd9a0" stroke-width="3" opacity=".5"><path d="M620 96h170M1090 74h210M1150 90h90M560 150h110"/></g><path d="M0 300Q300 270 560 300T1060 292 1420 300V340H0Z" fill="#6b2438"/>${dome(1235, 62, 78, '#46172a')}${dome(1130, 34, 44, '#54202f')}${minaret(1160)}${minaret(1318)}<g transform="translate(745 332)">${tower}</g>
      <path d="M0 326H1420V420H0Z" fill="url(#ba-w)"/><g fill="#ffe0a0">${many(46, 17, r => `<rect x="${(780 + r() * 300).toFixed()}" y="${(334 + r() * 80).toFixed()}" width="${(20 + r() * 70).toFixed()}" height="2.500" opacity="${(.3 + r() * .5).toFixed(2)}"/>`)}</g>
      <g fill="#1c0b20">${palm(560, 352, 1.150)}${palm(622, 356, .85)}${palm(1385, 362, 1.500)}${palm(1062, 344, .7)}<path d="M480 420Q560 330 680 352T860 420ZM1250 420Q1340 340 1420 352V420Z"/></g>`;
  };
  const cinema = () => {
    const drape = (dir) => `<g transform="${dir < 0 ? 'translate(1420 0) scale(-1 1)' : ''}">${Array.from({length: 7}, (_, i) => `<path d="M${i * 44} -5H${i * 44 + 48}Q${i * 36 + 52} 210 ${i * 26 + 34} 420H${i * 26}Q${i * 36} 210 ${i * 44} -5Z" fill="url(#ci-d)"/>`).join('')}<path d="M0 262Q120 300 232 250" stroke="#f0c05a" stroke-width="11" fill="none"/><path d="M225 250l-6 58h22l-8-60Z" fill="#f0c05a"/></g>`;
    const reel = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#1c1416" stroke="#f0c05a" stroke-width="6"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="${(Math.sin(i * 1.2566) * r * .58).toFixed(1)}" cy="${(-Math.cos(i * 1.2566) * r * .58).toFixed(1)}" r="${r * .23}" fill="#7d1023" stroke="#f0c05a" stroke-width="2.500"/>`).join('')}<circle r="${r * .13}" fill="#f0c05a"/></g>`;
    return `<defs>${lin('ci-s', '#220509', '#0a0203')}${lin('ci-d', '#5a0714', '#5a0714', 'x2="1" y2="0"', '<stop offset=".45" stop-color="#c21a35"/>')}${lin('ci-b', '#fff1cf55', '#fff1cf00')}${glow('ci-g', '#ffe2a0', .35)}</defs>${sky('url(#ci-s)')}<path d="M620 -20H800L1240 420H180Z" fill="url(#ci-b)"/><circle cx="710" cy="190" r="460" fill="url(#ci-g)"/>
      ${drape(1)}${drape(-1)}<path d="M0 0H1420V26Q1360 62 1300 26 1240 62 1180 26 1120 62 1060 26 1000 62 940 26 880 62 820 26 760 62 700 26 640 62 580 26 520 62 460 26 400 62 340 26 280 62 220 26 160 62 100 26 40 62 0 26Z" fill="#8d1025" stroke="#f0c05a" stroke-width="4"/>
      ${reel(365, 218, 72)}${reel(1055, 218, 72)}<path d="M300 296Q360 330 440 300M1120 296Q1060 330 980 300" stroke="#1c1416" stroke-width="20" fill="none"/><path d="M300 296Q360 330 440 300M1120 296Q1060 330 980 300" stroke="#f0c05a" stroke-width="7" stroke-dasharray="6 9" fill="none"/>
      <g fill="#120306" stroke="#4d0a16" stroke-width="3">${Array.from({length: 15}, (_, i) => `<path d="M${i * 100 - 40} 430V388q0-30 30-30h28q30 0 30 30v42Z"/>`).join('')}</g>`;
  };
  const light = () => `<defs>${lin('li-s', '#ffffff', '#dfe8f5')}${blur('li-b', 14)}<pattern id="li-d" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.600" fill="#0b3fb3"/></pattern></defs>${sky('url(#li-s)')}<path d="M-40 420 330 0H560L190 420Z" fill="#0b3fb3"/><path d="M190 420 560 0H640L270 420Z" fill="#e4002b"/><path d="M296 420 666 0H684L314 420Z" fill="#0b3fb3"/>
      <rect x="640" y="30" width="230" height="130" fill="url(#li-d)" opacity=".28"/><rect x="30" y="300" width="150" height="100" fill="url(#li-d)" opacity=".5"/><circle cx="455" cy="205" r="176" fill="none" stroke="#fff" stroke-width="12"/><circle cx="455" cy="205" r="192" fill="none" stroke="#e4002b" stroke-width="4" stroke-dasharray="230 90"/><ellipse cx="470" cy="372" rx="130" ry="14" fill="#0a1b3d" opacity=".5" filter="url(#li-b)"/>${ball(455, 205, 148, {rot: [.45, .3], dark: '#0b1f4d', shade: '#3b4d75'})}
      <g fill="none" stroke="#0b3fb3" stroke-width="5" opacity=".9"><path d="M700 330h120M730 350h70M690 230h60"/></g>`;
  const space = () => `<defs>${lin('sp-s', '#02030f', '#171048')}${glow('sp-a', '#6a5cff', .55)}${glow('sp-c', '#26d9ff', .4)}${blur('sp-b', 26)}${lin('sp-r', '#ffb86b', '#ff5f9e', 'x2="1" y2="0"')}<clipPath id="sp-f"><path d="M-40 -10H640V200H-40Z" transform="rotate(-18 262 205)"/></clipPath><radialGradient id="sp-m" cx=".3" cy=".3"><stop stop-color="#fdf6e3"/><stop offset=".6" stop-color="#a8a4c4"/><stop offset="1" stop-color="#2c2856"/></radialGradient></defs>${sky('url(#sp-s)')}
      <ellipse cx="300" cy="240" rx="460" ry="230" fill="url(#sp-a)"/><ellipse cx="1180" cy="160" rx="420" ry="240" fill="url(#sp-c)"/><path d="M0 330Q360 200 760 300T1420 180" stroke="#7a5cff" stroke-width="60" opacity=".35" fill="none" filter="url(#sp-b)"/>${bokeh(230, 41, ['#fff', '#bcd6ff', '#ffe2b0'], 0, 420, .5)}
      <g transform="rotate(-18 262 205)"><ellipse cx="262" cy="205" rx="232" ry="52" fill="none" stroke="url(#sp-r)" stroke-width="16"/></g>${ball(262, 205, 126, {light: '#8f86ff', dark: '#1d1466', seam: '#c4beff', shade: '#05031f', rot: [.4, .5]})}<g transform="rotate(-18 262 205)"><path d="M30 205A232 52 0 0 0 494 205" fill="none" stroke="url(#sp-r)" stroke-width="16"/></g>
      <circle cx="1175" cy="185" r="96" fill="url(#sp-m)"/><g fill="#77729c" opacity=".55"><circle cx="1140" cy="160" r="18"/><circle cx="1196" cy="214" r="24"/><circle cx="1206" cy="142" r="11"/><circle cx="1148" cy="226" r="9"/></g><circle cx="1335" cy="318" r="30" fill="#ff7aa8"/><circle cx="1345" cy="326" r="30" fill="#2a0f45" opacity=".55"/><g stroke="#fff" stroke-linecap="round" stroke-width="3"><path d="m980 60 70-26M560 340l56-22" opacity=".8"/></g>`;
  // phone: the part of the drawing to show on small screens
  // side: left, right, rail, top (drawer) - hero: where the text sits - card: channel shape
  return [
    {id: 'gold', name: 'الذهبي', side: 'left', hero: 'right', card: 'box', c: {}},
    {id: 'royal', name: 'الكأس الملكي', side: 'right', hero: 'left', card: 'tile', art: royal, c: {bg: '#12041f', panel: '#1d0a31', line: '#54308a', soft: '#331555', gold: '#e9b949', pale: '#ffe9ad', dim: '#c9b3e0', field: '#160727', tile: '#4a1f7a', tile2: '#1a0830', wash: '#4a1577'}},
    {id: 'final', name: 'ليلة النهائي', side: 'top', hero: 'right', card: 'tile', art: final, c: {bg: '#050d1f', panel: '#0a1730', line: '#28497f', soft: '#12294f', gold: '#8fc1ff', pale: '#d8e9ff', dim: '#a7bcdc', field: '#071226', tile: '#17407d', tile2: '#081733', wash: '#0e3a78'}},
    {id: 'fire', name: 'كرة النار', side: 'rail', hero: 'right', card: 'box', art: fire, phone: '340 0 500 420', c: {bg: '#0c0403', panel: '#1a0906', line: '#7a2a10', soft: '#3d1407', gold: '#ff8a1f', pale: '#ffd9a8', dim: '#dbb5a2', field: '#140705', tile: '#6b1d08', tile2: '#170604', wash: '#5c1504'}},
    {id: 'neon', name: 'النيون', side: 'left', hero: 'center', card: 'circle', art: neon, phone: '910 0 510 420', c: {bg: '#080216', panel: '#120629', line: '#4c2391', soft: '#29105a', gold: '#2fe6ff', pale: '#c6f8ff', dim: '#bfb0e0', field: '#0d041f', tile: '#7a1282', tile2: '#12062b', wash: '#4b0b6e'}},
    {id: 'emerald', name: 'الزمردي', side: 'rail', hero: 'left', card: 'tile', art: emerald, c: {bg: '#02120d', panel: '#06221a', line: '#1f5c43', soft: '#0f3a2a', gold: '#f2c550', pale: '#ffeab0', dim: '#a9cdbd', field: '#041a13', tile: '#0f6242', tile2: '#052018', wash: '#0a5a3c'}},
    {id: 'baghdad', name: 'غروب بغداد', side: 'right', hero: 'left', card: 'circle', art: baghdad, c: {bg: '#190d24', panel: '#271434', line: '#7a3a52', soft: '#47203f', gold: '#ffa552', pale: '#ffe0b8', dim: '#dcbcc4', field: '#1f102b', tile: '#a13f48', tile2: '#2a1338', wash: '#8a2f4b'}},
    {id: 'cinema', name: 'السينما', side: 'top', hero: 'center', card: 'box', art: cinema, phone: '110 60 510 360', c: {bg: '#0f0406', panel: '#1d090d', line: '#69202c', soft: '#3d0f18', gold: '#f0c05a', pale: '#ffe9b8', dim: '#dcbdb8', field: '#160609', tile: '#7d1023', tile2: '#1c070b', wash: '#5c0a19'}},
    {id: 'light', name: 'الأبيض الرياضي', side: 'left', hero: 'right', card: 'tile', scheme: 'light', art: light, c: {bg: '#eef2f8', panel: '#ffffff', line: '#c3d0e4', soft: '#dfe8f7', gold: '#0b3fb3', pale: '#0b3fb3', text: '#0c1a36', dim: '#4c5d7d', ink: '#ffffff', bad: '#b3001f', field: '#ffffff', tile: '#c9daf7', tile2: '#ffffff', wash: '#d3e0f5'}},
    {id: 'space', name: 'الفضاء', side: 'right', hero: 'center', card: 'circle', art: space, phone: '10 0 505 420', c: {bg: '#04051a', panel: '#0b0d2c', line: '#333a86', soft: '#1a1e55', gold: '#ff9e7a', pale: '#ffd9c9', dim: '#b4b8e0', field: '#070921', tile: '#3b34a8', tile2: '#0b0d2e', wash: '#2a2080'}},
  ];
})();
