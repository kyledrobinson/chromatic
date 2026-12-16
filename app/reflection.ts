import { hexToRgb } from "./colour";

export const finishes = ["Iridescent", "Liquid", "Prism", "Velvet", "Chrome", "Atmosphere", "Aurora"];
type Settings = { tones: string[]; mode: number; speed: number; cloud: number; paused: boolean };

const fragment = `
precision highp float;
uniform vec2 size, mouse;
uniform float time, mode, cloud;
uniform vec3 a,b,c,d,e;
vec3 spectrum(float x){
  x=clamp(x,0.,1.);
  return mix(mix(mix(mix(a,b,smoothstep(0.,.29,x)),c,smoothstep(.29,.57,x)),d,smoothstep(.57,.82,x)),e,smoothstep(.82,1.,x));
}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=uv-vec2(.69,.51);
  p.x*=size.x/size.y;
  vec2 m=mouse-.5;
  float t=time*.33;
  p+=.145*m+.038*vec2(sin(t),cos(t));
  float x=p.x, y=p.y;
  float r=length(p);
  float wave=.14*sin(4.2*x+t)+.06*cos(7.*x-1.2*t);
  float v=y-wave;
  float field=.42+v+.2*sin(x*4.+v*3.+t);
  float glint=0.;
  float hue=.5+.5*cos(6.*x-2.*y+t);
  if(mode<.5 || (mode>2.5 && mode<4.5)){
    // A twisted satin sheet. Vary the thickness and reflectance along each fold.
    float bend=1.38*sin(1.9*r-t*.48)+.42*sin(4.*y+t*.71)+m.x*.8;
    vec2 q=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*p;
    float f=q.y+.16*sin(q.x*4.2-t)+.11*sin(q.x*2.9+q.y*5.+t);
    float k=f*10.+1.3*sin(3.*q.x+t)+t*.55;
    float fold=.5+.5*sin(k+.77*sin(k+.5));
    float thin=.5+.5*cos(k*2.+1.8*sin(k)+q.x*3.);
    field=.09+.65*fold+.16*thin+.08*sin(q.x*7.+t);
    glint=pow(fold,14.)*.43+.38*pow(thin,27.)*fold;
    hue=.5+.5*sin(f*21.+q.x*5.+t);
    if(mode>2.5 && mode<3.5){
      field=.025+.59*pow(fold,1.6)+.13*thin;
      glint=.07*pow(thin,5.);
    } else if(mode>3.5) {
      field=.11+.65*smoothstep(.4,.56,fold)+.16*sin(k*3.);
      glint=pow(thin,6.)*.6;
    }
  }else if(mode<1.5){
    vec2 q=p;
    for(int i=1;i<5;i++){
      float n=float(i);
      q+=.26/n*vec2(cos(q.y*5.*n+t),sin(q.x*4.*n-t*.72));
    }
    float f=.5+.5*cos(q.x*6.+q.y*4.+t);
    field=.14+.68*f;
    glint=pow(f,18.)*.68;
  }else if(mode<2.5){
    float k=fract(3.*(x-y*.5+.16*abs(y+x*.62)+.08*sin(t)));
    field=.1+.76*k;
    glint=.6*pow(k,14.);
  }else if(mode<5.5){
    field=.17+.8*exp(-3.8*(x*x+.8*v*v))+.13*sin(7.*x+t);
  }else{
    float ridge=exp(-abs(v+.09)*5.);
    field=.04+ridge*(.6+.14*sin(12.*x+t)+.1*sin(56.*x+t))+.12*y;
    glint=ridge*(.18+.12*sin(110.*x+v*4.+t));
  }
  vec3 col=spectrum(field);
  if(mode<.5) col=mix(col,mix(c,d,hue),.33*smoothstep(.28,.68,field));
  if(mode>3.5 && mode<4.5) col=mix(col,vec3(dot(col,vec3(.3,.58,.12))),.68);
  col+=glint*mix(e,vec3(1.),.58)*(1.-cloud*.35);
  col=mix(a*.45,col,smoothstep(-.2,.72,uv.x)*.8+.2);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  gl_FragColor=vec4(col+grain*((mode>2.5 && mode<3.5)?.09:.018),1.);
}`;

function shader(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {alpha:false,antialias:false,powerPreference:"low-power"});
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, "attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}"],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const part = gl.createShader(type)!;
    gl.shaderSource(part,source);
    gl.compileShader(part);
    gl.attachShader(program,part);
    gl.deleteShader(part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program,"p");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const loc = (key:string) => gl.getUniformLocation(program,key);
  const [size,mouse,time,mode,cloud,...colours] = "size mouse time mode cloud a b c d e".split(" ").map(loc);
  return {
    paint(s:Settings,t:number,x:number,y:number) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(size,canvas.width,canvas.height);
      gl.uniform2f(mouse,x,y);
      gl.uniform1f(time,t);
      gl.uniform1f(mode,s.mode);
      gl.uniform1f(cloud,s.cloud);
      s.tones.forEach((hex,i)=>{
        const {r,g,b}=hexToRgb(hex);
        gl.uniform3f(colours[i],r/255,g/255,b/255);
      });
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    destroy(){ gl.deleteBuffer(buffer); gl.deleteProgram(program); }
  };
}

// Keep the same palette and controls when GPU rendering is unavailable.
function ribbons(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  return {
    paint({tones,mode}:Settings,t:number,x:number,y:number) {
      const w=canvas.width,h=canvas.height;
      const [a,b,c,d,e]=tones;
      const stops=[[a,b,c,d,e,c,b],[a,b,c,d,c,b],[a,c,d,e],[a,b,c,b,a],[a,b,"#fff",a,e,c],[a,b,c,d],[a,b,d,c,a]][mode];
      ctx.fillStyle=a;
      ctx.fillRect(0,0,w,h);
      for(let i=0;i<4;i++){
        const top=h*(i*.27-.39+y*.3+.08*Math.sin(i+t*.4));
        const shift=w*(.53+x*.35+.12*Math.cos(t*.25+i));
        const fill=ctx.createLinearGradient(shift*.4,top,shift*.49,top+h*(mode===5?1:.37));
        stops.forEach((colour,j)=>fill.addColorStop(j/(stops.length-1),colour));
        ctx.fillStyle=fill;
        ctx.beginPath();
        ctx.moveTo(0,h);
        if(mode===2) ctx.lineTo(w,top);
        else ctx.bezierCurveTo(shift*.5,top+h,shift*.86,top-h*.55,w,top+h*.1);
        ctx.lineTo(w,h);
        ctx.fill();
      }
    },
    destroy(){}
  };
}

export function mountArt(host: HTMLDivElement, initial:Settings) {
  let canvas = document.createElement("canvas");
  let renderer = shader(canvas);
  if (!renderer) {
    canvas = document.createElement("canvas");
    renderer = ribbons(canvas);
  }
  if (!renderer) return;
  host.replaceChildren(canvas);
  let settings=initial, visible=false, frame=0, last=0, elapsed=0;
  let x=.5,y=.5,tx=x,ty=y;
  function draw(){
    renderer!.paint(settings,elapsed,x,y);
  }
  function tick(now:number){
    if(now-last>=32) {
      elapsed+=Math.min(65,now-last)*settings.speed/1000;
      last=now;
      x+=(tx-x)*.09;
      y+=(ty-y)*.09;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    draw();
    if(visible && !settings.paused && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function move(event:PointerEvent){
    if(settings.paused) return;
    const rect=host.getBoundingClientRect();
    tx=(event.clientX-rect.left)/rect.width;
    ty=1-(event.clientY-rect.top)/rect.height;
  }
  const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();});
  const resize=new ResizeObserver(()=>{
    const scale=Math.min(window.devicePixelRatio,1.6,1500/host.clientWidth);
    canvas.width=Math.round(host.clientWidth*scale);
    canvas.height=Math.round(host.clientHeight*scale);
    draw();
  });
  const stage=host.parentElement!;
  viewport.observe(host);
  resize.observe(host);
  stage.addEventListener("pointermove",move);
  document.addEventListener("visibilitychange",schedule);
  return {
    update(next: Settings){ settings=next;schedule(); },
    destroy(){
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove",move);
      document.removeEventListener("visibilitychange",schedule);
      viewport.disconnect();
      resize.disconnect();
      renderer!.destroy();
      canvas.remove();
    }
  };
}
