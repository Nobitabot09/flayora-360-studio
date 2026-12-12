// Measure tiny previews only. Keep the original pixels and aspect ratio on screen.
const fitStoryPhoto = (() => {
  const viewport=document.getElementById('storyViewport');
  const frame=document.getElementById('storyFit');
  const cache=new Map();
  const full=[0,0,1,1];
  let revision=0, active=null;
  function bounds(image){
    const n=128, canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,n,n);
    const data=ctx.getImageData(0,0,n,n).data;
    const rim=[];
    for(let i=0;i<n;i++)rim.push(i*4,((n-1)*n+i)*4,i*n*4,(i*n+n-1)*4);
    const median=channel=>rim.map(j=>data[j+channel]).sort((a,b)=>a-b)[rim.length/2];
    const bg=[0,1,2,3].map(median);
    const foreground=j=>bg[3]<30?data[j+3]>28:data[j+3]>25&&Math.max(
      Math.abs(data[j]-bg[0]),Math.abs(data[j+1]-bg[1]),Math.abs(data[j+2]-bg[2]))>17;
    if(rim.filter(foreground).length>rim.length*.12)return full;
    const rows=new Uint8Array(n),cols=new Uint8Array(n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(foreground((y*n+x)*4)){rows[y]++;cols[x]++}
    const span=counts=>{
      let lo=0,hi=n;
      while(lo<n&&counts[lo]<2)lo++;
      while(hi>lo&&counts[hi-1]<2)hi--;
      return [Math.max(0,lo-6)/n,Math.min(n,hi+6)/n];
    };
    const [l,r]=span(cols),[t,b]=span(rows);
    if(r-l<.30||b-t<.30||(r-l)*(b-t)<.21)return full;
    return [l,t,r-l,b-t];
  }
  function layout(){
    if(!active)return;
    const {img,box}=active,[x,y,w,h]=box;
    const ratio=img.naturalWidth*w/(img.naturalHeight*h);
    const width=Math.min(viewport.clientWidth,viewport.clientHeight*ratio);
    if(!width||!Number.isFinite(ratio))return;
    frame.style.width=width+'px';
    frame.style.height=width/ratio+'px';
    Object.assign(img.style,{width:100/w+'%',height:100/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
    frame.style.opacity='1';
  }
  if('ResizeObserver' in window)new ResizeObserver(layout).observe(viewport);
  else window.addEventListener('resize',layout);
  return function fit(img,src,photo){
    if(active&&img.getAttribute('src')===src){layout();return}
    const ticket=++revision;
    active=null;frame.style.opacity='0';
    if(!src){img.removeAttribute('src');return}
    img.onload=()=>{
      if(ticket!==revision)return;
      const render=()=>{
        if(ticket!==revision)return;
        let box=full;
        if(photo){
          try{box=cache.get(src)||bounds(img);cache.set(src,box)}catch{}
        }
        active={img,box};layout();
      };
      if(photo&&!cache.has(src)&&'requestIdleCallback' in window)requestIdleCallback(render,{timeout:160});
      else requestAnimationFrame(render);
    };
    img.onerror=()=>{if(ticket===revision){frame.style.opacity='1';img.removeAttribute('style')}};
    img.src=src;
  };
})();