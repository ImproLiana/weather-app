const $ = (s) => document.querySelector(s),
  sky = $('#sky'),
  rain = $('#rain'),
  g = sky.getContext('2d'),
  r = rain.getContext('2d');
const palette = [
  ['#447298', '#586a80', '#263950'],
  ['#1263b2', '#75c8ff', '#3477ad'],
  ['#42577a', '#ffad85', '#784c68'],
  ['#091632', '#263969', '#111936'],
  ['#526480', '#9aa8bb', '#41546e'],
  ['#35455a', '#526379', '#28394f'],
  ['#7188a5', '#b4c7df', '#546d8c'],
  ['#15182e', '#504965', '#202439'],
  ['#758795', '#b6c3ca', '#586879'],
];
let scene = 4,
  night = false,
  t = 0,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
  w,
  h,
  last = 0;
const rand = Math.random,
  stars = Array.from({ length: 400 }, () => [rand(), rand(), rand(), rand()]);
const noise = Float32Array.from({ length: 65536 }, rand);
function sample(x, y) {
  let a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const at = (i, j) => noise[(i & 255) + 256 * (j & 255)];
  return (
    (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) +
    (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v
  );
}
function texture() {
  let c = document.createElement('canvas');
  c.width = 1024;
  c.height = 380;
  let ctx = c.getContext('2d'),
    im = ctx.createImageData(c.width, c.height);
  for (let y = 0; y < 380; y++)
    for (let x = 0; x < 1024; x++) {
      let v = 0;
      for (let k = 1; k <= 128; k *= 2)
        v += (sample((x * k) / 112, (y * k) / 75) - 0.5) / k ** 0.64;
      let i = 4 * (y * 1024 + x),
        s = 205 + v * 94;
      im.data.set(
        [
          s - 8,
          s,
          s + 12,
          Math.min(255, 130 + v * 360) *
            Math.min(1, (380 - y) / 125, x / 65, (1024 - x) / 65),
        ],
        i,
      );
    }
  ctx.putImageData(im, 0, 0);
  return c;
}
const clouds = texture();
function resize() {
  w = sky.width = rain.width = innerWidth;
  h = sky.height = rain.height = innerHeight;
  draw();
}
function draw() {
  let p = palette[night ? 3 : scene],
    bg = g.createLinearGradient(0, 0, 0, h);
  p.forEach((v, i) => bg.addColorStop(i * 0.5, v));
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (scene === 3 || night) {
    for (const [x, y, z] of stars) {
      g.fillStyle =
        'rgba(255,255,255,' + (0.55 + 0.4 * Math.sin(t + z * 78)) + ')';
      g.fillRect(x * w, y * h, z * 2, z * 2);
    }
  }
  if ([1, 2, 3].includes(scene)) {
    let x = w * 0.79,
      y = h * (scene === 2 ? 0.47 : 0.21),
      size = Math.min(w * 0.067, 55);
    let glow = g.createRadialGradient(x, y, 0, x, y, size * 5);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.19, '#fffde4');
    glow.addColorStop(0.21, '#fffad979');
    glow.addColorStop(1, '#ffffff00');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    if (scene === 1) {
      g.save();
      g.translate(x, y);
      g.rotate(t * 0.045);
      g.fillStyle = '#fffcde18';
      for (let i = 0; i < 14; i++) {
        g.rotate(Math.PI / 7);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(size * 4, -9);
        g.lineTo(size * 4, 9);
        g.fill();
      }
      g.restore();
    }
    if (scene === 3) {
      g.fillStyle = '#192e54';
      g.beginPath();
      g.arc(x + size * 0.43, y - size * 0.25, size * 0.94, 0, 7);
      g.fill();
    }
  }
  for (let i = 0; i < 2; i++) {
    let width = Math.max(1000, w * 1.4),
      dx = (t * (8 + 9 * i) + width * i * 0.52) % width;
    g.globalAlpha = [0.3, 0.14, 0.26, 0.08, 0.56, 0.47, 0.43, 0.38, 0.48][
      scene
    ];
    g.globalCompositeOperation = [5, 7].includes(scene)
      ? 'overlay'
      : 'source-over';
    for (let j = -1; j < 1; j++)
      g.drawImage(
        clouds,
        dx + j * width,
        (i ? -0.21 : 0.04) * h,
        width,
        h * (scene === 8 ? 1.4 : 0.74),
      );
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  let shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#11203624');
  shade.addColorStop(1, '#162a437d');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  r.clearRect(0, 0, w, h);
  if (scene === 7 && t % 7 < 0.15) {
    r.fillStyle = '#cbd5ff35';
    r.fillRect(0, 0, w, h);
  }
  if ([5, 6, 7].includes(scene))
    for (const [a, b, z, q] of stars) {
      let snow = scene === 6,
        y =
          ((b * (h + 40) + t * (snow ? 22 + z * 65 : 420 + z * 500)) %
            (h + 40)) -
          20;
      let x =
        (a * w + w + (snow ? Math.sin(t + q * 80) * 16 + t * 9 : y * -0.09)) %
        w;
      r.fillStyle = r.strokeStyle =
        'rgba(245,250,255,' + (snow ? 0.25 + q * 0.65 : 0.07 + q * 0.23) + ')';
      r.beginPath();
      if (snow) {
        r.arc(x, y, 0.6 + z * 2, 0, 7);
        r.fill();
      } else {
        r.lineWidth = 0.5 + z;
        r.moveTo(x, y);
        r.lineTo(x - 1.6 * z, y + 19 * z);
        r.stroke();
      }
    }
}
function frame(ms) {
  if (!paused && ms - last > 32) {
    t += Math.min(0.06, (ms - last) / 1000);
    last = ms;
    draw();
  }
  if (!paused) requestAnimationFrame(frame);
}
$('#pause').onclick = function () {
  paused = !paused;
  this.textContent = paused ? '▶' : 'Ⅱ';
  this.title = paused ? 'Запустить анимацию' : 'Остановить анимацию';
  if (!paused) requestAnimationFrame(frame);
};
onresize = resize;
resize();
if (!paused) requestAnimationFrame(frame);
else {
  $('#pause').textContent = '▶';
  $('#pause').title = 'Запустить анимацию';
}
