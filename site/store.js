(() => {
  const button=$('viewTools'), panel=$('viewOptions');
  function expand(open){
    panel.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    button.textContent=open?'Hide options −':'View options ＋';
  }
  panel.addEventListener('click',event=>{
    if(event.target.closest('button')){
      expand(false);
      button.focus({preventScroll:true});
    }
  });
  document.addEventListener('pointerdown',event=>{
    if(!panel.hidden&&!panel.contains(event.target)&&!button.contains(event.target))expand(false);
  });
  button.onclick=()=>expand(panel.hidden);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden){expand(false);button.focus()}
  });
  const quote=document.createElement('button');
  quote.className='outline';
  quote.textContent='Get quote';
  quote.onclick=()=>window.openRequest('selected');
  $('customBtn').after(quote);
  quote.id='selectedQuote';
  const url=new URL(location.href);
  const action=url.searchParams.get('action');
  if(action){
    url.searchParams.delete('action');
    history.replaceState(null,'',url);
    if(action==='bag')showBag();
    if(action==='quote')window.openRequest('selected');
    if(action==='add')$('customBtn').click();
  }
})();