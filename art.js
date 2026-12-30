/* Orthographic surface, sparse pattern and circuit layers. */
(() => {
  const canvas = document.querySelector('#model');
  let ctx = canvas.getContext('2d');
  const blue = '#1647ff', dark = '#082fdf', deep = '#0420ad', light = '#739fff', paper = '#f9fbff';
  const unit = 720;
  const {sin, exp, PI} = Math;
  const project = (u, v, h=0) => [363 + 320*u - 286*v, 289 + 129*u + 150*v - h];
  const polygon = (vertices, fill, color, weight=1, opacity=1) => {
    ctx.beginPath();
    for (const [x,y] of vertices) ctx.lineTo(x,y);
    ctx.globalAlpha=opacity;
    if (fill) {ctx.closePath(); ctx.fillStyle=fill; ctx.fill()}
    if (color) {ctx.strokeStyle=color; ctx.lineWidth=weight; ctx.stroke()}
    ctx.globalAlpha=1;
  };
  const line = (a,b,color,width=1,opacity=1)=>polygon([a,b],null,color,width,opacity);
  const point = ([x,y],size,c=blue,opacity=1) => {
    ctx.globalAlpha=opacity;ctx.fillStyle=c;ctx.fillRect(x-size/2,y-size/2,size,size);ctx.globalAlpha=1;
  };
  const plus = ([x,y],r=4,c=blue,alpha=.72) => {
    line([x-r,y],[x+r,y],c,1,alpha);line([x,y-r],[x,y+r],c,1,alpha);
  };
  const corners = (z,off=0)=>[[-off,-off],[1+off,-off],[1+off,1+off],[-off,1+off],[-off,-off]].map(([u,v])=>project(u,v,z));
  const rect = (u,v,w,h,z,fill,c,l,o) => polygon([[u,v],[u+w,v],[u+w,v+h],[u,v+h],[u,v]].map(([a,b])=>project(a,b,z)),fill,c,l,o);
  let seed;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const interp=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
  function guides(){
    // Registration marks and divisions along the projected axes.
    for(const v of [0,1]){
      const pos=t=>v ? project(1.055,t,0) : project(t,1.055,0);
      for(let i=0;i<=80;i++){
        const [x,y]=pos(i/80);
        const length=i%10===0?7:i%5===0?4:2;
        line([x,y],[x+(v?1:-1)*length*.44,y+length],blue,.8,i%10===0?.85:.46);
      }
    }
    for(let i=0;i<36;i++)for(let j=0;j<31;j++){
      const x=10+i*20,y=10+j*20;
      const d=Math.hypot((x-360)/390,(y-320)/340);
      point([x,y],1.3,'#94abd8',Math.max(0, .62*(1.17-d)));
    }
    ctx.setLineDash([3,5]);
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
      const a=project(u,v,-36), b=project(u,v,268);
      line(a,b,light,.8,.82);
      plus(a,4);plus(b,4);
    }
    for(const z of [0,184]){
      for (const v of [0,1]){
        for(const cross of [false,true]) {
          const p=t=>cross?project(v,t,z):project(t,v,z);
          line(p(-.14),p(1.14),light,.75,.7);
        }
      }
    }
    ctx.setLineDash([]);
    for (const [x,y] of [[106,132],[645,80],[670,519],[43,524],[259,56]])plus([x,y],3.7,light);
  }
  function base(z){
    const c=corners(z);
    ctx.save();
    ctx.filter='blur(19px)';
    polygon(c.map(([x,y])=>[x,y+21]),'#4a78ee',null,0,.24);
    ctx.restore();
    for (let i=1;i<=2;i++){
      const [a,b]=c.slice(i,i+2);
      polygon([a,b,[b[0],b[1]+10],[a[0],a[1]+10]],i===1?deep:dark);
      for (let k=0;k<180;k++) {
        const [x,y]=interp(a,b,k/180);
        line([x,y+1],[x,y+9],light,.64,.65);
      }
    }
    polygon(c,'#e3efff',blue,1.1);
    for(let i=0;i<=60;i++){
      line(project(i/60,0,z),project(i/60,1,z),blue,.46,.54);
      line(project(0,i/60,z),project(1,i/60,z),blue,.46,.54);
    }
    for(let i=0;i<920;i++){
      let u=Math.floor(rand()*60)/60,v=Math.floor(rand()*60)/60;
      const len=Math.min(1-u,(1+Math.floor(rand()*9))/60), ht=Math.min(1-v,(1+Math.floor(rand()*3))/60);
      rect(u,v,len*.955,ht*.93,z,rand()<.52?blue:dark,null,0,rand()*.53+.33);
    }
    for(let i=0;i<235;i++){
      const u=Math.floor(rand()*29)/30,v=Math.floor(rand()*29)/30;
      const a=project(u,v,z),b=project(u+rand()*(1-u),v,z),c=project(u,v+rand()*(1-v),z);
      polygon([b,a,c],null,paper,.7,.85);point(a,2.4,paper,.92);
    }
    polygon(c,null,blue,1.2);
    for(const p of c)point(p,4.4);
  }
  function columns(z,top,n){
    for(let i=0;i<n;i++){
      const u=Math.round(rand()*32)/32,v=Math.round(rand()*32)/32;
      const p=project(u,v,z),q=project(u,v,top);
      line(p,q,blue,rand()*.62+.25,rand()*.34+.06);
      point(p,rand()*3+1,blue,.8);
      if(i%3===0)point(interp(p,q,rand()),1.75,blue,.7);
    }
  }
  function matrix(z){
    const edges=corners(z);
    polygon(edges,'#eff6ff',blue,.92,.89);
    const N=90;
    for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
      const k=Math.abs(i-j);
      const block=[6,12,23].some(s=>Math.floor(i/s)===Math.floor(j/s)&&rand()<.68);
      const dense=block||Math.min(i%17,j%17)===0||Math.abs(k-28)<2||Math.abs(k-50)<1||rand()<.075;
      const p=project(i/N,j/N,z);
      if(dense){
        const h=rand()*(block?9:4);
        line(p,[p[0],p[1]-h],dark,block?2.45:1.55,rand()*.5+.44);
        point([p[0],p[1]-h],2.55,blue);
      }else point(p,1.45,blue,.47);
    }
    for (let i=1;i<=2;i++){
      const [a,b]=edges.slice(i,i+2);
      for(let j=0;j<=180;j++){
        const [x,y]=interp(a,b,j/180);
        line([x,y],[x,y+4],blue,.96,.8);
      }
    }
    for(const p of edges)point(p,5);
  }
  function field(u,v) {
    const gauss = (x,y,w,h)=>exp(-((u-x)**2/w+(v-y)**2/h));
    const end=Math.pow(Math.max(0,sin(u*PI)*sin(v*PI)),.55);
    return end*(211*gauss(.61,.36,.069,.056)+106*gauss(.22,.71,.043,.05)
      +48*gauss(.83,.82,.052,.04)-52*gauss(.45,.79,.029,.03)+14*sin(9*u+7*v));
  }
  function surface(z) {
    const N=112;
    const mesh=Array.from({length:N+1},(_,i)=>Array.from({length:N+1},(_,j)=>project(i/N,j/N,z+field(i/N,j/N))));
    for(let i=0;i<N;i++){
      const a=mesh[i],b=mesh[i+1];
      polygon([...a,...b.slice().reverse()],'#f4f8ff','#f4f8ff',.6,.97);
      polygon(a,null,blue,i%8===0?1.45:.73,.96);
      for(let j=0;j<=N;j++) {
        line(a[j],b[j],dark,j%8===0?1.11:.59,.9);
        if((i%8===0)&&(j%8===0))point(a[j],2.65,dark);
      }
    }
    polygon(mesh[N],null,dark,1.3);
    polygon(corners(z).slice(1,4),null,dark,1.1);
    for(const p of corners(z))point(p,4.2);
  }
  const figure=canvas.closest('.figure');
  const planes=['wafer','sparse','field','probe'].map(id=>document.getElementById(id));
  const [wafer,sparse,fieldCanvas,probe]=planes;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const uRead=document.querySelector('#read-u'), vRead=document.querySelector('#read-v');
  let lastWidth=0,frame=0;
  const surfacePoint=(u,v)=>project(u,v,184+field(u,v));
  const start=[...surfacePoint(.72,.54),0,0], current=[...start];
  let goal=start;
  function prepare(el,ratio,height=620) {
    el.width=Math.round(unit*ratio);
    el.height=Math.round(height*ratio);
    ctx=el.getContext('2d');
    ctx.scale(ratio,ratio);
    ctx.lineJoin='round';
  }
  function render(){
    const scale=Math.min(2.5,Math.max(1.5,canvas.clientWidth*devicePixelRatio/unit*1.35));
    seed=461;
    prepare(canvas,scale); guides();
    prepare(wafer,scale); base(0); columns(0,92,275);
    prepare(sparse,scale); matrix(92); columns(92,184,158);
    prepare(fieldCanvas,scale); surface(184);
    prepare(probe,Math.min(scale,1.7)); sample();
  }
  // Invert the projection along a camera ray, keeping the nearest fold.
  // The front-to-back envelope clips probes that would cross the ridge.
  const extent=286/320;
  function locate(x,y) {
    const a=clamp((x-363)/320,-extent+.01,.99);
    const near=Math.min(1,(1-a)/extent),far=Math.max(0,-a/extent);
    const at=v=>105+129*(a+v*extent)+150*v-field(a+v*extent,v);
    let v=near,closest=near,low=at(near);
    if(y>=low)return [a+v*extent,v];
    for(let i=1;i<=180;i++){
      const n=near+(far-near)*i/180;
      const py=at(n);
      if(py<=y){
        let front=v,back=n;
        for(let j=0;j<8;j++){
          const mid=(front+back)/2;
          if(at(mid)>y)front=mid;else back=mid;
        }
        return [a+front*extent,front];
      }
      if(py<low){closest=n;low=py}
      v=n;
    }
    return [a+closest*extent,closest];
  }
  // Compute an occlusion map once. Along a ray, v decreases with depth.
  const resolution=300;
  const envelope=new Float32Array((2*resolution+1)*(resolution+1));
  for(let col=0;col<=2*resolution;col++){
    const a=col/resolution-1;
    let low=Infinity;
    for(let j=resolution;j>=0;j--){
      const v=j/resolution,u=a+extent*v;
      if(u<=1 && u>=0)low=Math.min(low,surfacePoint(u,v)[1]);
      envelope[col*(resolution+1)+j]=low;
    }
  }
  function sample(){
    const [mx,my,x,y]=current;
    const [u,v]=locate(mx,my);
    const [px,py]=surfacePoint(u,v);
    ctx=probe.getContext('2d');
    ctx.clearRect(0,0,unit,620);
    const accent='#ff4b18';
    // Draw the two parameter curves through the sampled point.
    for(const row of [true,false]){
      let curve=[];
      const draw=()=>{
        polygon(curve,null,'white',3,.9);
        polygon(curve,null,accent,1.6,.98);
        curve=[];
      }
      for(let i=0;i<=200;i++){
        const a=row?i/200:u,b=row?v:i/200;
        const p=surfacePoint(a,b);
        const low=envelope[Math.round((a-extent*b+1)*resolution)*(resolution+1)+Math.round(b*resolution)];
        if(p[1]<low+3.5)curve.push(p);
        else if(curve.length)draw();
      }
      draw();
    }
    ctx.beginPath();ctx.arc(px,py,5.4,0,2*PI);
    ctx.fillStyle=accent;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
    uRead.textContent=u.toFixed(2);vRead.textContent=v.toFixed(2);
    figure.style.setProperty('--shift-x',x.toFixed(2)+'px');
    figure.style.setProperty('--shift-y',y.toFixed(2)+'px');
    figure.style.setProperty('--tilt',(-x*.16).toFixed(2)+'deg');
  }
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function step(){
    frame=0;
    let moving=false;
    for(let i=0;i<4;i++){
      const delta=goal[i]-current[i];
      if(Math.abs(delta)>(i<2?.22:.04)){
        current[i]+=delta*.145;
        moving=true;
      }else current[i]=goal[i];
    }
    sample();
    if(moving)frame=requestAnimationFrame(step);
  }
  function target(next){
    goal=next;
    if(reduced.matches){
      current.splice(0,4,next[0],next[1],0,0);
      sample();
    }else if(!frame)frame=requestAnimationFrame(step);
  }
  function move(event){
    if(event.target.closest('.layer'))return;
    const box=figure.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width-.5, y=(event.clientY-box.top)/box.height-.47;
    const dx=x*20,dy=y*14;
    target([clamp((x+.5)*720-dx*720/box.width,78,682),(y+.47)*620-dy*620/box.height,dx,dy]);
  }
  figure.addEventListener('pointermove',move);
  figure.addEventListener('pointerdown',move);
  figure.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')target(start)});
  reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);frame=0;current.splice(0,4,...start);sample()});
  new ResizeObserver(()=>{
    if (canvas.clientWidth===lastWidth) return;
    lastWidth=canvas.clientWidth;
    render();
  }).observe(canvas);

  for(const part of document.querySelectorAll('[data-part]')){
    const name=part.dataset.part;
    prepare(part,1.15,520);
    seed=461;
    ({base,matrix,surface})[name](name==='surface' ? 90 : 175);
  }

  // Draw the same field in plan view as a set of elevation contours.
  const contour=document.querySelector('#contours');
  function drawContours(){
    prepare(contour,2,520);
    const n=144, interval=3.35;
    const heights=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>field(i/n,j/n)));
    const paths=[new Path2D(),new Path2D()];
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const h=[heights[i][j],heights[i+1][j],heights[i+1][j+1],heights[i][j+1]];
      const first=Math.max(1,Math.ceil(Math.min(...h)/interval));
      const last=Math.floor(Math.max(...h)/interval);
      for(let k=first;k<=last;k++){
        const level=k*interval;
        const path=paths[k%5===0?1:0];
        let move=true;
        for(let t=0;t<4;t++){
          const a=h[t],b=h[(t+1)%4];
          if((a<level)===(b<level))continue;
          const f=(level-a)/(b-a);
          const x=(i+[f,1,1-f,0][t])*unit/n;
          const y=(j+[0,f,1,1-f][t])*520/n;
          if(move)path.moveTo(x,y);else path.lineTo(x,y);
          move=!move;
        }
      }
    }
    ctx.strokeStyle='#467aff';ctx.lineWidth=.88;ctx.stroke(paths[0]);
    ctx.strokeStyle='#84b4ff';ctx.lineWidth=1.55;ctx.stroke(paths[1]);
  }
  requestAnimationFrame(()=>requestAnimationFrame(drawContours));
})();
