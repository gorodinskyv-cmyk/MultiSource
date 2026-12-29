/* UAKino v2.0.1 Standalone | original independent Lampa plugin.
 * Direct, authorized HTTPS media and user-approved JSON catalogues only.
 * No UAFresh code, subscriptions, keys, proxies, telemetry or site scraping.
 * ES5 syntax; uses the standard Lampa host API.
 */
(function(root){
  'use strict';
  var VERSION='2.0.1', NS='uakino_standalone_v2_', COMPONENT='uakino_standalone_v2',
      TITLE='UAKino v2.0.1', MAX_ITEMS=1500, MAX_VARIANTS=12, PAGE=30, LIMIT=1024*1024;
  if(root.UAKinoStandaloneV2) return;
  var Lampa=root.Lampa, $=root.jQuery||root.$, status={version:VERSION,installed:false,lastAction:'waiting',lastError:'',playerInvoked:0,catalogueLoads:0,catalogueFailures:0,progressSupported:false};
  var memory={}, ready=false, bootTimer=null;
  function clean(s,max){return String(s==null?'':s).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max||180);}
  function array(x){return Object.prototype.toString.call(x)==='[object Array]';}
  function obj(x){return x&&typeof x==='object'&&!array(x);}
  function get(k,d){try{if(!Lampa||!Lampa.Storage)return memory[k]===undefined?d:memory[k];var x=Lampa.Storage.get(NS+k,d);if(typeof x==='string'&&typeof d==='object')x=JSON.parse(x);return x==null?d:x;}catch(e){return memory[k]===undefined?d:memory[k];}}
  function set(k,v){try{if(JSON.stringify(v).length>2*LIMIT)throw Error('Ліміт сховища 2 МБ');if(Lampa&&Lampa.Storage)Lampa.Storage.set(NS+k,v);memory[k]=v;return true;}catch(e){error('Не вдалося записати дані у сховище');notice('Сховище переповнене або недоступне');return false;}}
  function notice(s){if(Lampa&&Lampa.Noty&&Lampa.Noty.show)Lampa.Noty.show(clean(s,240));}
  function error(s){status.lastError=clean(s,160).replace(/https?:\/\/\S+/gi,'[URL]');}
  function hash(x){var n=2166136261,i;for(i=0;i<x.length;i++){n^=x.charCodeAt(i);n+=(n<<1)+(n<<4)+(n<<7)+(n<<8)+(n<<24);}return (n>>>0).toString(36);}
  function stableHash(x){return 'ukv2_'+hash(x)+'_'+hash('UAKino:v2:'+x.split('').reverse().join(''));}
  function norm(x){return clean(x,300).toLowerCase().replace(/['’ʼ]/g,'').replace(/[^0-9a-zа-яіїєґё]+/gi,' ').trim();}
  function integer(x,min,max){if(x===null||x===undefined||x===''||typeof x==='boolean')return 0;var n=Number(x);return isFinite(n)&&Math.floor(n)===n&&n>=min&&n<=max?n:0;}
  function https(x){var u=String(x||'').trim(),m=/^https:\/\/([a-z0-9.-]+)(?::([0-9]{1,5}))?(?:[\/?][^\s<>"'\\]*)?$/i.exec(u);
    if(!m||u.length>2048||m[1].indexOf('..')>=0||m[1].charAt(0)==='.'||m[1].slice(-1)==='.'||m[2]&&Number(m[2])>65535||u.indexOf('#')!==-1)return '';
    return u;
  }
  function format(u){var path=String(u||'').split('?')[0].replace(/^https:\/\/[^/]+/i,'');var m=/\.(m3u8|mp4|webm|mpd)$/i.exec(path);return m?({m3u8:'HLS',mp4:'MP4',webm:'WEBM',mpd:'DASH'})[m[1].toLowerCase()]:'';}
  function stream(v){if(typeof v==='string')v={url:v};if(!obj(v))return null;
    var u=https(v.url),f=format(u);if(!u||!f)return null;
    return {url:u,format:f,quality:clean(v.quality,32),voice:clean(v.voice,64)};
  }
  function item(v){
    if(!obj(v))return null;var title=clean(v.title,160),id=clean(v.id,100),type=v.type==='series'?'series':'movie',
      season=integer(v.season,1,999),ep=integer(v.episode,1,9999),list=array(v.streams)?v.streams:[v.url],out=[],seen={},i,s;
    if(!title||(type==='series'&&(!season||!ep)))return null;
    for(i=0;i<list.length&&out.length<MAX_VARIANTS;i++){s=stream(list[i]);if(s&&!seen['$'+s.url+'|'+s.quality+'|'+s.voice]){seen['$'+s.url+'|'+s.quality+'|'+s.voice]=true;out.push(s);}}
    if(!out.length)return null;
    var imdb=/^tt\d{7,12}$/.test(String(v.imdb_id||''))?String(v.imdb_id):'',
      tmdb=integer(v.tmdb_id,1,999999999),year=integer(v.year,1880,2200);
    return {id:id||stableHash(title+'|'+type+'|'+season+'|'+ep+'|'+(imdb||tmdb||year)),title:title,original_title:clean(v.original_title,160),
      type:type,season:type==='series'?season:0,episode:type==='series'?ep:0,episode_title:clean(v.episode_title,160),
      year:year,imdb_id:imdb,tmdb_id:tmdb,description:clean(v.description,360),streams:out};
  }
  function catalogue(raw){
    if(typeof raw==='string'){if(raw.length>LIMIT)throw Error('Каталог перевищує 1 МБ');try{raw=JSON.parse(raw);}catch(e){throw Error('Некоректний JSON');}}
    if(!obj(raw)||raw.schema!==1||!array(raw.items))throw Error('Очікується JSON об’єкт зі schema: 1 та items');
    if(raw.items.length>MAX_ITEMS)throw Error('Каталог перевищує '+MAX_ITEMS+' позицій');
    var items=[],seen={},n=0,i,x,key;
    for(i=0;i<raw.items.length;i++){x=item(raw.items[i]);if(!x){n++;continue;}key='$'+x.id+'|'+x.type+'|'+x.season+'|'+x.episode;
      if(seen[key]){n++;continue;}seen[key]=true;items.push(x);}
    if(!items.length)throw Error('У каталозі немає коректних прямих медіапосилань');
    return {name:clean(raw.name,80)||'Мій каталог',items:items,skipped:n};
  }
  var demo={key:'demo',name:'Демо · MDN',items:[item({id:'flower',title:'Flower — тест MP4',description:'Відкритий навчальний відеоприклад MDN (CC0); не комерційний фільм.',
    streams:[{url:'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',quality:'MP4'},{url:'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm',quality:'WebM'}]})]};
  function sources(){var s=get('sources',[]);return array(s)?s.filter(function(c){return obj(c)&&array(c.items)&&typeof c.key==='string';}):[];}
  function storeCatalogue(c,key,url){var a=sources(),x={key:key,name:c.name,url:url||'',items:c.items},i,found=false;
    for(i=0;i<a.length;i++)if(a[i].key===key){a[i]=x;found=true;break;}
    if(!found){if(a.length>=20)throw Error('Максимум 20 каталогів');a.push(x);}
    if(!set('sources',a))throw Error('Каталог не збережено');return c.items.length;
  }
  function manual(){var a=get('manual',[]);return array(a)?a:[];}
  function addManual(v){var x=item(v),a=manual();if(!x)throw Error('Вкажіть назву й пряму HTTPS адресу MP4, HLS, WebM або DASH');
    if(a.length>=MAX_ITEMS)throw Error('Досягнуто ліміт локальних записів');
    var i;for(i=0;i<a.length;i++)if(a[i].id===x.id&&a[i].season===x.season&&a[i].episode===x.episode){a[i]=x;if(!set('manual',a))throw Error('Запис не збережено');return x;}
    a.push(x);if(!set('manual',a))throw Error('Запис не збережено');return x;
  }
  function entries(includeDemo){
    var a=[{key:'manual',name:'Мої відео',items:manual()}].concat(sources()),r=[],i,j,c,x;
    if(includeDemo)a.push(demo);
    for(i=0;i<a.length;i++){c=a[i];for(j=0;j<c.items.length;j++){x=item(c.items[j]);if(x)r.push({key:c.key,name:c.name,item:x});}}
    return r;
  }
  function movieInfo(m){m=m||{};var type=m.media_type==='tv'||m.type==='tv'||m.first_air_date?'series':'movie';
    return {title:clean(m.title||m.name,160),original:clean(m.original_title||m.original_name,160),type:type,
      year:integer(String(m.release_date||m.first_air_date||m.year||'').slice(0,4),1880,2200),
      tmdb:integer(m.id,1,999999999),imdb:/^tt\d{7,12}$/.test(String(m.imdb_id||m.external_ids&&m.external_ids.imdb_id||''))?String(m.imdb_id||m.external_ids.imdb_id):''};
  }
  function match(x,m){if(!m.title||x.type!==m.type)return false;
    if(x.imdb_id&&m.imdb)return x.imdb_id===m.imdb;
    if(x.tmdb_id&&m.tmdb)return x.tmdb_id===m.tmdb;
    if(x.year&&m.year&&x.year!==m.year)return false;
    var a=[norm(x.title),norm(x.original_title)],b=[norm(m.title),norm(m.original)],i,j;
    for(i=0;i<a.length;i++)for(j=0;j<b.length;j++)if(a[i]&&a[i]===b[j])return true;return false;
  }
  function identity(row){var x=row.item;return stableHash([row.key,x.id,x.type,x.season,x.episode].join('|'));}
  function timeline(row){try{if(Lampa&&Lampa.Timeline&&Lampa.Timeline.view){var t=Lampa.Timeline.view(identity(row));status.progressSupported=!!t;return t;}}catch(e){}return null;}
  function played(row){var t=timeline(row);if(!t)return '';var p=Number(t.percent),time=Number(t.time)||0,d=Number(t.duration)||0;
    if(isFinite(p)&&p>0)return ' · '+Math.min(100,Math.round(p))+'%';if(d>0&&time>0)return ' · '+Math.min(100,Math.round(100*time/d))+'%';return time>0?' · '+Math.floor(time/60)+':'+('0'+Math.floor(time%60)).slice(-2):'';
  }
  function marks(){var m=get('watched',{});return obj(m)?m:{};}
  function mark(row){var original=marks(),m={},k=identity(row);Object.keys(original).forEach(function(x){if(/^ukv2_[a-z0-9_]+$/.test(x))m[x]=!!original[x];});if(m[k])delete m[k];else m[k]=true;return set('watched',m);}
  function display(x){return x.title+(x.type==='series'?' · С'+x.season+' Е'+x.episode+(x.episode_title?' · '+x.episode_title:''):'')+(x.year?' ('+x.year+')':'');}
  function playItem(row,variant){var x=row.item,s=x.streams[variant];if(!s||!stream(s))throw Error('Некоректний медіапотік');
    var p={url:s.url,title:display(x),isonline:true,season:x.season,episode:x.episode,voice_name:s.voice||''};if(x.tmdb_id)p.card={id:x.tmdb_id,title:x.title,media_type:x.type==='series'?'tv':'movie'};
    var t=timeline(row);if(t)p.timeline=t;return p;
  }
  function launch(row,variant,all){
    try{if(!Lampa||!Lampa.Player||typeof Lampa.Player.play!=='function')throw Error('Lampa Player недоступний');
      var p=playItem(row,variant),list=[p],i,z;if(row.item.type==='series'&&row.key!=='demo'){
        all=all||[];var seen={},chosen=row.item.streams[variant];for(i=0;i<all.length;i++){z=all[i];var same=z.item.imdb_id&&row.item.imdb_id?z.item.imdb_id===row.item.imdb_id:z.item.tmdb_id&&row.item.tmdb_id?z.item.tmdb_id===row.item.tmdb_id:norm(z.item.title)===norm(row.item.title)&&(!z.item.year||!row.item.year||z.item.year===row.item.year);if(z.key===row.key&&z.item.type==='series'&&same&&z.item.season===row.item.season&&z.item.episode>row.item.episode&&!seen[z.item.episode]){seen[z.item.episode]=true;var v=0,j;for(j=0;j<z.item.streams.length;j++)if(z.item.streams[j].voice===chosen.voice&&z.item.streams[j].quality===chosen.quality){v=j;break;}list.push(playItem(z,v));}}
        list.sort(function(a,b){return a.episode-b.episode;});
      }
      var first={};Object.keys(p).forEach(function(k){first[k]=p[k];});if(list.length>1)first.playlist=list;
      Lampa.Player.play(first);status.playerInvoked++;status.lastAction='player-invoked';status.lastError='';
      if(list.length>1&&typeof Lampa.Player.playlist==='function'){try{Lampa.Player.playlist(list);}catch(e){error('Не вдалося передати плейлист');}}
      return true;
    }catch(e){error(e.message);notice('UAKino: '+status.lastError);return false;}
  }
  function fetchCatalogue(url,done){var u=https(url),finished=false,xhr=null,timer=null;
    if(!u)return done(Error('Потрібна HTTPS адреса каталогу'));
    function end(e,c){if(finished)return;finished=true;if(timer)root.clearTimeout(timer);if(e){status.catalogueFailures++;error(e.message);}else{status.catalogueLoads++;status.lastError='';}done(e,c);}
    try{
      xhr=new root.XMLHttpRequest();xhr.open('GET',u,true);xhr.withCredentials=false;xhr.timeout=12000;
      xhr.onload=function(){if(finished)return;if(xhr.status<200||xhr.status>=300)return end(Error('HTTP '+xhr.status));
        try{end(null,catalogue(xhr.responseText));}catch(e){end(Error('Некоректний каталог: '+clean(e.message,100)));}};
      xhr.onerror=function(){end(Error('Помилка мережі/CORS: сервер каталогу має дозволяти запити з Lampa'));};
      xhr.ontimeout=function(){end(Error('Час очікування вичерпано'));};
      timer=root.setTimeout(function(){end(Error('Час очікування вичерпано'));try{xhr.abort();}catch(e){}},12500);
      xhr.send(null);
    }catch(e){end(Error('Мережевий транспорт недоступний'));}
  }
  function input(title,value,cb){if(!Lampa.Input||!Lampa.Input.edit){notice('Введення недоступне');return;}
    Lampa.Input.edit({title:title,value:value||'',free:true,nosave:true},function(v){if(v==null)return;cb(String(v));});}
  function later(fn){root.setTimeout(fn,150);}
  function choose(title,values,cb){if(!Lampa.Select||!Lampa.Select.show){notice('Меню вибору недоступне');return;}
    Lampa.Select.show({title:title,items:values.map(function(v,i){return {title:v,index:i};}),onSelect:function(v){if(v&&typeof v.index==='number')later(function(){try{Lampa.Controller.toggle('content');}catch(e){}cb(v.index);});},onBack:function(){try{Lampa.Controller.toggle('content');}catch(e){}}});}
  function open(movie){Lampa.Activity.push({url:'',title:TITLE,component:COMPONENT,movie:movie||null,page:1});}
  function addFlow(movie,done){
    var m=movieInfo(movie);input('Назва відео',m.title,function(t){t=clean(t,160);if(!t)return;
      later(function(){input('Пряма HTTPS адреса (MP4 / m3u8 / webm / mpd)','',function(u){
        if(!stream(u)){notice('Потрібна пряма HTTPS медіаадреса з підтримуваним розширенням');return;}
        function commit(type,season,ep){try{addManual({id:stableHash(t+'|'+type+'|'+season+'|'+ep+'|'+u),title:t,type:type,season:season,episode:ep,year:m.year,imdb_id:m.imdb,tmdb_id:m.tmdb,streams:[{url:u}]});notice('Відео додано');done();}catch(e){notice(e.message);}}
        later(function(){choose('Тип відео',['Фільм / відео','Серіал / епізод'],function(i){if(i===0)return commit('movie',0,0);
          input('Номер сезону','1',function(s){later(function(){input('Номер епізоду','1',function(e){commit('series',integer(s,1,999),integer(e,1,9999));});});});
        });});
      });});
    });
  }
  function importFlow(done){input('Вставте JSON-каталог (schema: 1)','',function(v){try{var c=catalogue(v);storeCatalogue(c,'local:'+stableHash(c.name),'');notice('Додано '+c.items.length+' · пропущено '+c.skipped);done();}catch(e){notice('Імпорт: '+clean(e.message,120));}});}
  function remoteFlow(done){input('HTTPS URL дозволеного JSON-каталогу','',function(v){notice('Завантаження каталогу…');fetchCatalogue(v,function(e,c){if(e){notice(e.message);return;}try{storeCatalogue(c,'remote:'+stableHash(https(v)),https(v));notice('Оновлено '+c.items.length+' · пропущено '+c.skipped);done();}catch(ex){notice(ex.message);}});});}
  function diag(){return {version:VERSION,installed:status.installed,mode:'standalone',subscriptionRequired:false,externalLibrary:false,telemetry:false,
    localEntries:manual().length,catalogues:sources().map(function(c){return {name:c.name,items:c.items.length,remote:!!c.url};}),lastAction:status.lastAction,lastError:status.lastError,
    playerInvoked:status.playerInvoked,catalogueLoads:status.catalogueLoads,catalogueFailures:status.catalogueFailures,progressSupported:status.progressSupported};}
  function showDiagnostic(){var d=JSON.stringify(diag(),null,2);
    if(Lampa.Utils&&typeof Lampa.Utils.copyTextToClipboard==='function'){try{Lampa.Utils.copyTextToClipboard(d);notice('Діагностику скопійовано');return;}catch(e){}}
    input('Діагностика UAKino v2.0.1',d,function(){});
  }
  function Component(object){
    object=object||{};var self=this,scroll=new Lampa.Scroll({mask:true,over:true,step:240}),html=$('<div class="uk2"></div>'),body=$('<div class="uk2-body"></div>'),
      last=null,dead=false,progressRows=[],m=movieInfo(object.movie),allMode=!m.title,search='',season=0,source='',page=0,nav=root.Navigator;
    function button(label,fn){var b=$('<div class="uk2-action selector"></div>').text(label);b.on('hover:focus',function(){last=b[0];});b.on('hover:enter',function(){if(!dead)fn();});return b;}
    function focus(){if(dead)return;progressRows.forEach(function(p){p.el.text(p.row.name+' · '+p.row.item.streams.length+' вар.'+played(p.row));});try{Lampa.Controller.collectionSet(scroll.render());Lampa.Controller.collectionFocus(last||false,scroll.render());}catch(e){}}
    function refresh(){if(dead)return;page=0;draw();try{Lampa.Controller.toggle('content');}catch(e){}focus();}
    function clear(){last=null;}
    function sourceManage(){var a=sources();if(!a.length){notice('Ще немає каталогів');return;}choose('Керування каталогами',a.map(function(c){return c.name;}),function(i){var c=a[i];if(!c)return;choose(c.name,c.url?['Оновити','Видалити']:['Видалити'],function(j){
      if(c.url&&j===0){fetchCatalogue(c.url,function(e,data){if(e){notice(e.message);return;}try{storeCatalogue(data,c.key,c.url);refresh();notice('Каталог оновлено');}catch(ex){notice(ex.message);}});}
      else choose('Видалити каталог «'+c.name+'»?',['Скасувати','Видалити'],function(k){if(k!==1)return;set('sources',sources().filter(function(x){return x.key!==c.key;}));source='';refresh();});
    });});}
    function draw(){
      if(dead)return;clear();progressRows=[];body.empty();var all=entries(allMode),list=all.filter(function(r){return (allMode||match(r.item,m))&&(!source||source===r.key)&&(!season||r.item.season===season)&&(!search||norm(display(r.item)+' '+r.name).indexOf(norm(search))>=0);});
      list.sort(function(a,b){return norm(a.item.title).localeCompare(norm(b.item.title))||a.item.season-b.item.season||a.item.episode-b.item.episode;});
      body.append($('<div class="uk2-heading"></div>').text(allMode?'Мій медіакаталог':m.title));
      body.append($('<div class="uk2-sub"></div>').text('UAKino 2.0.1 · автономний каталог · '+list.length+' позицій'));
      var bar=$('<div class="uk2-actions"></div>').append(
        button(allMode&&m.title?'До картки фільму':m.title?'Увесь каталог':'Пошук',function(){if(m.title){allMode=!allMode;source='';season=0;search='';refresh();}else input('Пошук',search,function(v){search=clean(v,120);refresh();});}),
        button('Додати відео',function(){addFlow(object.movie,refresh);}),
        button('JSON',function(){importFlow(refresh);}),
        button('HTTPS-каталог',function(){remoteFlow(refresh);}),
        button('Керувати каталогами',sourceManage),
        button('Діагностика',showDiagnostic));
      body.append(bar);
      var filters=$('<div class="uk2-actions"></div>'),available=[{key:'',name:'Усі джерела'}],seen={};
      all.forEach(function(r){if((allMode||match(r.item,m))&&!seen['$'+r.key]){seen['$'+r.key]=1;available.push({key:r.key,name:r.name});}});
      filters.append(button('Джерело'+(source?' · '+(available.filter(function(x){return x.key===source;})[0]||{name:'вибране'}).name:''),function(){choose('Джерело',available.map(function(x){return x.name;}),function(i){source=available[i].key;season=0;refresh();});}));
      var seasons=[0];all.forEach(function(r){if((allMode||match(r.item,m))&&(!source||source===r.key)&&r.item.season&&seasons.indexOf(r.item.season)<0)seasons.push(r.item.season);});seasons.sort(function(a,b){return a-b;});
      if(seasons.length>1)filters.append(button(season?'Сезон '+season:'Усі сезони',function(){choose('Сезон',seasons.map(function(s){return s?'Сезон '+s:'Усі сезони';}),function(i){season=seasons[i];refresh();});}));
      filters.append(button(search?'Пошук: '+search:'Пошук за назвою',function(){input('Пошук за назвою',search,function(v){search=clean(v,120);refresh();});}));
      if(search||source||season)filters.append(button('Скинути фільтри',function(){search='';source='';season=0;refresh();}));
      body.append(filters);
      if(!list.length){body.append($('<div class="uk2-empty"></div>').text('Немає збігів. Додайте дозволене відео або імпортуйте каталог.'));if(!allMode)body.append(button('Тестове відео',function(){launch({key:demo.key,name:demo.name,item:demo.items[0]},0,[]);}));return;}
      var pages=Math.ceil(list.length/PAGE);if(page>=pages)page=pages-1;var grid=$('<div class="uk2-grid"></div>'),watched=marks();
      list.slice(page*PAGE,(page+1)*PAGE).forEach(function(r){
        var x=r.item,card=$('<div class="uk2-card"></div>'),main=button(display(x),function(){if(x.streams.length===1)return launch(r,0,list);
          choose('Виберіть варіант',x.streams.map(function(s){return [s.format,s.quality,s.voice].filter(Boolean).join(' · ');}),function(i){launch(r,i,list);});});
        main.addClass('uk2-play');var meta=$('<div class="uk2-meta"></div>').text(r.name+' · '+x.streams.length+' вар.'+played(r));progressRows.push({row:r,el:meta});card.append(main,meta);
        if(x.description)card.append($('<div class="uk2-description"></div>').text(x.description));
        var row=$('<div class="uk2-card-actions"></div>');row.append(button(watched[identity(r)]?'✓ Переглянуто':'Позначити переглянутим',function(){mark(r);draw();focus();}));
        if(r.key==='manual')row.append(button('Видалити',function(){choose('Видалити «'+x.title+'»?',['Скасувати','Видалити'],function(i){if(i!==1)return;set('manual',manual().filter(function(y){return y.id!==x.id||y.season!==x.season||y.episode!==x.episode;}));refresh();});}));
        card.append(row);grid.append(card);
      });body.append(grid);
      if(pages>1){var p=$('<div class="uk2-actions"></div>');if(page>0)p.append(button('← Попередня',function(){page--;draw();focus();}));p.append($('<div class="uk2-meta"></div>').text((page+1)+' / '+pages));if(page+1<pages)p.append(button('Наступна →',function(){page++;draw();focus();}));body.append(p);}
    }
    this.create=function(){scroll.minus();scroll.append(body);html.append(scroll.render());scroll.onWheel=function(step){if(nav&&nav.move)nav.move(step>0?'down':'up');};draw();if(self.activity&&self.activity.loader)self.activity.loader(false);return html;};
    this.start=function(){if(Lampa.Activity.active){var a=Lampa.Activity.active();if(a&&a.activity&&self.activity&&a.activity!==self.activity)return;}Lampa.Controller.add('content',{link:self,toggle:focus,up:function(){if(nav&&nav.canmove('up'))nav.move('up');else Lampa.Controller.toggle('head');},down:function(){if(nav&&nav.canmove('down'))nav.move('down');},left:function(){if(nav&&nav.canmove('left'))nav.move('left');else Lampa.Controller.toggle('menu');},right:function(){if(nav&&nav.canmove('right'))nav.move('right');},back:function(){Lampa.Activity.backward();}});Lampa.Controller.toggle('content');};
    this.render=function(){return html;};this.pause=function(){};this.stop=function(){};this.destroy=function(){dead=true;scroll.destroy();html.remove();};
  }
  var CSS='.uk2{min-height:100%;background:#111921;color:#e9f0f2}.uk2-body{padding:1.6em 2.2em}.uk2-heading{font-size:1.9em;font-weight:700;margin-bottom:.3em}.uk2-sub{color:#a5bbc3;margin-bottom:1.2em}.uk2-actions,.uk2-card-actions{display:flex;flex-wrap:wrap;gap:.5em;margin-bottom:.9em;align-items:center}.uk2-action{padding:.65em 1em;border-radius:.5em;border:1px solid #43616b;background:#23343d;cursor:pointer;line-height:1.25}.uk2-action.focus{background:#b7f0d7;color:#152a25;border-color:#b7f0d7;outline:2px solid #b7f0d7}.uk2-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1em}.uk2-card{padding:1em;border-radius:.85em;background:#1d2b34;min-width:0}.uk2-play{font-size:1.12em;font-weight:700;margin-bottom:.7em;background:#315359;overflow-wrap:anywhere}.uk2-meta{font-size:.86em;color:#b9c8cd;margin:.45em 0}.uk2-description{font-size:.9em;color:#a4b7be;margin:.7em 0;overflow-wrap:anywhere}.uk2-card-actions{margin-top:.8em;margin-bottom:0}.uk2-card-actions .uk2-action{font-size:.8em}.uk2-empty{padding:2em 0;color:#c3d0d1}@media(max-width:900px){.uk2-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.uk2-grid{grid-template-columns:1fr}.uk2-body{padding:1em}}';
  function install(){
    if(ready)return true;Lampa=root.Lampa;$=root.jQuery||root.$;
    if(!Lampa||!$||!Lampa.Component||!Lampa.Listener||!Lampa.Activity||!Lampa.Controller||!Lampa.Scroll)return false;
    ready=true;if(bootTimer){root.clearInterval(bootTimer);bootTimer=null;}
    try{
      if(root.document&&root.document.head){var style=root.document.createElement('style');style.id='uk2-style';style.textContent=CSS;root.document.head.appendChild(style);}
      Lampa.Component.add(COMPONENT,Component);
      Lampa.Listener.follow('full',function(e){try{if(e.type!=='complite'||!e.object||!e.object.activity)return;var r=e.object.activity.render();if(r.find('.view--uk2').length)return;
        var b=$('<div class="full-start__button selector view--uk2"></div>').append($('<span></span>').text('UAKino 2.0.1'));
        b.on('hover:enter',function(){open(e.data&&e.data.movie);});var target=r.find('.full-start-new__buttons, .full-start__buttons').first();if(target.length)target.append(b);
        if(Lampa.Controller.enabled&&Lampa.Controller.enabled().name==='full_start')Lampa.Controller.toggle('full_start');
      }catch(e){error('Не вдалося додати кнопку на картку');}});
      if(Lampa.SettingsApi){Lampa.SettingsApi.addComponent({component:COMPONENT,name:TITLE,icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M4 4h16v16H4z"/><path fill="#23343d" d="m9 7 8 5-8 5z"/></svg>'});
        Lampa.SettingsApi.addParam({component:COMPONENT,param:{name:NS+'open',type:'button'},field:{name:'Мій медіакаталог',description:'Власні відео, JSON-каталоги та демонстраційний ролик'},onChange:function(){open(null);}});
        Lampa.SettingsApi.addParam({component:COMPONENT,param:{name:NS+'diag',type:'button'},field:{name:'Діагностика',description:'Локальний звіт, без надсилання даних'},onChange:showDiagnostic});}
      status.installed=true;status.lastAction='ready';return true;
    }catch(e){ready=false;error(e.message);return false;}
  }
  root.UAKinoStandaloneV2={version:VERSION,diagnostic:diag,open:open,install:install,
    _test:{https:https,format:format,stream:stream,item:item,catalogue:catalogue,match:match,movieInfo:movieInfo,identity:identity,entries:entries,
      addManual:addManual,storeCatalogue:storeCatalogue,fetchCatalogue:fetchCatalogue,launch:launch,playItem:playItem,mark:mark,marks:marks,demo:demo}};
  if(root.appready){if(!install()){var retries=0;bootTimer=root.setInterval(function(){if(install()||++retries>120){if(bootTimer)root.clearInterval(bootTimer);bootTimer=null;}},500);}}
  else if(Lampa&&Lampa.Listener&&Lampa.Listener.follow){Lampa.Listener.follow('app',function(e){if(e.type==='ready')install();});}
  else if(root.setInterval){var tries=0;bootTimer=root.setInterval(function(){if(root.appready&&install()||++tries>120)root.clearInterval(bootTimer);},500);}
})(window);
