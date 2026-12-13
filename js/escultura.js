const { abs, max, min, sin, cos, sqrt } = Math;

function smoothMin(a, b, radius) {
  const overlap = max(radius - abs(a - b), 0);
  return min(a, b) - overlap * overlap / (4 * radius);
}

// Distância ao contorno da letra. As duas aberturas têm o lado direito arredondado.
function counter(x, y, width, height) {
  const radius = x < 0 ? .16 : height;
  const dx = abs(x) - width + radius;
  const dy = abs(y) - height + radius;
  return sqrt(max(dx, 0) ** 2 + max(dy, 0) ** 2) + min(max(dx, dy), 0) - radius;
}

function outline(x, y) {
  const top = sqrt(max(0, x - .67) ** 2 + (y - 1.53) ** 2) - 1.72;
  const bottom = sqrt(max(0, x - .86) ** 2 + (y + 1.55) ** 2) - 1.8;
  const stem = -smoothMin(2.6 + x, 3.3 - abs(y + .05), .8);
  const bowls = smoothMin(top, bottom, .29);
  const outside = max(stem, smoothMin(bowls, x - .88 + .54 * y * y, .98));
  const holes = min(counter(x, y - 1.55, .87, .61), counter(x - .14, y + 1.46, 1.01, .68));
  return -smoothMin(-outside, holes, .96);
}

// O chanfro arredondado e a leve curvatura da face modulam os reflexos.
function surface(x, y, z, d = outline(x, y)) {
  const bevel = max(0, d + .63);
  const depth = max(0, abs(z) - .28 + .12 * d + .009 * (x * x + y * y));
  return bevel * bevel + depth * depth - .63 ** 2;
}

// Surface nets: um vértice por célula que cruza a superfície e uma face
// por aresta que a atravessa. A malha é gerada só na inicialização.
function mesh() {
  const step = .075;
  const width = 81, height = 97, depth = 33;
  const layer = width * height;
  const field = new Float32Array(layer * depth);
  const ids = new Uint16Array(field.length);
  const vertices = [];
  const indices = [];
  const strides = [1, width, layer];
  const corners = [0, 1, width, width + 1, layer, layer + 1, layer + width, layer + width + 1];
  const coord = (i, size) => step * (i - (size - 1) / 2);

  // Cada coluna compartilha o mesmo contorno em todos os planos de profundidade.
  for (let j = 0; j < height; j++) {
    const y = coord(j, height);
    for (let i = 0; i < width; i++) {
      const x = coord(i, width);
      const distance = outline(x, y);
      for (let k = 0; k < depth; k++) {
        field[k * layer + j * width + i] = surface(x, y, coord(k, depth), distance);
      }
    }
  }

  for (let k = 0; k < depth - 1; k++) {
    for (let j = 0; j < height - 1; j++) {
      for (let i = 0; i < width - 1; i++) {
        const cell = i + j * width + k * layer;
        const inside = field[cell] < 0;
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          if (field[cell + corners[c]] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        // Centro das interseções das doze arestas com a letra.
        const center = [0, 0, 0];
        let count = 0;
        for (let axis = 0; axis < 3; axis++) {
          const stride = strides[axis];
          for (let c = 0; c < 8; c++) {
            if (c & (1 << axis)) continue;
            const a = field[cell + corners[c]];
            const b = field[cell + corners[c] + stride];
            if ((a < 0) === (b < 0)) continue;
            center[0] += c & 1;
            center[1] += (c >> 1) & 1;
            center[2] += (c >> 2) & 1;
            center[axis] += a / (a - b);
            count++;
          }
        }
        const x = coord(i + center[0] / count, width);
        const y = coord(j + center[1] / count, height);
        const z = coord(k + center[2] / count, depth);
        const h = step / 2;
        ids[cell] = vertices.length / 6;
        vertices.push(x, y, z,
          surface(x + h, y, z) - surface(x - h, y, z),
          surface(x, y + h, z) - surface(x, y - h, z),
          surface(x, y, z + h) - surface(x, y, z - h));

        for (let axis = 0; axis < 3; axis++) {
          if ((field[cell + strides[axis]] < 0) === inside) continue;
          const u = strides[(axis + 1) % 3];
          const v = strides[(axis + 2) % 3];
          const a = ids[cell], b = ids[cell - u], c = ids[cell - u - v], d = ids[cell - v];
          indices.push(a, b, c, a, c, d);
        }
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const vertex = `
  attribute vec3 position;
  attribute vec3 normal;
  uniform vec3 angle;
  uniform float lift;
  varying vec3 N;
  varying vec3 P;

  mat2 rotate(float a) {
    return mat2(cos(a), sin(a), -sin(a), cos(a));
  }

  vec3 spin(vec3 p) {
    p.yz = rotate(angle.x) * p.yz;
    p.xz = rotate(angle.y) * p.xz;
    p.xy = rotate(angle.z) * p.xy;
    return p;
  }

  void main() {
    P = spin(position);
    N = spin(normal);
    gl_Position = vec4((P.xy + vec2(0., lift)) / 4.15, -P.z / 5.0, 1.0);
  }
`;

// Faixas de luz de um estúdio virtual refletidas no metal.
const fragment = `
  precision highp float;
  varying vec3 N;
  varying vec3 P;

  float band(float x, float width, float blur) {
    return 1.0 - smoothstep(width, width + blur, abs(x));
  }

  void main() {
    vec3 n = normalize(N);
    vec3 r = reflect(vec3(0., 0., -1.), n);
    float h = r.y + .16 * sin(r.x * 4. + P.z * .7) + .18 * r.z;
    float side = r.x - .26 * r.y + .06 * P.x;
    float sky = mix(.49, .99, smoothstep(.15, .95, h));
    float light = mix(.86 * (.74 - .34 * h), sky, smoothstep(-.17, .3, h));
    light = mix(light, .07, band(h + .065, .095, .21));
    light = mix(light, .07, band(h - .58 + .16 * side, .019, .13));
    light = mix(light, .07, band(side + .78, .065, .20));
    light += .694 * band(h - .32, .043, .09);
    light += .84 * band(side - .6, .03, .135);
    light += .50 * band(h + .56, .02, .18);
    light = mix(light, .07, .93 * band(h + .79, .01, .23));
    light *= .81 + .19 * smoothstep(-1.,1.,P.z);
    light *= 1. - .69 * pow(1. - abs(n.z), 3.);
    light += .7 * pow(1. - abs(n.z), 10.);
    vec3 cobalt = mix(vec3(.015,.036,.24), vec3(.11,.32,1.), smoothstep(.02,.82,light));
    cobalt = mix(cobalt, vec3(.86,.95,1.), smoothstep(.8,1.32,light));
    gl_FragColor = vec4(cobalt, 1.);
  }
`;

export function createSculpture(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const { vertices, indices } = mesh();
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [name, offset] of [['position', 0], ['normal', 12]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const angle = gl.getUniformLocation(program, 'angle');
  const lift = gl.getUniformLocation(program, 'lift');
  return (t, x, y) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(lift, .13 * sin(t * 1.1));
    // Limita a inclinação para manter as duas aberturas do B visíveis.
    gl.uniform3f(angle,
      .17 * cos(t * .82) + y * .54,
      .46 * sin(t * .64 + .82) + x * .6,
      .11 + .105 * sin(t * .81));
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}
