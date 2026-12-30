/* MultiSource companion adapters 0.1.2 — independent ES5 transport analysis module. */
(function (root) {
  'use strict';
  if (root.MultiSourceAdapters && root.MultiSourceAdapters.version === "0.1.2") return;
  var version = '0.1.2';
  var sources = {
    lavakino: {name:'LavaKino', domain:'https://lavakino.cc'},
    hdrezka: {name:'HDRezka', domain:'https://serialy.hdrezka.se'}
  };
  var clients = {}, state = {};
  function own(o,k) { return Object.prototype.hasOwnProperty.call(o,k); }
  function get(id) { if (!own(sources,id)) throw new Error('Unknown source'); return sources[id]; }
  Object.keys(sources).forEach(function(id){ state[id]={reachable:null,httpStatus:null,clientRegistered:false,lastError:'',lastProbe:null}; });
  function environment(){
    var l=root.Lampa||{}, ua=(root.navigator||{}).userAgent||'', platform='pc-browser';
    function is(p){try{return !!(l.Platform&&l.Platform.is&&l.Platform.is(p));}catch(e){return false;}}
    if(root.AndroidJS||is('android')||/Android/i.test(ua))platform='android';
    if(is('webos')||/webOS|Web0S/i.test(ua))platform='webos';
    return {platform:platform,origin:root.location?root.location.origin:null,xhr:typeof root.XMLHttpRequest==='function',fetch:typeof root.fetch==='function',abortController:typeof root.AbortController==='function',lampaRequest:typeof l.Reguest==='function',nativeBridgeDetected:!!root.AndroidJS};
  }
  function transportAnalysis(){
    var l=root.Lampa||{}, r, error='', methods={}, bridge=root.AndroidJS;
    try { if(typeof l.Reguest==='function') r=new l.Reguest(); } catch(e){error=String(e.message||e);}
    ['native','silent','timeout','clear','abort'].forEach(function(k){methods[k]=!!r&&typeof r[k]==='function';});
    return {requestConstructor:typeof l.Reguest==='function',requestInstance:!!r,methods:methods,constructorError:error,nativeBridgeDetected:!!bridge,networkRequestsPerformed:false,sourceAccessVerified:false,notes:'Capability detection only; method presence does not establish authorization or connectivity.'};
  }
  function controlTest(callback){
    var l=root.Lampa||{}, r, done=false, timer, start=Date.now();
    function finish(error,status){if(done)return;done=true;root.clearTimeout(timer);callback({method:'lampa-silent',target:'same-origin',success:!error,httpStatus:status||null,durationMs:Date.now()-start,error:error||''});}
    if(!root.location||!/^https?:$/.test(root.location.protocol)){finish('HTTP(S) origin unavailable');return;}
    try {r=new l.Reguest();if(typeof r.silent!=='function'){finish('silent unavailable');return;}if(r.timeout)r.timeout(12000);timer=root.setTimeout(function(){finish('Timeout');},12000);
      r.silent(root.location.origin+'/',function(){finish('');},function(e){finish('Request failed',e&&e.status);},false,{dataType:'text'});
    }catch(e){finish(String(e.message||e));}
  }
  function test(id,method,cb){
    var url=get(id).domain+'/', start=Date.now(), done=false, timer, xhr, controller;
    function finish(error,status,finalUrl,redirected){if(done)return;done=true;root.clearTimeout(timer);cb({method:method,reachable:status>=200&&status<400,httpStatus:status||null,finalUrl:finalUrl||null,redirected:typeof redirected==='boolean'?redirected:null,durationMs:Date.now()-start,error:error||'',timestamp:new Date().toISOString()});}
    timer=root.setTimeout(function(){finish('Timeout',0);if(xhr)xhr.abort();if(controller)controller.abort();},12000);
    try{
      if(method==='xhr'){
        if(typeof root.XMLHttpRequest!=='function'){finish('Unavailable',0);return;}
        xhr=new root.XMLHttpRequest();xhr.open('GET',url,true);xhr.timeout=12000;
        xhr.onload=function(){var u=xhr.responseURL||null;finish(xhr.status>=200&&xhr.status<400?'':'HTTP '+xhr.status,xhr.status,u,u?u!==url:null);};
        xhr.onerror=function(){finish('Network or CORS error',0);};xhr.ontimeout=function(){finish('Timeout',0);};xhr.onabort=function(){finish('Aborted',0);};xhr.send(null);
      }else{
        if(typeof root.fetch!=='function'){finish('Unavailable',0);return;}
        var opts={method:'GET',mode:'cors',credentials:'omit',redirect:'follow'};
        if(typeof root.AbortController==='function'){controller=new root.AbortController();opts.signal=controller.signal;}
        root.fetch(url,opts).then(function(r){finish(r.ok?'':'HTTP '+r.status,r.status,r.url,r.redirected);},function(){finish('Network or CORS error',0);});
      }
    }catch(e){finish(String(e.message||e),0);}
  }
  function probe(id,callback){
    get(id);var s=state[id], results=[], methods=['xhr','fetch'];
    function next(){if(methods.length){test(id,methods.shift(),function(r){results.push(r);next();});return;}
      var ok=results.filter(function(r){return r.reachable;})[0], observed=ok||results.filter(function(r){return r.httpStatus!==null;})[0];
      s.tests=results;s.reachable=!!ok;s.httpStatus=observed?observed.httpStatus:null;s.lastError=ok?'':results.map(function(r){return r.method+': '+r.error;}).join('; ');s.lastProbe=new Date().toISOString();if(callback)callback(s.lastError||null,JSON.parse(JSON.stringify(s)));
    }next();
  }
  function probeAll(callback){var ids=Object.keys(sources);function next(){if(!ids.length){if(callback)callback(null,diagnostics());return;}probe(ids.shift(),next);}next();}
  function register(id,client){get(id); if(!client||typeof client.search!=='function')throw new Error('Authorized client with search() required'); clients[id]=client; state[id].clientRegistered=true;}
  function invoke(id,method,args,callback){get(id); var c=clients[id], s=state[id], done=false; function finish(err,result){if(done)return;done=true;s.lastError=err?String(err.message||err):'';callback(err||null,result);}
    if(!c||typeof c[method]!=='function'){finish(new Error('Authorized client method unavailable: '+method));return;}
    try{c[method].apply(c,args.concat(finish));}catch(e){finish(e);}
  }
  function diagnostics(){return {version:version,coreDetected:!!root.multisource_torrents_plugin,coreIntegration:false,telemetry:false,environment:environment(),transportAnalysis:transportAnalysis(),adapters:JSON.parse(JSON.stringify(state))};}
  root.MultiSourceAdapters={version:version,sources:function(){return JSON.parse(JSON.stringify(sources));},probe:probe,probeAll:probeAll,environment:environment,transportAnalysis:transportAnalysis,controlTest:controlTest,registerAuthorizedClient:register,search:function(id,q,cb){invoke(id,'search',[q],cb);},getDetails:function(id,item,cb){invoke(id,'getDetails',[item],cb);},getPlayback:function(id,item,options,cb){invoke(id,'getPlayback',[item,options],cb);},diagnostics:diagnostics};
  root.multiSourceAdaptersDiagnostics=diagnostics;
})(window);
