/* Telegram Mini App client integration; this is a launch/viewport adapter, NOT authentication. */
(function(root){
'use strict';
function create({host=root, botUsername='almaty_courier_3d_bot', appName='Play'}={}){
  const tg=host.Telegram?.WebApp;
  const launchFields=new URLSearchParams(typeof tg?.initData==='string'?tg.initData:'');
  // Nonempty Telegram launch fields distinguish ordinary browsers for UX only.
  // The backend must independently verify signed initData before trusting any identity.
  const isTelegram=!!(tg&&launchFields.get('auth_date')&&launchFields.get('hash'));
  const user=isTelegram?tg.initDataUnsafe?.user:null;
  const doc=host.document, html=doc.documentElement;
  let active=true, initialized=false, fullscreenRequested=false;
  const call=(name,...args)=>{try{if(typeof tg?.[name]==='function')return tg[name](...args);}catch(_){}};
  const set=(prop,value)=>html?.style?.setProperty(prop,value);
  const dim=n=>Math.max(0,Number(n)||0);
  function sync(){
    if(!isTelegram)return;
    const h=dim(tg.viewportStableHeight)||dim(host.innerHeight);
    if(h)set('--courier-height',h+'px');
    for(const side of ['top','right','bottom','left']){
      const system=dim(tg.safeAreaInset?.[side]),content=dim(tg.contentSafeAreaInset?.[side]);
      set('--courier-inset-'+side,Math.ceil(system+content)+'px');
    }
  }
  function init({onResize=()=>{},onInactive=()=>{},onActive=()=>{}}={}){
    if(initialized||!isTelegram)return;
    initialized=true;html?.classList?.add('courier-telegram');
    const refresh=()=>{sync();onResize();};
    const listen=(event,fn)=>call('onEvent',event,fn);
    listen('viewportChanged',e=>{if(!e||e.isStateStable!==false)refresh();});
    for(const e of ['safeAreaChanged','contentSafeAreaChanged','fullscreenChanged','fullscreenFailed'])listen(e,refresh);
    listen('deactivated',()=>{active=false;onInactive();});
    listen('activated',()=>{active=true;refresh();onActive();});
    call('setHeaderColor','#0c1017');call('setBackgroundColor','#0c1017');
    call('setBottomBarColor','#0c1017');call('expand');call('disableVerticalSwipes');
    sync();
  }
  function enter(){
    if(!isTelegram)return;
    call('expand');call('disableVerticalSwipes');call('enableClosingConfirmation');
    if(!tg.isFullscreen&&!fullscreenRequested&&typeof tg.requestFullscreen==='function'){
      fullscreenRequested=true;call('requestFullscreen');
    }
  }
  function ready(){if(isTelegram)call('ready');}
  function showRequired(container){
    if(!container)return;
    const username=String(botUsername).trim().replace(/^@/,'');
    const valid=/^[A-Za-z0-9_]{5,32}$/.test(username)&&/bot$/i.test(username);
    const shortName=String(appName).trim();
    const launchPath=/^[A-Za-z0-9_]{3,30}$/.test(shortName)?'/'+shortName:'?startapp';
    container.innerHTML='<section class="telegram-required"><div><h1>ALMATY COURIER</h1><p>Игра запускается в Telegram Mini App.</p>'+(valid?'<a class="primary-btn tg-open" href="https://t.me/'+username+launchPath+'">Открыть в Telegram</a>':'<p>Бот пока подключается. Запуск будет доступен из его профиля.</p>')+'</div></section>';
  }
  return {tg:isTelegram?tg:null,isTelegram,user,init,sync,enter,ready,showRequired,get active(){return active;}};
}
root.CourierTelegram={create};
})(window);
