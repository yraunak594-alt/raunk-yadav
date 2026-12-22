/* Film strip geometry, then the VÔTRE lathe, in local WebGL. */
(() => {
  'use strict';
  const c = x=>Math.min(1,Math.max(0,x));
  const ramp=(a,b,t)=>{const x=c((t-a)/(b-a));return x*x*(3-2*x)};
  const TAU=Math.PI*2;
  function surface(host, onLoss) {
    const canvas=host.querySelector('canvas');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl) return null;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLoss()});
    function program(vs,fs) {
      const p=gl.createProgram();
      for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p,s);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      gl.useProgram(p);
      const loc={};
      return {
        sampler(name,n){gl.uniform1i(gl.getUniformLocation(p,name),n)},
        uni(name,...vals){const h=loc[name]||(loc[name]=gl.getUniformLocation(p,name));gl['uniform'+vals.length+'f'](h,...vals)},
        attribute(name,n,arr){
          const h=gl.getAttribLocation(p,name),buf=gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER,buf);
          gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
          gl.enableVertexAttribArray(h);gl.vertexAttribPointer(h,n,gl.FLOAT,false,0,0);
        }
      }
    }
    function resize(width,height) {
      const density=Math.min(devicePixelRatio||1,2,2450/width,1780/height);
      const w=Math.round(width*density),h=Math.round(height*density);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
    }
    function texture(img) {
      const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      if((img.naturalWidth & (img.naturalWidth-1))===0 && (img.naturalHeight & (img.naturalHeight-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
      return t;
    }
    return {gl,program,texture,resize};
  }
  // Individual panels follow a continuous bow. Velocity changes the depth along its tangent.
  function gallery(host,images,loss){
    const ctx=surface(host,loss);
    if(!ctx)return;
    const {gl,program,texture,resize}=ctx;
    const {uni,attribute,sampler}=program(`
      precision highp float;
      attribute vec2 a;
      uniform vec4 layout0;
      uniform vec4 pose;
      uniform vec4 move;
      varying vec2 uv;
      varying float shade;
      void main(){
        vec2 p=a-.5;
        vec2 screen=layout0.xy;
        float W=layout0.z,H=layout0.w;
        float entrance=pose.y, lift=pose.z, away=move.y;
        float sx=pose.x*(.08+.92*entrance);
        float xx=(sx+p.x*W*(1.+.035*lift))*2./screen.x;
        float q=xx*xx;
        float bend=move.x;
        float h=H*(1.+.076*q+.042*lift)*(.85+.15*entrance);
        float x=xx*(1.-.052*min(q,2.));
        float yc=move.w-mix(.084,.16,smoothstep(.99,1.95,screen.x/screen.y))*q+.035*xx*move.z-.043*lift;
        yc+=bend*(p.x*.024+xx*.06);
        float y=yc+p.y*h/screen.y;
        float k=smoothstep(0.,1.,away);
        x+=.28*k+p.y*bend*.025;
        y-=k*(.68+.42*xx+.15*p.y);
        y+=.26*(1.-entrance)+.016*sin(xx*2.5+move.z)*entrance;
        x+=.12*p.y*(1.-entrance);
        gl_Position=vec4(x,1.-2.*y,0.,1.);
        uv=a;
        shade=1.-.12*q+.09*lift+.025*p.x+pose.w;
      }`,`
      precision mediump float;
      varying vec2 uv;
      varying float shade;
      uniform sampler2D shot,motion;
      uniform float reveal;
      uniform vec4 paper;
      void main(){
        vec2 pt=uv-.5;
        vec2 mask=(abs(pt)-.5)*paper.xy+paper.w;
        float rc=length(max(mask,0.))+min(max(mask.x,mask.y),0.)-paper.w;
        if(rc>0.)discard;
        vec2 crop=vec2(min(1.,paper.x/paper.y*1.777),min(1.,paper.y/paper.x*.5625));
        vec3 color=texture2D(shot,pt*crop*paper.z+.5).rgb;
        if(reveal>.001)color=mix(color,texture2D(motion,pt*crop*paper.z+.5).rgb,reveal);
        gl_FragColor=vec4(color*shade,1.);
      }`);
    const coords=[];
    for(let j=0;j<38;j++){
      const l=j/38,r=(j+1)/38;
      coords.push(l,0,r,0,l,1,l,1,r,0,r,1);
    }
    attribute('a',2,coords);
    const tex=images.map(texture);
    sampler('motion',1);
    gl.activeTexture(gl.TEXTURE1);
    texture(images[0]);gl.activeTexture(gl.TEXTURE0);
    let last=-1;
    return (cards,v)=>{
      resize(v.w,v.h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      uni('layout0',v.w,v.h,v.tw,v.th);
      uni('move',v.speed,v.leave,v.turn,v.mid);
      if(v.playing && v.clip.readyState>=2 && last!==v.clip.currentTime){
        gl.activeTexture(gl.TEXTURE1);
        try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v.clip);last=v.clip.currentTime}
        catch{v.playing=false}
        gl.activeTexture(gl.TEXTURE0);
      }
      for(const card of cards){
        uni('reveal',v.sample===card.index?v.mix:0);
        gl.bindTexture(gl.TEXTURE_2D,tex[card.index]);
        uni('pose',card.x,card.intro,card.focus,card.glint);
        uni('paper',v.tw,v.th,1-.05*card.focus,Math.min(7,v.tw*.023));
        gl.drawArrays(gl.TRIANGLES,0,coords.length/2);
      }
    }
  }
  function model(host,label,mesh,loss){
    const ctx=surface(host,loss);
    if(!ctx)return;
    const {gl,program,texture,resize}=ctx;
    const aa=!!gl.getExtension('OES_standard_derivatives');
    const {uni,attribute}=program(`
      precision highp float;
      attribute vec3 point;
      attribute vec3 normal;
      attribute vec3 mapping;
      uniform vec4 pose;
      uniform vec4 scene;
      varying vec3 n,local,p;
      varying vec2 wire;
      vec3 tilt(vec3 q){
        float s=sin(pose.x),c=cos(pose.x);
        q.xz=mat2(c,-s,s,c)*q.xz;
        s=sin(pose.y);c=cos(pose.y);
        q.yz=mat2(c,s,-s,c)*q.yz;
        s=sin(pose.z);c=cos(pose.z);
        q.xy=mat2(c,s,-s,c)*q.xy;
        return q;
      }
      void main(){
        local=mapping;n=tilt(normal);
        vec3 pos=point;
        float part=mapping.z;
        pos.y-=2.56;
        float section=(part<2.5||part>7.5)?-1.0:((abs(part-4.)<.5||abs(part-7.)<.5)?1.0:0.);
        pos.y+=pose.w*(section<-.5?-.81:(section<.5?.19:1.13));
        p=tilt(pos);
        float persp=1.-p.z/14.;
        gl_Position=vec4(p.x*scene.y,p.y*scene.x,-p.z*.16,persp);
        wire=vec2(mapping.x*4.4563384,mapping.y*6.);
      }`,
      (aa?'#extension GL_OES_standard_derivatives : enable\n':'')+`
      precision highp float;
      uniform sampler2D ink;
      uniform vec4 scene;
      uniform vec3 beam;
      varying vec3 n,local,p;
      varying vec2 wire;
      float pane(float u,float middle,float size,float edge){
        return 1.-smoothstep(size,size+edge,abs(u-middle));
      }
      void main(){
        vec3 N=normalize(n), V=normalize(vec3(0.,0.,14.)-p);
        vec3 R=reflect(-V,N);
        float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float az=atan(R.x,R.z)+beam.x;
        float mat=local.z;
        float collar=1.-step(.5,abs(mat-3.));
        float bulb=1.-step(.5,abs(mat-4.));
        float coat=1.-bulb*.71;
        float haze=mix(.35,.07,collar)+bulb*.25;
        float s=0.;
        s+=pane(az,-1.47,.10,haze)*.52;
        s+=pane(az,.51,.15,haze*1.45)*.37;
        s+=pane(az,-2.09,.035,.115)*.46;
        s+=pane(az,1.99,.05,haze*.76)*.87;
        s+=pane(az,1.68,.12,haze)*.2;
        s+=pane(az,-.99,.18,.45)*.09;
        s*=.91-.32*R.y;
        s+=.72*pow(max(0.,R.y),4.);
        vec3 gold=vec3(1.,.9,.77);
        vec3 base=mix(vec3(.042,.035,.04),vec3(.086,.069,.058),collar);
        vec3 color=base+gold*(s*coat*(.66+collar*.81)+(.18+f)*f*.58);
        vec2 uv=vec2(.5+local.x/3.,1.-(local.y-.14)/2.72);
        if(abs(mat-1.)<.5 && uv.x>0. && uv.x<1. && uv.y>0. && uv.y<1.){
          float type=texture2D(ink,uv).r;
          color=mix(color*.74+vec3(.039,.038,.044),vec3(.984,.97,.951),type);
        }
        vec2 d=abs(fract(wire-.5)-.5);
        vec2 lineWidth=`+(aa?'max(fwidth(wire),vec2(.0001))':'vec2(.023)')+`;
        vec2 stroke=(1.-smoothstep(vec2(.16),vec2(1.05),d/lineWidth))*(1.-smoothstep(vec2(.19),vec2(.66),lineWidth));
        float mesh=max(stroke.x,stroke.y);
        vec3 clay=vec3(.85,.811,.732)*(.72+.24*max(0.,dot(N,normalize(vec3(-.49,.54,.83))))+.19*f)+s*.09;
        vec3 drawn=mix(clay*1.1,vec3(.18,.12,.09),mesh*.83);
        if(abs(mat-6.)<.5)color+=.32;
        if(abs(mat-5.)<.5)color*=.34;
        if(mat>7.5){
          if(scene.z<.5)discard;
          color=vec3(.055,.042,.03)+gold*(s*.65+f*.75);
        }
        float cut=(scene.z*6.5-3.25)+p.y-.24*p.x+R.x*.042;
        float amount=smoothstep(-.55,.55,cut);
        color=mix(drawn,color,amount)+vec3(.92,.33,.12)*pane(cut,.02,.003,.026)*.92;
        gl_FragColor=vec4(color,1.);
      }`);
    // Nine parts from the saved Blender scene. One indexed draw with material IDs.
    const [count,triangles]=new Uint32Array(mesh,0,2);
    if(!count || 8+count*16+triangles*6!==mesh.byteLength)throw new Error('Invalid vessel buffer');
    const vertices=new Int16Array(mesh,8,count*8);
    const pos=new Float32Array(count*3),norm=new Float32Array(count*3),maps=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const a=i*8,b=i*3;
      for(let j=0;j<3;j++){
        pos[b+j]=vertices[a+j]/5800;
        norm[b+j]=vertices[a+j+3]/32760;
      }
      maps[b]=vertices[a+6]/10000;
      maps[b+1]=pos[b+1];
      maps[b+2]=vertices[a+7];
    }
    attribute('point',3,pos);attribute('normal',3,norm);attribute('mapping',3,maps);
    const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(mesh,8+count*16),gl.STATIC_DRAW);
    texture(label);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    return (progress,x,y)=>{
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return;
      resize(w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const pack=ramp(.13,.72,progress),finish=ramp(.76,1.91,progress),surface=ramp(.68,1.36,progress);
      const zoom=.218+.075*pack+.021*finish;
      uni('pose',-1.68+2.02*pack-.39*finish+x*.14,-.20+.245*finish+y*.14,.35-.54*pack+.19*finish,1.-pack);
      uni('scene',zoom,zoom*h/w,surface,0);
      uni('beam',.91-1.82*ramp(.78,1.84,progress)+x*.32,0,0);
      gl.drawElements(gl.TRIANGLES,triangles*3,gl.UNSIGNED_SHORT,0);
    }
  }
  window.FilmStage={gallery,model};
})();
