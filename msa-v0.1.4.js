/* MultiSource companion adapters 0.1.4 — independent ES5 source capability and diagnostics module. */
(function (root) {
  'use strict';
  if (root.MultiSourceAdapters && root.MultiSourceAdapters.version === "0.1.4") return;
  var version = '0.1.4';
  var sources = {
    lavakino: {name:'LavaKino', domain:'https://lavakino.cc'},
    hdrezka: {name:'HDRezka', domain:'https://serialy.hdrezka.se'}
  };
  var clients = {}, state = {}, history = [], counts = {totalRequests:0,successfulRequests:0,failedRequests:0,skippedTests:0}, controls = {sameOrigin:{},crossOrigin:{}};
  function record(r){ if(r.skipped){counts.skippedTests++;}else{counts.totalRequests++;counts[r.success?"successfulRequests":"failedRequests"]++;} history.push(r);if(history.length>100)history.shift(); }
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
    return {requestConstructor:typeof l.Reguest==='function',requestInstance:!!r,methods:methods,constructorError:error,nativeBridgeDetected:!!bridge,networkRequestsPerformed:counts.totalRequests>0,sourceAccessVerified:false,notes:'Capability detection only; method presence does not establish authorization or connectivity.'};
  }
  function control(method, scope, callback){
    var l=root.Lampa||{}, r, done=false, timer, start=Date.now(), xhr, controller;
    var url=scope==='sameOrigin'?(root.location&&root.location.origin+'/'):'https://api.github.com/zen';
    function finish(error,status,skipped){if(done)return;done=true;root.clearTimeout(timer);var result={method:method,target:scope,success:!error,httpStatus:status||null,durationMs:Date.now()-start,error:error||'',skipped:!!skipped,timestamp:new Date().toISOString()};controls[scope][method]=result;record(result);if(callback)callback(JSON.parse(JSON.stringify(result)));}
    if(!url||!/^https?:/.test(url)){finish('HTTP(S) origin unavailable',0,true);return;}
    try{
      if(method==='xhr') {if(!root.XMLHttpRequest){finish('Unavailable',0,true);return;}xhr=new root.XMLHttpRequest();xhr.open('GET',url,true);xhr.timeout=12000;xhr.onload=function(){finish(xhr.status>=200&&xhr.status<300?'':'HTTP '+xhr.status,xhr.status);};xhr.onerror=function(){finish('Network or CORS error');};xhr.ontimeout=function(){finish('Timeout');};xhr.send(null);}
      else if(method==='fetch'){if(!root.fetch){finish('Unavailable',0,true);return;}var opts={mode:'cors',credentials:'omit'};if(root.AbortController){controller=new root.AbortController();opts.signal=controller.signal;}root.fetch(url,opts).then(function(res){finish(res.ok?'':'HTTP '+res.status,res.status);},function(){finish('Network or CORS error');});}
      else {if(typeof l.Reguest!=='function'){finish('Reguest unavailable',0,true);return;}r=new l.Reguest();var m=method==='lampa-native'?'native':'silent';if(typeof r[m]!=='function'){finish(m+' unavailable',0,true);return;}if(r.timeout)r.timeout(12000);r[m](url,function(){finish('');},function(e){finish('Request failed',e&&e.status);},false,{dataType:'text'});}
      if(!done)timer=root.setTimeout(function(){finish('Timeout');try{if(xhr)xhr.abort();if(controller)controller.abort();if(r&&r.clear)r.clear();}catch(e){}},12000);
    }catch(e){finish(String(e.message||e));}
  }
  function controlTest(callback){control('lampa-silent','sameOrigin',callback);}
  var running=false;
  function runDiagnostics(callback){if(running){if(callback)callback(new Error('Diagnostics already running'));return;}running=true;var jobs=[];['sameOrigin','crossOrigin'].forEach(function(scope){['xhr','fetch','lampa-silent','lampa-native'].forEach(function(m){jobs.push([m,scope]);});});function next(){if(!jobs.length){running=false;if(callback)callback(null,diagnostics());return;}var j=jobs.shift();control(j[0],j[1],next);}next();}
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
    function next(){if(methods.length){test(id,methods.shift(),function(r){results.push(r);record({method:r.method,target:id,success:r.reachable,httpStatus:r.httpStatus,durationMs:r.durationMs,error:r.error,timestamp:r.timestamp,skipped:r.error==='Unavailable'});next();});return;}
      var ok=results.filter(function(r){return r.reachable;})[0], observed=ok||results.filter(function(r){return r.httpStatus!==null;})[0];
      s.tests=results;s.reachable=!!ok;s.httpStatus=observed?observed.httpStatus:null;s.lastError=ok?'':results.map(function(r){return r.method+': '+r.error;}).join('; ');s.lastProbe=new Date().toISOString();if(callback)callback(s.lastError||null,JSON.parse(JSON.stringify(s)));
    }next();
  }
  function probeAll(callback){var ids=Object.keys(sources);function next(){if(!ids.length){if(callback)callback(null,diagnostics());return;}probe(ids.shift(),next);}next();}
  function register(id,client){get(id); if(!client||typeof client.search!=='function')throw new Error('Authorized client with search() required'); clients[id]=client; state[id].clientRegistered=true;}
  function invoke(id,method,args,callback){get(id); var c=clients[id], s=state[id], done=false, timer; function finish(err,result){if(done)return;done=true;root.clearTimeout(timer);s.lastError=err?String(err.message||err):'';callback(err||null,result);}
    if(!c||typeof c[method]!=='function'){finish(new Error('Authorized client method unavailable: '+method));return;}
    timer=root.setTimeout(function(){finish(new Error('Client timeout'));},12000);try{c[method].apply(c,args.concat(finish));}catch(e){finish(e);}
  }

  var lastSelfTest=null;
  function clean(v){return typeof v==='string'?v.trim().slice(0,300):'';}
  function key(v){var t=clean(v).toLowerCase();if(t.normalize)t=t.normalize('NFC');return t.replace(/[’'ʼ`]/g,'').replace(/[^a-z0-9а-яіїєґё]+/gi,' ').trim();}
  function year(v){var n=Number(v);return n>=1888&&n<=2100&&Math.floor(n)===n?n:null;}
  function kind(v){v=key(v);return /^(tv|series|serial|серіал|сериал)$/.test(v)?'series':/^(movie|film|фільм|фильм)$/.test(v)?'movie':null;}
  function normalize(item){item=item||{};return {id:clean(String(item.id==null?'':item.id)),title:clean(item.title||item.name),originalTitle:clean(item.originalTitle||item.original_title||item.original_name),year:year(item.year||String(item.release_date||item.first_air_date||'').slice(0,4)),type:kind(item.type||item.media_type)};}
  function rank(query,items){var q=normalize(query);if(!q.title&&!q.originalTitle)throw new Error('Title required');if(!Array.isArray(items))throw new Error('Array required');var names=[key(q.title),key(q.originalTitle)].filter(Boolean);return items.map(function(raw,i){var n=normalize(raw), ns=[key(n.title),key(n.originalTitle)].filter(Boolean);var exact=names.some(function(a){return ns.indexOf(a)>=0;});var conflict=!!((q.year&&n.year&&q.year!==n.year)||(q.type&&n.type&&q.type!==n.type));return {item:n,score:exact&&!conflict?60+(q.year&&q.year===n.year?25:0)+(q.type&&q.type===n.type?15:0):0,exactTitle:exact,conflict:conflict,index:i};}).filter(function(r){return r.score>0;}).sort(function(a,b){return b.score-a.score||a.index-b.index;});}
  function capabilities(){return {sources:Object.keys(sources).map(function(id){return {id:id,clientRegistered:!!clients[id],officialApiVerified:false,searchAvailable:!!clients[id],playbackVerified:false};}),transport:{nativeBridgeDetected:environment().nativeBridgeDetected,actualNativeRoute:'unverified',controlResults:JSON.parse(JSON.stringify(controls))},matching:{mode:'exact normalized title or original title',yearAndTypeConflict:'reject',ties:'manual selection'}};}
  function selfTest(){var q={title:'Motor City',year:2026,type:'movie'}, rows=[{id:'wrong',title:'Motorcity',year:2026,type:'movie'},{id:'year',title:'Motor City',year:2025,type:'movie'},{id:'type',title:'Motor City',year:2026,type:'series'},{id:'right',title:'MOTOR CITY',year:2026,type:'movie'},{id:'unknown',title:'Motor City'}], r=rank(q,rows);var tests={exactMatch:r.length===2&&r[0].item.id==='right'&&r[0].score===100,wrongYearRejected:!r.some(function(x){return x.item.id==='year';}),wrongTypeRejected:!r.some(function(x){return x.item.id==='type';}),differentTitleRejected:!r.some(function(x){return x.item.id==='wrong';}),unknownMetadataLower:r[1]&&r[1].score===60,originalTitle:rank({title:'Місто',originalTitle:'City'},[{title:'City'}]).length===1,tiesPreserved:rank(q,[rows[3],rows[3]]).length===2};lastSelfTest={fixtureOnly:true,tests:tests,passed:Object.keys(tests).every(function(k){return tests[k]===true;})};return JSON.parse(JSON.stringify(lastSelfTest));}
  function searchNormalized(id,q,cb){invoke(id,'search',[q],function(err,items){if(err){cb(err);return;}var result;try{result=rank(typeof q==='string'?{title:q}:q,items);}catch(e){cb(e);return;}cb(null,result);});}
  function diagnostics(){return {version:version,coreDetected:!!root.multisource_torrents_plugin,coreIntegration:false,telemetry:false,sourceCapabilities:capabilities(),matchingSelfTest:lastSelfTest,environment:environment(),transportAnalysis:transportAnalysis(),networkDiagnostics:JSON.parse(JSON.stringify({totalRequests:counts.totalRequests,successfulRequests:counts.successfulRequests,failedRequests:counts.failedRequests,skippedTests:counts.skippedTests,controlTests:controls,history:history,running:running})),adapters:JSON.parse(JSON.stringify(state))};}
  root.MultiSourceAdapters={version:version,capabilities:capabilities,normalize:normalize,rank:rank,selfTest:selfTest,searchNormalized:searchNormalized,sources:function(){return JSON.parse(JSON.stringify(sources));},probe:probe,probeAll:probeAll,environment:environment,transportAnalysis:transportAnalysis,controlTest:controlTest,runDiagnostics:runDiagnostics,registerAuthorizedClient:register,search:function(id,q,cb){invoke(id,'search',[q],cb);},getDetails:function(id,item,cb){invoke(id,'getDetails',[item],cb);},getPlayback:function(id,item,options,cb){invoke(id,'getPlayback',[item,options],cb);},diagnostics:diagnostics};
  root.multiSourceAdaptersDiagnostics=diagnostics;
})(window);
