/* RY signature. Draw the eight arms as one continuous lacquered surface. */
(() => {
  'use strict';
  const host = document.querySelector('.sculpture');
  const canvas = host?.querySelector('canvas');
  if (!canvas || !window.IntersectionObserver || navigator.connection?.saveData) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(pointer: coarse)').matches;

  // Join the four rounded bars smoothly, then crown the faces.
  function bar(x,y) {
    x = Math.abs(x) - .803;
    y = Math.abs(y) - .022;
    const a = Math.max(x,0), b = Math.max(y,0);
    return Math.sqrt(a*a + b*b) + Math.min(Math.max(x,y),0);
  }
  function join(a,b) {
    const h = Math.max(.15 - Math.abs(a-b),0);
    return Math.min(a,b) - h*h/.6;
  }
  function distance(x,y,z) {
    const a = (x+y)*Math.SQRT1_2, b = (x-y)*Math.SQRT1_2;
    const s = join(join(bar(x,y),bar(y,x)),join(bar(a,b),bar(b,a)));
    const crown = Math.max(0,s+.022);
    const t = Math.abs(z)*(1+.32*(x*x+y*y)) - .061 + 1.04*crown*crown;
    const u = Math.max(s,0), v = Math.max(t,0);
    return Math.sqrt(u*u+v*v) + Math.min(Math.max(s,t),0) - .183;
  }

  // Solve only one arm. Reflect the top, then turn it through all eight positions.
  function mesh() {
    const n = mobile ? 32 : 48, m = mobile ? 38 : 54;
    const vertices = new Float32Array(8*(n+1)*(2*m+1)*6);
    const indices = new Uint16Array(8*n*2*m*6);
    let it = 0;
    for (let i=0; i<=n; i++) {
      const angle = (i/n - .5)*Math.PI/4;
      for (let j=0; j<=m; j++) {
        const lat = Math.pow(j/m,1.84)*Math.PI*.5;
        let x = Math.cos(angle)*Math.cos(lat), y = Math.sin(angle)*Math.cos(lat), z = Math.sin(lat);
        let lo = 0, hi = 1.1;
        for (let step=0; step<19; step++) {
          const h = (lo+hi)*.5;
          if (distance(x*h,y*h,z*h)>0) hi=h;
          else lo=h;
        }
        x*=lo; y*=lo; z*=lo;
        const e = .001;
        const dx = distance(x+e,y,z)-distance(x-e,y,z);
        const dy = distance(x,y+e,z)-distance(x,y-e,z);
        const dz = distance(x,y,z+e)-distance(x,y,z-e);
        for (let arm=0; arm<8; arm++) {
          const c=Math.cos(arm*Math.PI/4), s=Math.sin(arm*Math.PI/4);
          for (let side=-1; side<=1; side+=2) {
            const k=(arm*(n+1)+i)*(m*2+1)+m+side*j;
            let at = k*6;
            vertices[at++]=x*c-y*s;
            vertices[at++]=y*c+x*s;
            vertices[at++]=z*side;
            vertices[at++]=dx*c-dy*s;
            vertices[at++]=dy*c+dx*s;
            vertices[at++]=dz*side;
            if (i && j) {
              const left=k-2*m-1;
              indices.set([k,left,left-side,k,left-side,k-side],it);
              it+=6;
            }
          }
        }
      }
    }
    return {vertices,indices};
  }

  const vertex = `
    attribute vec3 position, normal;
    uniform vec3 angles;
    varying vec3 point, n;
    mat2 turn(float angle) {
      float c=cos(angle), s=sin(angle);
      return mat2(c,s,-s,c);
    }
    vec3 rotate(vec3 p) {
      p.xy=turn(angles.z)*p.xy;
      p.yz=turn(angles.x)*p.yz;
      p.xz=turn(angles.y)*p.xz;
      return p;
    }
    void main() {
      vec3 p=position;
      vec2 a=vec2(4.1,1.6), b=vec2(-2.2,4.0);
      float u=dot(a,p.xy), v=dot(b,p.xy);
      p.z+=.10*p.x*p.y+.027*sin(u)+.021*cos(v);
      vec2 slope=.10*p.yx+.027*cos(u)*a-.021*sin(v)*b;
      n=rotate(normalize(vec3(normal.xy-slope*normal.z,normal.z)));
      point=rotate(p);
      gl_Position=vec4(point.xy*4.55,-point.z,5.-point.z);
    }`;
  const fragment = `
    precision highp float;
    varying vec3 point, n;
    float band(float h, float a, float b, float f) {
      return smoothstep(a-f,a+f,h)*(1.-smoothstep(b-f,b+f,h));
    }
    void main() {
      vec3 N=normalize(n);
      vec3 V=normalize(vec3(0.,0.,5.)-point);
      vec3 r=normalize(reflect(-V,N)+.24*point);
      float h=r.y+.27*r.x+.16*r.z;
      float side=r.x-.34*r.y;
      float rim=pow(1.-max(dot(N,V),0.),3.);
      vec3 silver=vec3(.91,.97,1.);
      vec3 ice=vec3(.11,.48,1.);
      vec3 col=vec3(.039,.046,.05);
      col+=silver*(.22+.53*smoothstep(-.11,.27,h))*band(h,-.10,.34,.035);
      col+=silver*(.19+.70*(1.-smoothstep(.58,.94,h)))*band(h,.54,1.3,.04);
      col+=silver*(.13+.76*smoothstep(-.72,-.44,h))*band(h,-.80,-.42,.035);
      col+=silver*.72*band(h,.425,.453,.018);
      col+=silver*.9*band(h,-.32,-.299,.021);
      col+=vec3(.8,.95,1.)*band(side,-.92,-.785,.045);
      col+=silver*.65*band(side,.33,.48,.12)*smoothstep(.02,.31,r.z);
      col+=ice*(band(side,.72,.79,.027)+.64*band(h,-.91,-.78,.055));
      col+=ice*.13*smoothstep(.02,.45,r.x)*(1.-smoothstep(-.42,.3,r.y));
      float wrap=.50+.5*dot(N,normalize(vec3(-.7,.9,.6)));
      vec3 cobalt=mix(vec3(.008,.036,.204),vec3(.067,.316,.975),smoothstep(.02,.92,wrap));
      col=cobalt*(.82+.45*col.b)+vec3(.02,.11,.28)*pow(rim,.55)
          +silver*.24*pow(max(0.,col.g),2.)
          +silver*.48*band(h,.465,.493,.012)*smoothstep(.1,.43,r.z)
          +silver*rim*.48;
      col+=vec3(.09,.23,.37)*smoothstep(.68,1.,n.y)*band(h,-.04,.29,.12);
      vec3 peaks=max(col-.70,vec3(0.));
      col=min(col,vec3(.70))+.30*(1.-exp(-3.33*peaks));
      gl_FragColor=vec4(col,1.);
    }`;

  function createRenderer() {
    const gl = canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const {vertices,indices} = mesh();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for (const [name,offset] of [['position',0],['normal',12]]) {
      const loc = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
    }
    const angles = gl.getUniformLocation(program,'angles');
    gl.enable(gl.DEPTH_TEST);
    return (x,y,z) => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(angles,x,y,z);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      if (!host.classList.contains('ready') && gl.getError()===gl.NO_ERROR) host.classList.add('ready');
    };
  }
  let draw, visible=false, frame, last=0, time=0, failed=false;
  let size=0, x=.2, y=.32, roll=.1, tx=0, ty=0, drag=null, spin=0;
  function resize() {
    size=host.clientWidth;
    const w=Math.min(mobile?460:820,Math.round(size*Math.max(1.5,Math.min(devicePixelRatio||1,2))));
    if (w>0 && w!==canvas.width) canvas.width=canvas.height=w;
  }
  function animate(now) {
    frame=requestAnimationFrame(animate);
    const dt=Math.min(.05,(now-last)*.001);
    if (dt < (mobile ? .03 : .015)) return;
    time+=dt; last=now;
    const lag=1-Math.exp(-dt*8);
    x+=(.17+.15*Math.sin(.84*time)+tx-x)*lag;
    y+=(.29+.23*Math.sin(.58*time)+ty+spin-y)*lag;
    roll+=dt*.072;
    if (drag===null) spin*=Math.exp(-dt*2.45);
    draw(x,y,roll);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (reduced.matches) {
      host.classList.remove('ready');
      canvas.style.visibility='hidden';
      return;
    }
    if (!visible || document.hidden || failed) return;
    try {
      if (!draw) draw=createRenderer();
      if (!draw) {failed=true;return;}
      resize();
      canvas.style.visibility='';
      last=0;
      frame=requestAnimationFrame(animate);
    } catch {failed=true;host.classList.remove('ready');}
  }
  host.addEventListener('pointerdown', e=>{
    if (!draw || reduced.matches || !e.isPrimary || !size) return;
    host.setPointerCapture(e.pointerId);
    drag=e.clientX-spin*size/5;
  });
  host.addEventListener('pointermove',e=>{
    if (!draw || reduced.matches || !e.isPrimary || !size) return;
    const rect=host.getBoundingClientRect();
    if (drag!==null) spin=(e.clientX-drag)*5/size;
    ty=(.5-(e.clientX-rect.left)/size)*.62;
    tx=((e.clientY-rect.top)/size-.5)*.58;
  });
  function release(){drag=null;tx=ty=0;}
  for (const evt of ['lostpointercapture','pointerleave','pointercancel']) host.addEventListener(evt,release);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault(); failed=true; draw=null;
    cancelAnimationFrame(frame);
    host.classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored',()=>{failed=false;update();});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize',resize);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();},{rootMargin:'60px'}).observe(host);
})();
