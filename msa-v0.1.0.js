/* MultiSource companion adapters 0.1.0 — independent ES5 diagnostic module. */
(function (root) {
  'use strict';
  if (root.MultiSourceAdapters) return;
  var version = '0.1.0';
  var sources = {
    lavakino: {name:'LavaKino', domain:'https://lavakino.cc'},
    hdrezka: {name:'HDRezka', domain:'https://serialy.hdrezka.se'}
  };
  var clients = {}, state = {};
  function own(o,k) { return Object.prototype.hasOwnProperty.call(o,k); }
  function get(id) { if (!own(sources,id)) throw new Error('Unknown source'); return sources[id]; }
  Object.keys(sources).forEach(function(id){ state[id]={reachable:null,httpStatus:null,clientRegistered:false,lastError:'',lastProbe:null}; });
  function probe(id, callback) {
    var source=get(id), s=state[id], xhr, finished=false;
    function finish(error,status){ if(finished)return; finished=true; s.httpStatus=status||null; s.reachable=status>=200&&status<400; s.lastError=error||''; s.lastProbe=new Date().toISOString(); if(callback)callback(error||null,JSON.parse(JSON.stringify(s))); }
    try {
      xhr=new XMLHttpRequest(); xhr.open('GET',source.domain+'/',true); xhr.timeout=12000;
      xhr.onload=function(){finish(xhr.status>=200&&xhr.status<400?'':'HTTP '+xhr.status,xhr.status);};
      xhr.onerror=function(){finish('Network or CORS error',0);}; xhr.ontimeout=function(){finish('Timeout',0);}; xhr.onabort=function(){finish('Aborted',0);}; xhr.send(null);
    } catch(e){finish(String(e.message||e),0);}
  }
  function register(id,client){get(id); if(!client||typeof client.search!=='function')throw new Error('Authorized client with search() required'); clients[id]=client; state[id].clientRegistered=true;}
  function invoke(id,method,args,callback){get(id); var c=clients[id], s=state[id], done=false; function finish(err,result){if(done)return;done=true;s.lastError=err?String(err.message||err):'';callback(err||null,result);}
    if(!c||typeof c[method]!=='function'){finish(new Error('Authorized client method unavailable: '+method));return;}
    try{c[method].apply(c,args.concat(finish));}catch(e){finish(e);}
  }
  function diagnostics(){return {version:version,coreDetected:!!root.multisource_torrents_plugin,coreIntegration:false,telemetry:false,adapters:JSON.parse(JSON.stringify(state))};}
  root.MultiSourceAdapters={version:version,sources:function(){return JSON.parse(JSON.stringify(sources));},probe:probe,registerAuthorizedClient:register,search:function(id,q,cb){invoke(id,'search',[q],cb);},getDetails:function(id,item,cb){invoke(id,'getDetails',[item],cb);},getPlayback:function(id,item,options,cb){invoke(id,'getPlayback',[item,options],cb);},diagnostics:diagnostics};
  root.multiSourceAdaptersDiagnostics=diagnostics;
})(window);
