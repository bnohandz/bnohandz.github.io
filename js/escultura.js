// Nó de trevo. Cada anel do tubo é perpendicular à tangente da curva.
const TAU = 2 * Math.PI;
const { sin, cos, hypot } = Math;

function mesh(steps = 192, sides = 48) {
  const vertices = [];
  const indices = [];

  for (let i = 0; i <= steps; i++) {
    const t = TAU * i / steps;
    const x = sin(t) + 2 * sin(2 * t);
    const y = cos(t) - 2 * cos(2 * t);
    const z = -1.12 * sin(3 * t);
    const dx = cos(t) + 4 * cos(2 * t);
    const dy = -sin(t) + 4 * sin(2 * t);
    const dz = -3.36 * cos(3 * t);
    const length = hypot(dx, dy, dz);
    const u = -dy / hypot(dx, dy);
    const v = dx / hypot(dx, dy);

    for (let j = 0; j < sides; j++) {
      const angle = TAU * j / sides;
      const nx = u * cos(angle) - v * dz / length * sin(angle);
      const ny = v * cos(angle) + u * dz / length * sin(angle);
      const nz = hypot(dx, dy) / length * sin(angle);
      const r = 0.86 + 0.075 * cos(3 * t + 0.6);
      vertices.push(x + r * nx, y + r * ny, z + r * nz, nx, ny, nz);
      if (i === steps) continue;
      const a = i * sides + j;
      const b = i * sides + (j + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const vertex = `
  attribute vec3 position;
  attribute vec3 normal;
  uniform vec3 angle;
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
    gl_Position = vec4(P.xy / 4.15, -P.z / 5.0, 1.0);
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
    vec3 ink = vec3(.045, .032, .070);
    vec3 lilac = vec3(.75, .69, .86);
    vec3 sky = mix(vec3(.39,.39,.49), vec3(1.,1.,.99), smoothstep(.15, .95, h));
    vec3 color = mix(lilac * (.74 - .34 * h), sky, smoothstep(-.17, .3, h));
    color = mix(color, ink, band(h + .065, .095, .21));
    color = mix(color, ink, band(h - .58 + .16 * side, .019, .13));
    color = mix(color, ink, band(side + .78, .065, .20));
    color += vec3(1.,.96,.89) * band(h - .32, .043, .09) * .78;
    color += vec3(.85,.91,1.) * band(side - .6, .03, .135) * .84;
    color += vec3(1.,.88,.91) * band(h + .56, .02, .18) * .55;
    color = mix(color, ink, .93 * band(h + .79, .01, .23));
    color *= .81 + .19 * smoothstep(-1.,1.,P.z);
    color *= 1. - .69 * pow(1. - abs(n.z), 3.);
    color += .7 * pow(1. - abs(n.z), 10.);
    gl_FragColor = vec4(color, 1.);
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
  return (t, x, y) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angle, .36 * cos(t * .51) + y, .42 * sin(t * .44) + x, .34 + t * .22);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}
