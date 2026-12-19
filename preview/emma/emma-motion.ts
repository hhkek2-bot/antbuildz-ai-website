// Coordinates use the approved plush artwork's head-on pose. Feet are kept at
// ground level while the body shifts its weight, except on the stepping beats.
const vertexShader = `
attribute vec2 a_uv;
uniform vec4 u_body;     // shift, lean, breath, height
uniform vec4 u_limbs;    // left paw, right paw, left step, right step
uniform vec4 u_face;     // gaze x, gaze y, blink, antenna follow-through
varying vec2 v_uv;

vec2 rotate(vec2 p, float a) {
  float s = sin(a), c = cos(a);
  return vec2(c*p.x - s*p.y, s*p.x + c*p.y);
}

float influence(vec2 p, vec2 center, vec2 radius, float core) {
  return 1.0 - smoothstep(core, 1.0, length((p-center)/radius));
}

vec2 joint(vec2 p, vec2 pivot, vec2 center, vec2 radius, float angle, vec2 shift) {
  vec2 offset = p - pivot;
  return (rotate(offset, angle) - offset + shift) * influence(p, center, radius, .42);
}

vec2 eye(vec2 p, vec2 center) {
  vec2 offset = p - center;
  float weight = influence(p, center, vec2(.085,.106), .46);
  return vec2(u_face.x * (1.0 - u_face.z), u_face.y - offset.y * u_face.z * .93) * weight;
}

void main() {
  vec2 p = a_uv;
  v_uv = p;
  float leftFoot = influence(p, vec2(.285,.942), vec2(.158,.144), .57);
  float rightFoot = influence(p, vec2(.678,.941), vec2(.153,.144), .57);
  float torso = 1.0 - max(leftFoot, rightFoot);
  vec2 q = p + torso * (
    rotate(p - vec2(.49,.93), u_body.y) - (p - vec2(.49,.93))
    + vec2(u_body.x + (p.x-.49)*u_body.z, (p.y-.93)*u_body.z*.45 - u_body.w)
  );
  q += joint(p, vec2(.185,.566), vec2(.17,.64), vec2(.185,.194), u_limbs.x, vec2(0.));
  q += joint(p, vec2(.858,.545), vec2(.909,.499), vec2(.169,.19), u_limbs.y, vec2(0., -.038*u_limbs.y));
  vec2 leftToes = p - vec2(.27,.979);
  vec2 rightToes = p - vec2(.70,.979);
  q += leftFoot * (vec2(-u_limbs.z*.48, -u_limbs.z) + rotate(leftToes, -3.2*u_limbs.z) - leftToes);
  q += rightFoot * (vec2(u_limbs.w*.63, -u_limbs.w) + rotate(rightToes, 3.2*u_limbs.w) - rightToes);
  q += joint(p, vec2(.371,.196), vec2(.238,.077), vec2(.23,.198), u_face.w, vec2(0.));
  q += joint(p, vec2(.591,.178), vec2(.689,.073), vec2(.23,.196), -u_face.w*.78, vec2(0.));
  q += eye(p, vec2(.395,.434)) + eye(p, vec2(.653,.415));
  // Padding leaves room for the antennae and paws at their extremes.
  gl_Position = vec4((q - .5) * vec2(1.5625, -1.5625), 0., 1.);
}`;

const fragmentShader = `
precision mediump float;
uniform sampler2D u_fur;
varying vec2 v_uv;
void main() {
  gl_FragColor = texture2D(u_fur, v_uv);
}`;

// Each beat specifies time (s), body shift and lean, both paw rotations, and
// foot lift. Antennae lag behind the torso and blinks have their own timing.
type Beat = [seconds: number, shift: number, lean: number, leftPaw: number,
  rightPaw: number, leftFoot: number, rightFoot: number];

const welcome: Beat[] = [
  [0,0,0,0,0,0,0], [.22,-.02,-.04,.10,-.08,0,0],
  [.56,.035,.03,-.38,-.47,0,.088], [.84,.065,.05,-.19,-.72,0,0],
  [1.09,.059,.036,-.08,.24,0,0], [1.42,.058,.048,-.06,-.67,0,0],
  [1.73,.057,.025,.06,.21,0,0], [2.02,.027,-.025,.29,-.19,.073,0],
  [2.38,0,0,0,0,0,0],
];
const listen: Beat[] = [
  [0,0,0,0,0,0,0], [.36,.016,.045,.22,.09,0,0],
  [.78,.035,.093,.51,.28,0,0], [1.28,.047,.078,.5,.22,0,0],
  [1.76,.035,.109,.35,.10,0,0], [2.08,.027,.048,.15,-.06,0,0],
  [2.65,0,0,0,0,0,0],
];
const present: Beat[] = [
  [0,0,0,0,0,0,0], [.28,-.028,-.057,-.24,.24,0,0],
  [.58,.028,.043,.12,-.72,0,.083], [.86,.057,.068,.38,-.82,0,0],
  [1.37,.065,.046,.37,-.65,0,0], [1.75,.052,.073,.22,-.73,0,0],
  [2.15,.025,-.025,-.18,-.19,.066,0], [2.6,0,0,0,0,0,0],
];

const gestures = [welcome, listen, present, listen, present, listen];
const smooth = (t: number) => t*t*(3 - 2*t);
const envelope = (t: number, start: number, duration: number) =>
  Math.sin(Math.PI * Math.max(0, Math.min(1, (t-start)/duration)));
const blink = (t: number, at: number) => envelope(t, at, .19);

function pose(beats: Beat[], elapsed: number) {
  const end = beats.findIndex(([time]) => time > elapsed);
  const to = beats[end === -1 ? beats.length - 1 : end];
  const from = beats[end === -1 ? beats.length - 1 : Math.max(0, end - 1)];
  const mix = to === from ? 0 : smooth((elapsed - from[0]) / (to[0] - from[0]));
  return to.slice(1).map((value, i) => from[i+1] + (value - from[i+1]) * mix);
}

function buildMesh() {
  const columns = 120;
  const rows = 120;
  const uv = new Float32Array((columns + 1) * (rows + 1) * 2);
  const indices = new Uint16Array(columns * rows * 6);
  const stride = columns + 1;

  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const i = row * stride + col;
      uv[i*2] = col / columns;
      uv[i*2+1] = row / rows;
      if (row < rows && col < columns) {
        indices.set([i, i+1, i+stride, i+1, i+stride+1, i+stride], (row*columns+col)*6);
      }
    }
  }
  return { uv, indices };
}

export function mountEmmaMotion(canvas: HTMLCanvasElement, chat: HTMLElement, imageUrl: string) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram();
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !vertex || !fragment) return;

  gl.shaderSource(vertex, vertexShader);
  gl.shaderSource(fragment, fragmentShader);
  gl.compileShader(vertex);
  gl.compileShader(fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  const { uv, indices } = buildMesh();
  const vertices = gl.createBuffer();
  const triangles = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, 'a_uv');
  gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(location);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const body = gl.getUniformLocation(program, 'u_body');
  const limbs = gl.getUniformLocation(program, 'u_limbs');
  const face = gl.getUniformLocation(program, 'u_face');
  const texture = gl.createTexture();
  const image = new Image();
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let visible = false;
  let ready = false;
  let frame = 0;
  let turn = '';
  let started = 0;
  let lastDraw = 0;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - lastDraw < 24 && turn) return;
    lastDraw = now;
    const nextTurn = chat.dataset.turn || '1';
    if (nextTurn !== turn) {
      turn = nextTurn;
      started = now;
    }
    const elapsed = (now - started) / 1000;
    const beats = gestures[Number(turn)-1] ?? welcome;
    const [shift, lean, lp, rp, lf, rf] = pose(beats, elapsed);
    const delayedLean = pose(beats, Math.max(0, elapsed-.16))[1];
    const focus = envelope(elapsed, .14, 2.65);
    const eyelids = Math.max(blink(elapsed, .25), blink(elapsed, 2.1), blink(elapsed, 4.55));
    gl.uniform4f(body, shift, lean, Math.sin(elapsed*2.5)*.013, Math.max(lf,rf)*.3);
    gl.uniform4f(limbs, lp, rp, lf, rf);
    gl.uniform4f(face, focus*.017, -focus*.005, eyelids, delayedLean-lean + Math.sin(elapsed*8)*focus*.045);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    if (!canvas.classList.contains('is-rendering')) canvas.classList.add('is-rendering');
  };

  function updatePlayback() {
    cancelAnimationFrame(frame);
    if (ready && visible && motion.matches && !document.hidden) {
      turn = '';
      frame = requestAnimationFrame(draw);
    } else {
      canvas.classList.remove('is-rendering');
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  });
  observer.observe(canvas);
  const lost = () => {
    ready = false;
    updatePlayback();
  };
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener('change', updatePlayback);
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    ready = gl.getError() === gl.NO_ERROR;
    updatePlayback();
  };
  image.src = imageUrl;

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    image.onload = null;
    motion.removeEventListener('change', updatePlayback);
    document.removeEventListener('visibilitychange', updatePlayback);
    canvas.removeEventListener('webglcontextlost', lost);
    gl.deleteTexture(texture);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(triangles);
    gl.deleteProgram(program);
  };
}
