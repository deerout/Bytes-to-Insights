(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}

/* language tabs */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.tabbar button');if(!b)return;
  var tabs=b.closest('.tabs'),t=b.getAttribute('data-t');
  $$('.tabbar button',tabs).forEach(function(x){x.classList.toggle('on',x===b);});
  $$('.pane',tabs).forEach(function(p){p.hidden=p.getAttribute('data-p')!==t;});
});

/* 360 map */
var M360={
  src:'<b>Sources</b> are systems of record outside Databricks: SaaS apps (Salesforce, Workday), operational databases (SQL Server, Oracle, Postgres), file drops, message buses, or devices.',
  conn:'<b>UC Connection</b>: a Unity Catalog securable storing the endpoint and credentials. Grant <code>USE CONNECTION</code> so engineers can configure ingestion without seeing secrets.',
  lc:'<b>Lakeflow Connect</b>: managed connectors creating ingestion pipelines (plus a gateway for standard database CDC). Lands raw data in bronze tables, e.g. <code>[env]_bronze</code>.',
  lp:'<b>Lakeflow Pipelines</b>: declarative transformations. Bronze (raw) &rarr; silver (cleaned, conformed) &rarr; gold (dimensions, facts, aggregates).',
  use:'<b>Consumers</b>: BI tools on gold tables, AI/Genie over governed tables, and sinks that push curated events to Kafka or external APIs.'
};
$$('#m360 .nd').forEach(function(n){n.addEventListener('click',function(){$$('#m360 .nd').forEach(function(x){x.classList.toggle('on',x===n);});$('#m360Info').innerHTML=M360[n.getAttribute('data-i')];});});

/* anatomy diagram */
(function(){var w=$('#anatSim');if(!w)return;var info=$('#anatInfo');
  var G={
    ds:['Dataset declaration: ','Defines a target table. <code>STREAMING TABLE</code> (or <code>@dp.table</code>) appends new rows; <code>MATERIALIZED VIEW</code> stays equal to its query. <code>CREATE OR REFRESH</code> makes it idempotent across updates.'],
    fl:['Flow: ','<code>AS SELECT</code> or the Python function body is the default append flow. Other flow types (<code>AUTO CDC INTO</code>, <code>CREATE FLOW ... INSERT INTO</code>, <code>REPLACE WHERE</code>) are declared explicitly.'],
    qr:['Query: ','Standard Spark SQL or DataFrame logic. Return a DataFrame without side effects like <code>collect()</code>, <code>count()</code>, or <code>saveAsTable()</code>.'],
    rd:['Read mode: ','<code>STREAM(x)</code> or <code>spark.readStream</code> reads only rows added since the last checkpoint. Without it, the query reads the full current input as batch.'],
    rf:['Dependency edge: ','Referencing another dataset by name creates a directed edge in the dataflow graph. Upstream tables update before downstream ones.'],
    pr:['Pipeline parameter: ','Substituted from pipeline configuration: <code>${key}</code> in SQL, <code>spark.conf.get("key")</code> in Python, so the same code runs in DEV, QA, and PRD.'],
    ex:['Expectation (row check): ','<code>EXPECT</code> warns and counts; <code>DROP ROW</code> filters bad rows out; <code>FAIL UPDATE</code> aborts the update atomically.'],
    op:['Table options: ','<code>COMMENT</code>, <code>CLUSTER BY</code>, and <code>TBLPROPERTIES</code> configure metadata and physical layout without changing query logic.']
  };
  $$('.gw',w).forEach(function(el){el.addEventListener('click',function(){var k=el.getAttribute('data-k'),d=G[k];if(!d)return;
    $$('.gw',w).forEach(function(x){x.classList.toggle('sel',x.getAttribute('data-k')===k);});
    info.innerHTML='<b>'+d[0]+'</b>'+d[1];});});
  $$('#anatLegend .chip').forEach(function(c){c.addEventListener('click',function(){var r=c.getAttribute('data-r');
    $$('#anatLegend .chip').forEach(function(x){x.classList.toggle('on',x===c);});
    w.classList.toggle('focus',r!=='all');
    $$('.gw',w).forEach(function(x){x.classList.toggle('f',x.classList.contains(r));});});});
})();

/* dataflow graph */
(function(){
  var svg=$('#dfg');if(!svg)return;var NS='http://www.w3.org/2000/svg',W=150,H=50;
  var N={
    src_acct:{x:20,y:25,c:'src',l:'Account',s:'dev_bronze.salesforce',i:'<b>External source</b>: a bronze table written by a Lakeflow Connect ingestion pipeline. This pipeline only reads it.'},
    src_cdc:{x:20,y:125,c:'src',l:'CustomerChange',s:'bronze CDC feed',i:'<b>External source</b>: change events (I/U/D) landed from the CRM database.'},
    src_kafka:{x:20,y:225,c:'src',l:'order-events',s:'Kafka topic',i:'<b>External source</b>: a Kafka topic read with <code>spark.readStream.format("kafka")</code>.'},
    vw:{x:215,y:125,c:'vw',l:'customer_change_clean',s:'TEMPORARY VIEW',i:'<b>Temporary view</b>: casts and renames the CDC columns. Not stored. <code>CREATE TEMPORARY VIEW customer_change_clean AS SELECT \u2026 FROM STREAM(\u2026)</code>'},
    st_acct:{x:410,y:25,c:'st',l:'account',s:'ST \u00b7 append',i:'<b>Streaming table</b> with the default append flow. <code>CREATE OR REFRESH STREAMING TABLE account AS SELECT \u2026 FROM STREAM(\u2026)</code>'},
    st_cust:{x:410,y:125,c:'st',l:'customer_account',s:'ST \u00b7 AUTO CDC SCD1',i:'<b>Streaming table + Auto CDC</b>: incremental input, rows updated and deleted in place. <code>CREATE FLOW \u2026 AS AUTO CDC INTO customer_account \u2026 STORED AS SCD TYPE 1</code>'},
    st_out:{x:215,y:225,c:'st',l:'order_event',s:'ST \u00b7 append',i:'<b>Streaming table</b> fed from Kafka. It is both a published table and the source for a sink.'},
    sk:{x:410,y:225,c:'sk',l:'high_value_order_sink',s:'SINK \u00b7 Kafka',i:'<b>Sink</b>: pushes high-value orders to another Kafka topic. <code>dp.create_sink(\u2026, "kafka", {\u2026})</code> + <code>@dp.append_flow(target=\u2026)</code>'},
    mv_core:{x:615,y:75,c:'mv',l:'customer_profile',s:'MV \u00b7 join',i:'<b>Materialized view</b> joining account and customer_account. Batch semantics; always reflects current inputs. <code>CREATE OR REFRESH MATERIALIZED VIEW customer_profile AS SELECT \u2026 JOIN \u2026</code>'},
    mv_mart:{x:820,y:125,c:'mv',l:'customer_360',s:'MV \u00b7 gold BI table',i:'<b>Materialized view</b> for BI dashboards: one row per customer with order counts. Incremental refresh on serverless when possible.'}
  };
  var E=[['src_acct','st_acct'],['src_cdc','vw'],['vw','st_cust'],['st_acct','mv_core'],['st_cust','mv_core'],['mv_core','mv_mart'],['src_kafka','st_out'],['st_out','sk'],['st_out','mv_mart']];
  function el(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
  E.forEach(function(p){var a=N[p[0]],b=N[p[1]],x1=a.x+W,y1=a.y+H/2,x2=b.x,y2=b.y+H/2,mx=(x1+x2)/2;
    svg.appendChild(el('path',{d:'M'+x1+','+y1+' C'+mx+','+y1+' '+mx+','+y2+' '+(x2-2)+','+y2,'class':'edge live'}));});
  Object.keys(N).forEach(function(k){var n=N[k],g=el('g',{'class':'gn '+n.c,tabindex:'0'});
    g.appendChild(el('rect',{x:n.x,y:n.y,width:W,height:H,rx:9}));
    var t1=el('text',{x:n.x+12,y:n.y+21});t1.textContent=n.l;g.appendChild(t1);
    var t2=el('text',{x:n.x+12,y:n.y+38,'class':'t2'});t2.textContent=n.s;g.appendChild(t2);
    g.addEventListener('click',function(){$$('#dfg .gn').forEach(function(x){x.classList.remove('on');});g.classList.add('on');$('#dfgInfo').innerHTML=n.i;});
    n.g=g;svg.appendChild(g);});
  var LV=[['src_acct','src_cdc','src_kafka'],['vw','st_acct','st_out'],['st_cust','sk'],['mv_core'],['mv_mart']];
  var LM=['Sources are read: only new data since each flow\u2019s checkpoint.','Layer 2 runs in parallel: the temporary view is evaluated inline, account and order_event append.','customer_account applies CDC events; the sink publishes alerts. Neither waits for the other branch.','customer_profile waits for BOTH upstream streaming tables, then refreshes.','customer_360 refreshes last. Update COMPLETED.'];
  var running=false;
  $('#dfgRun').addEventListener('click',function(){if(running)return;running=true;Object.keys(N).forEach(function(k){N[k].g.classList.remove('run','ok','on');});
    LV.forEach(function(lv,li){setTimeout(function(){lv.forEach(function(k){N[k].g.classList.add('run');});$('#dfgInfo').innerHTML='<b>Step '+(li+1)+' of '+LV.length+'.</b> '+LM[li];
      setTimeout(function(){lv.forEach(function(k){N[k].g.classList.remove('run');N[k].g.classList.add('ok');});if(li===LV.length-1)running=false;},1100);},li*1300);});});
})();

/* high-water mark simulation */
(function(){
  if(!$('#hwmSim'))return;var NAMES=['Delta','Elm','Fir','Grove','Hazel','Iris'],s;
  function log(t){$('#hwmLog').innerHTML=t;}
  function srcRow(id){for(var i=0;i<s.rows.length;i++){if(s.rows[i].id===id)return s.rows[i];}return null;}
  function anyStale(){return Object.keys(s.tgt).some(function(k){var r=srcRow(+k);return r&&r.amt!==s.tgt[k].amt;});}
  function draw(){
    var head='<tr><th>id</th><th>name</th><th>amount</th><th>updated_at</th></tr>',h=head;
    s.rows.forEach(function(r){var pend=s.hwm===null||r.ts>s.hwm;h+='<tr class="'+(pend?'pick':'')+'"><td>'+r.id+'</td><td>'+r.name+'</td><td>'+r.amt+'</td><td>t'+r.ts+'</td></tr>';});
    $('#hwmSrc').innerHTML=h;
    var g=head,ids=Object.keys(s.tgt).map(Number).sort(function(a,b){return a-b;});
    if(!ids.length)g+='<tr><td colspan="4">empty</td></tr>';
    ids.forEach(function(id){var t=s.tgt[id],r=srcRow(id),stale=r&&r.amt!==t.amt,fl=s.picked.indexOf(id)>=0;
      g+='<tr class="'+(stale?'stale':(fl?'flash':''))+'"><td>'+t.id+'</td><td>'+t.name+'</td><td>'+t.amt+'</td><td>t'+t.ts+'</td></tr>';});
    $('#hwmTgt').innerHTML=g;$('#hwmVal').textContent='high-water mark: '+(s.hwm===null?'none':'t'+s.hwm);
  }
  function reset(){s={rows:[{id:1,name:'Acme',amt:100,ts:1},{id:2,name:'Birch',amt:250,ts:2},{id:3,name:'Cedar',amt:75,ts:3}],clock:3,hwm:null,tgt:{},picked:[],ni:0,ui:0};
    log('Blue rows in the source are above the high-water mark and will be read next run. Click <b>Run ingestion</b> for the first (full) load.');draw();}
  function act(a){
    if(a==='reset'){reset();return;}
    if(a==='run'){
      var q=s.hwm===null?'SELECT * FROM source  -- first run: full load':'SELECT * FROM source WHERE updated_at &gt; t'+s.hwm;
      var p=s.rows.filter(function(r){return s.hwm===null||r.ts>s.hwm;});
      s.picked=p.map(function(r){return r.id;});
      p.forEach(function(r){s.tgt[r.id]={id:r.id,name:r.name,amt:r.amt,ts:r.ts};});
      if(p.length)s.hwm=Math.max.apply(null,p.map(function(r){return r.ts;}));
      log('<b>'+q+'</b> \u2192 '+p.length+' row(s) merged by id. High-water mark is now t'+s.hwm+'.'+(anyStale()?' <b>Red rows are stale:</b> they changed without bumping the cursor, so the query can never see them.':''));
    }else if(a==='ins'){
      s.clock++;var id=s.rows.length+1;s.rows.push({id:id,name:NAMES[s.ni%NAMES.length],amt:50+(s.ni*37)%200,ts:s.clock});s.ni++;s.picked=[];
      log('Inserted id '+id+' with updated_at = t'+s.clock+'. It is above the mark, so the next run reads it.');
    }else if(a==='upd'){
      var r=s.rows[s.ui%s.rows.length];s.ui++;s.clock++;r.amt+=25;r.ts=s.clock;s.picked=[];
      log('Updated id '+r.id+' (amount '+r.amt+') and bumped updated_at to t'+s.clock+'. The next run captures it.');
    }else if(a==='bad'){
      var b=s.rows[s.ui%s.rows.length];s.ui++;b.amt+=40;s.picked=[];
      log('Updated id '+b.id+' (amount '+b.amt+') but updated_at stayed t'+b.ts+', below the mark. Run ingestion to see that it is missed.');
    }
    draw();
  }
  $$('#hwmSim [data-a]').forEach(function(b){b.addEventListener('click',function(){act(b.getAttribute('data-a'));});});
  reset();
})();

/* gateway simulation */
(function(){
  if(!$('#gwSim'))return;var RET=12,s;
  function msg(t){$('#gwLogMsg').innerHTML=t;}
  function flash(n){n.style.boxShadow='0 0 0 4px var(--blue-ring)';setTimeout(function(){n.style.boxShadow='';},600);}
  function draw(){
    $('#gwDb').textContent=s.db+' changes';$('#gwLog').textContent='backlog '+s.backlog;$('#gwLog').style.color=s.backlog>RET?'var(--acc)':'';
    $('#gwGateS').textContent=s.purged?'FULL REFRESH NEEDED':(s.gate?'RUNNING':'STOPPED');$('#gwGate').style.opacity=s.gate?1:0.55;
    $('#gwStage').textContent=s.staged+' staged';$('#gwTgt').textContent=s.applied+' applied';
  }
  function runPipe(){
    if(s.staged===0){msg('Pipeline update ran: nothing new in the staging volume.');return;}
    msg('<b>Pipeline update</b> applied '+s.staged+' staged changes to the bronze streaming table and stopped. The gateway kept capturing.');
    s.applied+=s.staged;s.staged=0;flash($('#gwTgt').parentNode);
  }
  function reset(){s={db:0,backlog:0,staged:0,applied:0,gate:true,purged:false,tick:0,play:true};
    $('#gwStop').textContent='\u25A0 Stop gateway';$('#gwPlay').innerHTML='&#10074;&#10074; Pause';
    msg('Changes flow from the database into its change log; the gateway copies them to staging; every 8 ticks the scheduled pipeline applies them.');draw();}
  function tick(){
    if(!s.play)return;s.tick++;s.db++;s.backlog++;
    if(s.gate&&!s.purged){var m=Math.min(s.backlog,2);s.backlog-=m;s.staged+=m;}
    if(!s.gate&&!s.purged&&s.backlog>RET){s.purged=true;msg('<b>Log retention exceeded.</b> The source purged changes before the gateway read them. Incremental capture is broken; affected tables need a full refresh.');}
    if(s.tick%8===0&&!s.purged)runPipe();draw();
  }
  $('#gwPlay').addEventListener('click',function(){s.play=!s.play;this.innerHTML=s.play?'&#10074;&#10074; Pause':'&#9654; Play';});
  $('#gwRun').addEventListener('click',function(){if(!s.purged)runPipe();draw();});
  $('#gwStop').addEventListener('click',function(){if(s.purged)return;s.gate=!s.gate;this.textContent=s.gate?'\u25A0 Stop gateway':'\u25B6 Start gateway';
    msg(s.gate?'Gateway restarted: catching up on the backlog from the change log.':'Gateway stopped. Changes pile up in the source log. Exceeding retention (12) breaks incremental capture.');draw();});
  $('#gwReset').addEventListener('click',reset);
  reset();setInterval(tick,800);
})();

/* update lifecycle */
(function(){
  if(!$('#lifeSim'))return;
  var ALL=[['QUEUED','accepted','The update request is accepted and waits for its turn.'],
    ['WAITING_FOR_RESOURCES','compute','Serverless compute is allocated in seconds (a classic cluster takes minutes).'],
    ['INITIALIZING','read code','All source files are parsed; logical plans and the dependency graph are built.'],
    ['RESETTING','full refresh','Selected streaming tables are truncated and checkpoints cleared. Only on full refresh.'],
    ['SETTING_UP_TABLES','schemas','Schemas are validated and resolved, new tables created, and execution order fixed.'],
    ['RUNNING','flows','Flows execute in graph order, in parallel where possible. Expectations run; metrics go to the event log.'],
    ['COMPLETED','done','Triggered mode: compute shuts down. Continuous mode stays RUNNING. Other end states: FAILED, CANCELED.']];
  var i=-1;
  function states(){var full=$('#lifeFull').checked;return ALL.filter(function(s){return full||s[0]!=='RESETTING';});}
  function draw(){var st=states();$('#lifeStates').innerHTML=st.map(function(s,k){return '<div class="st '+(k<i?'done':(k===i?'on':''))+'">'+s[0]+'<small>'+s[1]+'</small></div>';}).join('');
    $('#lifeDesc').innerHTML=i<0?'Starting a pipeline update\u2026':(i<st.length?'<b>'+st[i][0]+'</b>: '+st[i][2]:'Update complete.');}
  setInterval(function(){var n=states().length;i=i>=n+1?-1:i+1;draw();},1600);
  $('#lifeFull').addEventListener('change',function(){i=-1;draw();});draw();
})();

/* ST vs MV read simulator */
(function(){
  if(!$('#rdSim'))return;var rows,ck,stale,mvDone;
  function lg(t){$('#rdLog').innerHTML=t;}
  function html(fn){return rows.map(function(r,i){var c=fn(r,i);return '<span class="cell '+c[0]+'" style="animation-delay:'+(c[1]||0)+'ms"></span>';}).join('');}
  function draw(newSt,mvAnim){
    $('#rdSrc').innerHTML=html(function(r){return [r.s==='new'?'new':(r.s==='chg'?'chg':'done')];});
    var k=0;$('#rdSt').innerHTML=html(function(r,i){if(i>=ck)return [''];if(stale[i])return ['stale'];if(newSt&&newSt.indexOf(i)>=0)return ['read',(k++)*110];return ['done'];});
    $('#rdMv').innerHTML=html(function(r,i){if(mvAnim)return ['readmv',i*60];return [i<mvDone?'mvok':''];});
    $('#rdSrcM').textContent=rows.length+' rows';$('#rdCk').textContent='checkpoint @ '+ck;$('#rdMvM').textContent=mvDone+' rows reflected';
  }
  function reset(){rows=[];for(var i=0;i<6;i++)rows.push({s:'old'});ck=6;stale={};mvDone=6;$('#rdStLane').classList.remove('err');
    lg('Both tables match 6 source rows. Append rows or update an old one, then <b>Refresh both</b>.');draw();}
  function act(a){
    if(a==='reset'){reset();return;}
    if(a==='add'){for(var i=0;i<3;i++)rows.push({s:'new'});lg('3 rows appended to the source (amber).');draw();return;}
    if(a==='chg'){var t=rows.filter(function(r){return r.s==='old';})[0];if(!t){lg('No old row left to update.');return;}t.s='chg';lg('An old row was <b>updated</b> in the source (red). That is a change commit, not an append.');draw();return;}
    if(a==='go'){
      var lane=$('#rdStLane');lane.classList.remove('err');void lane.offsetWidth;
      var chg=rows.some(function(r){return r.s==='chg';}),skip=$('#rdSkip').checked,newSt=[],msg;
      if(chg&&!skip){lane.classList.add('err');
        msg='<b>Streaming table: FAILED.</b> The source has an update commit; a streaming read expects append-only input. Fix: enable <code>skipChangeCommits</code>, read the change data feed into Auto CDC, or use an MV. ';}
      else{rows.forEach(function(r,i){if(r.s==='chg'&&i<ck)stale[i]=true;});for(var j=ck;j<rows.length;j++)newSt.push(j);var n=newSt.length;ck=rows.length;
        msg='<b>Streaming table:</b> read '+n+' new row(s) after its checkpoint'+(chg?' and <b>ignored the update</b>, so that row is now stale (striped)':'')+'. ';}
      mvDone=rows.length;msg+='<b>Materialized view:</b> reflects all '+rows.length+' rows, including updates.';
      draw(newSt,true);lg(msg);
      rows.forEach(function(r){if(r.s==='new')r.s='old';if(r.s==='chg'&&skip)r.s='old';});
    }
  }
  $$('#rdSim [data-r]').forEach(function(b){b.addEventListener('click',function(){act(b.getAttribute('data-r'));});});
  reset();
})();

/* API catalog filter */
(function(){
  var cards=$$('.api'),cat='all';if(!cards.length)return;
  function apply(){var q=($('#apiSearch').value||'').toLowerCase().trim(),n=0;
    cards.forEach(function(c){var ok=(cat==='all'||c.getAttribute('data-c').split(' ').indexOf(cat)>=0)&&(!q||c.textContent.toLowerCase().indexOf(q)>=0);c.hidden=!ok;if(ok)n++;});
    $('#apiCount').textContent=n+' of '+cards.length+' APIs';$('#apiEmpty').hidden=n>0;}
  $$('#apiBar .chip').forEach(function(ch){ch.addEventListener('click',function(){cat=ch.getAttribute('data-c');$$('#apiBar .chip').forEach(function(x){x.classList.toggle('on',x===ch);});apply();});});
  $('#apiSearch').addEventListener('input',apply);apply();
})();

/* Auto CDC simulator */
(function(){
  if(!$('#cdcSim'))return;
  var EV=[{seq:1,op:'I',id:'C1',city:'Seattle'},{seq:2,op:'I',id:'C2',city:'Austin'},{seq:3,op:'U',id:'C1',city:'Portland'},
          {seq:5,op:'U',id:'C1',city:'Boston'},{seq:4,op:'U',id:'C1',city:'Chicago'},{seq:6,op:'D',id:'C2',city:''}];
  var n=0,timer=null;
  function isLate(k){var e=EV[k];for(var j=0;j<k;j++){if(EV[j].id===e.id&&EV[j].seq>e.seq)return true;}return false;}
  function applied(){return EV.slice(0,n);}
  function byKey(){var m={};applied().forEach(function(e){(m[e.id]=m[e.id]||[]).push(e);});Object.keys(m).forEach(function(k){m[k].sort(function(a,b){return a.seq-b.seq;});});return m;}
  function draw(){
    $('#cdcQ').innerHTML=EV.map(function(e,k){return '<div class="ev-i '+(k<n?'done':(k===n?'next':''))+'"><span class="op '+e.op+'">'+e.op+'</span><span>'+e.id+(e.city?' \u2192 '+e.city:'')+'</span><span>seq '+e.seq+(isLate(k)?' <span class="late">LATE</span>':'')+'</span></div>';}).join('');
    var m=byKey(),last=n>0?EV[n-1].id:null,t1='<tr><th>customer_id</th><th>city</th><th>seq</th></tr>',t2='<tr><th>id</th><th>city</th><th>__START_AT</th><th>__END_AT</th></tr>',r1=0,r2=0;
    Object.keys(m).sort().forEach(function(k){
      var evs=m[k],top=evs[evs.length-1];
      if(top.op!=='D'){t1+='<tr class="'+(k===last?'flash':'')+'"><td>'+k+'</td><td>'+top.city+'</td><td>'+top.seq+'</td></tr>';r1++;}
      var vers=[];evs.forEach(function(e){var open=vers.length&&vers[vers.length-1].end===null?vers[vers.length-1]:null;
        if(e.op==='D'){if(open)open.end=e.seq;}else{if(open)open.end=e.seq;vers.push({city:e.city,start:e.seq,end:null});}});
      vers.forEach(function(v){t2+='<tr class="'+(v.end!==null?'closed ':'')+(k===last?'flash':'')+'"><td>'+k+'</td><td>'+v.city+'</td><td>'+v.start+'</td><td>'+(v.end===null?'null':v.end)+'</td></tr>';r2++;});
    });
    if(!r1)t1+='<tr><td colspan="3">empty</td></tr>';if(!r2)t2+='<tr><td colspan="4">empty</td></tr>';
    $('#cdcT1').innerHTML=t1;$('#cdcT2').innerHTML=t2;$('#cdcStep').textContent=n+' / '+EV.length+' events';
    $('#cdcNext').disabled=n>=EV.length;
  }
  function explain(k){var e=EV[k];
    if(isLate(k))return '<b>seq '+e.seq+' arrived after seq 5.</b> SCD1 ignores it (Boston at seq 5 is newer). SCD2 inserts Chicago between seq 4 and 5, shortening the Portland interval.';
    if(e.op==='I')return 'Insert '+e.id+' ('+e.city+'). Both tables add a row; SCD2 opens a version at seq '+e.seq+'.';
    if(e.op==='U')return 'Update '+e.id+' to '+e.city+'. SCD1 overwrites; SCD2 closes the open version at seq '+e.seq+' and opens a new one.';
    return 'Delete '+e.id+'. SCD1 removes the row; SCD2 closes the last version at seq '+e.seq+' and keeps history.';}
  function next(){if(n>=EV.length){stop();return;}n++;$('#cdcLog').innerHTML=explain(n-1);draw();}
  function stop(){if(timer){clearInterval(timer);timer=null;$('#cdcAuto').innerHTML='&#9654;&#9654; Auto-play';}}
  $('#cdcNext').addEventListener('click',function(){stop();next();});
  $('#cdcAuto').addEventListener('click',function(){if(timer){stop();return;}if(n>=EV.length)n=0;this.innerHTML='&#10074;&#10074; Stop';timer=setInterval(next,1800);next();});
  $('#cdcReset').addEventListener('click',function(){stop();n=0;$('#cdcLog').innerHTML='Press <b>Apply next event</b>.';draw();});
  draw();
})();

/* expectations lab */
(function(){var w=$('#xpSim');if(!w)return;
  var R={amt:{n:'valid_amount',f:function(r){return r[2]!==null&&r[2]>=0;},a:'warn'},cust:{n:'has_customer',f:function(r){return r[1]!==null;},a:'warn'}};
  var D=[['o1','C1',120],['o2','C2',-15],['o3',null,80],['o4','C4',45.5],['o5',null,-3],['o6','C6',210],['o7','C7',0],['o8','C8',-60]];
  var NM={warn:'WARN',drop:'DROP ROW',fail:'FAIL UPDATE'};
  function v(x){return x===null?'<span class="nul">NULL</span>':(typeof x==='number'?x.toFixed(2):x);}
  function bad(r,k){return !R[k].f(r);}
  function head(c){return '<tr>'+c.map(function(h){return '<th>'+h+'</th>';}).join('')+'</tr>';}
  $('#xpIn').innerHTML=head(['order_id','customer_id','order_total_amt'])+D.map(function(r){
    return '<tr><td>'+r[0]+'</td><td'+(bad(r,'cust')?' class="bad"':'')+'>'+v(r[1])+'</td><td'+(bad(r,'amt')?' class="bad"':'')+'>'+v(r[2])+'</td></tr>';}).join('');
  function counts(){return Object.keys(R).map(function(k){var f=D.filter(function(r){return bad(r,k);}).length;return '<span>'+R[k].n+': '+(D.length-f)+' passed / '+f+' failed</span>';}).join('');}
  function run(){var q=$('#xpQ').checked,st=$('#xpStatus'),out=$('#xpOut'),met=$('#xpMet'),log=$('#xpLog');
    w.classList.toggle('xp-off',q);
    if(q){var nq=0;
      out.innerHTML=head(['order_id','customer_id','amt','is_quarantined'])+D.map(function(r){var qq=bad(r,'amt')||bad(r,'cust');if(qq)nq++;
        return '<tr><td>'+r[0]+'</td><td'+(bad(r,'cust')?' class="wn"':'')+'>'+v(r[1])+'</td><td'+(bad(r,'amt')?' class="wn"':'')+'>'+v(r[2])+'</td><td'+(qq?' class="wn"':'')+'>'+qq+'</td></tr>';}).join('');
      st.className='xp-status q';st.textContent='Update completed \u00b7 '+D.length+' rows kept \u00b7 '+(D.length-nq)+' valid, '+nq+' quarantined';
      met.innerHTML=counts()+'<span>order_valid view: '+(D.length-nq)+'</span><span>order_invalid view: '+nq+'</span>';
      log.textContent='Quarantine: every row is stored with is_quarantined. Consumers read order_valid; order_invalid holds rows for review.';return;}
    var fails=Object.keys(R).filter(function(k){return R[k].a==='fail'&&D.some(function(r){return bad(r,k);});});
    if(fails.length){var k=fails[0],row=D.filter(function(r){return bad(r,k);})[0];
      out.innerHTML=head(['order_id','customer_id','order_total_amt'])+'<tr><td colspan="3" class="nul">no rows written by this update</td></tr>';
      st.className='xp-status fail';st.textContent='Update FAILED \u00b7 expectation '+R[k].n+' violated';
      met.innerHTML='<span>metrics not recorded: FAIL stops the update</span>';
      log.textContent='ERROR  flow order_clean failed: expectation "'+R[k].n+'" violated, first by '+row[0]+'. Fix the data or rule, then refresh failed tables.';return;}
    var drops=Object.keys(R).filter(function(k){return R[k].a==='drop';}),kept=0,dropped=0;
    out.innerHTML=head(['order_id','customer_id','order_total_amt'])+D.map(function(r){var g=drops.some(function(k){return bad(r,k);});if(g)dropped++;else kept++;
      return '<tr'+(g?' class="gone"':'')+'><td>'+r[0]+'</td><td'+(!g&&bad(r,'cust')?' class="wn"':'')+'>'+v(r[1])+'</td><td'+(!g&&bad(r,'amt')?' class="wn"':'')+'>'+v(r[2])+'</td></tr>';}).join('');
    st.className='xp-status ok';st.textContent='Update completed \u00b7 '+kept+' rows written \u00b7 '+dropped+' dropped';
    met.innerHTML=counts()+'<span>dropped_records: '+dropped+'</span>';
    log.textContent='valid_amount = '+NM[R.amt.a]+', has_customer = '+NM[R.cust.a]+'. '+(dropped?'Struck-through rows were dropped before writing. ':'')+'Amber cells were written and counted as failed.';}
  $$('#xpRules .xp-acts').forEach(function(g){var k=g.getAttribute('data-rule');
    $$('.chip',g).forEach(function(c){c.addEventListener('click',function(){var a=c.getAttribute('data-a');if(!R[k]||!NM[a])return;R[k].a=a;
      $$('.chip',g).forEach(function(x){x.classList.toggle('on',x===c);});run();});});});
  var qb=$('#xpQ');if(qb)qb.addEventListener('change',run);
  run();
})();

/* MV refresh comparison */
(function(){
  var go=$('#mvGo');if(!go)return;
  go.addEventListener('click',function(){var f=$('#mvFull'),c=$('#mvInc');f.style.transition='none';c.style.transition='none';f.style.width='0';c.style.width='0';
    void f.offsetWidth;f.style.transition='width 3s linear';c.style.transition='width .4s linear';f.style.width='100%';c.style.width='3%';
    $('#mvLog').textContent='Incremental: finished after reading only changed rows. Full recompute: still scanning all history\u2026';
    setTimeout(function(){$('#mvLog').textContent='Both produce the same result. The cost model picks the cheaper plan per refresh; planning_information logs which technique ran.';},3100);});
})();

/* object wizard */
(function(){
  var R={
    append:['st','Streaming table','Use a streaming table with its default append flow','Each new row is processed once and existing rows are untouched. Cheapest incremental pattern.','CREATE OR REFRESH STREAMING TABLE \u2026 AS SELECT \u2026 FROM STREAM(src) \u00b7 @dp.table'],
    cdc:['st','Streaming table + Auto CDC','Use a streaming table as the target of an AUTO CDC flow','The input is a stream of changes, so it is incremental, even though output rows are updated and deleted. Pick SCD1 for current state, SCD2 for history.','CREATE FLOW \u2026 AS AUTO CDC INTO \u2026 KEYS (\u2026) SEQUENCE BY \u2026 \u00b7 dp.create_auto_cdc_flow()'],
    snapshot:['st','Streaming table + Auto CDC from snapshot','Use AUTO CDC FROM SNAPSHOT','The engine diffs each full extract against the previous one to derive inserts, updates, and deletes.','AUTO CDC INTO \u2026 FROM SNAPSHOT (\u2026) \u00b7 dp.create_auto_cdc_from_snapshot_flow()'],
    latest:['st','Streaming table + REPLACE USING','Use a replace flow keyed on the business key','Incoming rows replace existing rows with the same key, ordered by a sequence column.','@dp.replace_flow(target=\u2026, replace_using=[\u2026], sequence_by=\u2026)'],
    window:['st','Streaming table + REPLACE WHERE','Use a REPLACE WHERE flow over the late-data window','Each update deletes and recomputes only the matching window (e.g. last 7 days). Older history is untouched.','FLOW REPLACE WHERE dt &gt;= date_add(current_date(), -7) BY NAME SELECT \u2026 \u00b7 @dp.table(replace_where=\u2026)'],
    history:['mv','Materialized view','Use a materialized view','The result depends on the entire input, so it stays equal to its query. The engine refreshes incrementally where supported.','CREATE OR REFRESH MATERIALIZED VIEW \u2026 AS SELECT \u2026 \u00b7 @dp.materialized_view'],
    external:['sink','Sink','Use a sink','The pipeline sends rows to an external target it does not own. Use foreachBatch for MERGE or multiple targets, and make writes idempotent.','dp.create_sink(\u2026) + @dp.append_flow(target=\u2026) \u00b7 @dp.foreach_batch_sink']
  };
  $$('#wizard .wiz-opt').forEach(function(b){b.addEventListener('click',function(){var r=R[b.getAttribute('data-o')];
    $$('#wizard .wiz-opt').forEach(function(x){x.classList.toggle('sel',x===b);});
    var p=$('#wrPill');p.className='wr-pill '+r[0];p.textContent=r[1];$('#wrTitle').textContent=r[2];$('#wrBody').textContent=r[3];$('#wrApi').innerHTML='API: <code>'+r[4]+'</code>';
    var box=$('#wizResult');box.style.display='none';void box.offsetWidth;box.style.display='block';});});
})();

/* job DAG animation */
(function(){
  var t=$$('#jobDag .dag-task');if(!t.length)return;var i=0;
  setInterval(function(){if(i===0)t.forEach(function(x){x.classList.remove('run','ok');});
    if(i>0&&t[i-1])t[i-1].classList.replace('run','ok');if(i<t.length)t[i].classList.add('run');i=i>t.length?0:i+1;},1100);
})();

/* behind-the-scenes artifacts */
(function(){
  var go=$('#artGo');if(!go)return;var items=$$('#artGrid .a'),tm=[];
  var MSG=['Bundle deployed: pipeline object created.','First update: tables registered in Unity Catalog.','Hidden event log table created in the default catalog/schema.','Flows start: checkpoints and state created per flow.','Internal backing state written to __databricks_internal where needed.','Auto Loader schema tracking stored at the event log location.','Private dataset materialized, not published.','Temporary view evaluated inline: nothing stored.','Lineage and system tables updated.'];
  function reset(){tm.forEach(clearTimeout);tm=[];items.forEach(function(a){a.classList.remove('on');});$('#artLog').textContent='Nothing deployed yet.';$('#artStep').textContent='';}
  go.addEventListener('click',function(){reset();items.forEach(function(a,i){tm.push(setTimeout(function(){a.classList.add('on');$('#artLog').textContent=MSG[i];$('#artStep').textContent=(i+1)+' / '+items.length;},i*650));});});
  $('#artReset').addEventListener('click',reset);
})();

/* event log explorer */
(function(){
  if(!$('#elSim'))return;var list=[],filt='all',tm=null,sel=-1;
  var ORIG={pipeline_id:'9d1c7a20-55b1-4e0f-8a3e-2f6b1c0e94e4',pipeline_name:'clickstream_silver_dev',pipeline_type:'WORKSPACE',update_id:'7f3a91c2-0b4d-4c55-9e0a-61d2b8f0c3aa'};
  function script(fail){var a=[
    ['user_action','INFO','User user@example.com started an update.',null,{user_action:{action:'START',user_name:'user@example.com'}}],
    ['create_update','INFO','Update 7f3a91 started by USER_ACTION.',null,{create_update:{cause:'USER_ACTION',full_refresh:false,refresh_selection:[],configuration:{env:'dev'}}}],
    ['update_progress','INFO','Update 7f3a91 is WAITING_FOR_RESOURCES.',null,{update_progress:{state:'WAITING_FOR_RESOURCES'}}],
    ['update_progress','INFO','Update 7f3a91 is INITIALIZING.',null,{update_progress:{state:'INITIALIZING'}}],
    ['dataset_definition','INFO','Dataset click_event is defined as a STREAMING_TABLE.','dev_silver.app_events.click_event',{dataset_definition:{dataset_type:'STREAMING_TABLE',num_flows:1,expectations:['quantity_not_negative']}}],
    ['flow_definition','INFO','Flow click_event is defined.','dev_silver.app_events.click_event',{flow_definition:{output_dataset:'dev_silver.app_events.click_event',input_datasets:['dev_bronze.app_events.ClickEvent']}}],
    ['dataset_definition','INFO','Dataset daily_product_activity is defined as a MATERIALIZED_VIEW.','dev_gold.product_insight.daily_product_activity',{dataset_definition:{dataset_type:'MATERIALIZED_VIEW',num_flows:1}}],
    ['update_progress','INFO','Update 7f3a91 is SETTING_UP_TABLES.',null,{update_progress:{state:'SETTING_UP_TABLES'}}],
    ['update_progress','INFO','Update 7f3a91 is RUNNING.',null,{update_progress:{state:'RUNNING'}}],
    ['flow_progress','INFO','Flow click_event is RUNNING.','dev_silver.app_events.click_event',{flow_progress:{status:'RUNNING'}}]];
    if(fail){a.push(['flow_progress','ERROR','Flow click_event has FAILED.','dev_silver.app_events.click_event',{flow_progress:{status:'FAILED'}},{fatal:true,exceptions:[{class_name:'StreamingQueryException',message:'[DELTA_SOURCE_TABLE_IGNORE_CHANGES] Detected a data update in the source table. Streaming sources expect append-only data\u2026'}]}]);
      a.push(['update_progress','ERROR','Update 7f3a91 is FAILED.',null,{update_progress:{state:'FAILED'}}]);}
    else{a.push(['flow_progress','METRICS','Flow click_event has COMPLETED.','dev_silver.app_events.click_event',{flow_progress:{status:'COMPLETED',metrics:{num_output_rows:98800},data_quality:{dropped_records:12,expectations:[{name:'quantity_not_negative',dataset:'click_event',passed_records:98800,failed_records:12}]}}}]);
      a.push(['planning_information','INFO','Planning for daily_product_activity: incremental technique chosen.','dev_gold.product_insight.daily_product_activity',{planning_information:{technique_information:[{maintenance_type:'ROW_BASED',is_chosen:true},{maintenance_type:'COMPLETE_RECOMPUTE',is_chosen:false}]}}]);
      a.push(['flow_progress','METRICS','Flow daily_product_activity has COMPLETED.','dev_gold.product_insight.daily_product_activity',{flow_progress:{status:'COMPLETED',metrics:{num_output_rows:4120}}}]);
      a.push(['update_progress','INFO','Update 7f3a91 is COMPLETED.',null,{update_progress:{state:'COMPLETED'}}]);}
    return a;}
  function match(e){if(filt==='all')return true;if(filt==='def')return /_definition$/.test(e[0]);if(filt==='user')return e[0]==='user_action'||e[0]==='create_update';return e[0]===filt;}
  function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function draw(){var h='<div class="elog-r elog-h"><span>time</span><span>event_type</span><span>level</span><span>message</span></div>';
    list.forEach(function(e,i){if(!match(e))return;h+='<div class="elog-r'+(i===sel?' sel':'')+'" data-i="'+i+'"><span>'+e.t+'</span><span>'+e[0]+'</span><span class="lv '+e[1]+'">'+e[1]+'</span><span>'+esc(e[2])+'</span></div>';});
    var box=$('#elRows');box.innerHTML=h;box.scrollTop=box.scrollHeight;$('#elCount').textContent=list.length+' events';}
  function show(i){sel=i;var e=list[i],o={};for(var k in ORIG)o[k]=ORIG[k];if(e[3]){o.dataset_name=e[3];o.flow_name=e[3].split('.').pop();}
    var rec={id:'e'+(1000+i)+'-\u2026',sequence:'{\u2026ordering metadata\u2026}',origin:o,timestamp:'2026-12-02T14:'+e.t,message:e[2],level:e[1],maturity_level:'STABLE',error:e[5]||null,details:e[4],event_type:e[0]};
    $('#elDetail').textContent=JSON.stringify(rec,null,2);draw();}
  $('#elRows').addEventListener('click',function(ev){var r=ev.target.closest('.elog-r[data-i]');if(r&&list[+r.getAttribute('data-i')])show(+r.getAttribute('data-i'));});
  $$('#elBar .chip').forEach(function(c){c.addEventListener('click',function(){filt=c.getAttribute('data-f');$$('#elBar .chip').forEach(function(x){x.classList.toggle('on',x===c);});draw();});});
  $('#elRun').addEventListener('click',function(){if(tm)clearInterval(tm);list=[];sel=-1;var sc=script($('#elFail').checked),i=0,sec=0;
    $('#elDetail').textContent='Streaming events\u2026 click any row.';
    tm=setInterval(function(){if(i>=sc.length){clearInterval(tm);tm=null;return;}var e=sc[i++];sec+=1+(i%3);e.t='02:'+(sec<10?'0':'')+sec;list.push(e);draw();},550);});
  draw();
})();

/* access checker */
(function(){
  if(!$('#aclSim'))return;
  var P={
    dev:['Builds and tests pipelines in DEV',[
      ['Pipeline ACL: CAN EDIT or CAN MANAGE','on the DEV pipeline (owner by default if they created it)'],
      ['Workspace: read on source files','the pipeline folder in Git / workspace'],
      ['USE CATALOG on target catalog','GRANT USE CATALOG ON CATALOG dev_silver TO `data-engineers`;'],
      ['USE SCHEMA + CREATE TABLE + CREATE MATERIALIZED VIEW','GRANT USE SCHEMA, CREATE TABLE, CREATE MATERIALIZED VIEW\n  ON SCHEMA dev_silver.app_events TO `data-engineers`;'],
      ['SELECT on sources','GRANT USE CATALOG ON CATALOG dev_bronze TO `data-engineers`;\nGRANT USE SCHEMA, SELECT ON SCHEMA dev_bronze.app_events TO `data-engineers`;'],
      ['CREATE SCHEMA (only if the pipeline creates schemas)','GRANT CREATE SCHEMA ON CATALOG dev_silver TO `data-engineers`;',1]]],
    sp:['Identity the pipeline runs as in QA/PRD',[
      ['Workspace access + compute permissions','workspace entitlement; Can use on any cluster policy (classic compute)'],
      ['Read on source code','Can read on the deployed bundle files'],
      ['USE CATALOG + USE SCHEMA on targets','GRANT USE CATALOG ON CATALOG prd_silver TO `sp-clickstream-prd`;'],
      ['CREATE TABLE / CREATE MATERIALIZED VIEW','GRANT USE SCHEMA, CREATE TABLE, CREATE MATERIALIZED VIEW\n  ON SCHEMA prd_silver.app_events TO `sp-clickstream-prd`;'],
      ['MODIFY on existing tables it updates','e.g. sink targets or tables created earlier by another owner'],
      ['SELECT on all sources','GRANT USE SCHEMA, SELECT ON SCHEMA prd_bronze.app_events TO `sp-clickstream-prd`;'],
      ['Whoever sets run-as: CAN MANAGE + service principal user role','required to switch the pipeline to this principal',1]]],
    ingest:['Creates Lakeflow Connect ingestion into bronze',[
      ['USE CONNECTION on the UC connection','GRANT USE CONNECTION ON CONNECTION orders_sqlserver TO `ingestion-engineers`;'],
      ['USE CATALOG / USE SCHEMA + CREATE TABLE on bronze schema','GRANT USE SCHEMA, CREATE TABLE ON SCHEMA dev_bronze.crm_cdc TO `ingestion-engineers`;'],
      ['Volume privileges for the gateway staging volume (database CDC)','READ VOLUME / WRITE VOLUME, or CREATE VOLUME on the staging schema'],
      ['Creating the connection itself','CREATE CONNECTION on the metastore: usually a platform admin task',1]]],
    ops:['Restarts and refreshes, does not change code',[
      ['Pipeline ACL: CAN RUN','start, refresh selection, full refresh, stop'],
      ['CAN VIEW is implied','see graph, updates and UI event log'],
      ['REFRESH on standalone ST / MV','GRANT REFRESH ON MATERIALIZED VIEW dev_gold.product_insight.daily_product_activity TO `data-ops`;'],
      ['Data access comes from the run-as identity','operators do not need SELECT on sources to run updates',1]]],
    mon:['Builds DQ dashboards and alerts',[
      ['Option A: published event log + view','set event_log {catalog, schema, name} in pipeline settings, create a view'],
      ['SELECT on the view, not the table','GRANT SELECT ON VIEW dev_silver.app_events.clickstream_silver_event_log_view TO `data-ops`;'],
      ['Option B: system table (Beta)','GRANT USE SCHEMA, SELECT ON SCHEMA system.lakeflow_pipeline_events_preview TO `platform-monitoring`;'],
      ['Not published? only the run-as identity can call event_log()','plan publishing before go-live',1]]],
    bi:['Queries gold tables from a BI tool',[
      ['USE CATALOG + USE SCHEMA','GRANT USE CATALOG ON CATALOG prd_gold TO `product-insight-readers`;\nGRANT USE SCHEMA ON SCHEMA prd_gold.product_insight TO `product-insight-readers`;'],
      ['SELECT on the MV / ST','GRANT SELECT ON TABLE prd_gold.product_insight.daily_product_activity TO `product-insight-readers`;'],
      ['Compute that can read pipeline tables','SQL warehouse (recommended) or standard access mode compute'],
      ['No pipeline permission needed','consumers never touch the pipeline object',1]]]
  };
  function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
  $$('#aclP .chip').forEach(function(c){c.addEventListener('click',function(){var d=P[c.getAttribute('data-p')];
    $$('#aclP .chip').forEach(function(x){x.classList.toggle('on',x===c);});$('#aclSub').textContent=d[0];
    $('#aclList').innerHTML=d[1].map(function(g,i){return '<div class="gr" style="animation-delay:'+(i*120)+'ms"><span class="ic'+(g[2]?' w':'')+'">'+(g[2]?'!':'\u2713')+'</span><div><b>'+esc(g[0])+'</b><div class="sc">'+esc(g[1])+'</div></div></div>';}).join('');});});
  $('#aclP .chip').click();
})();

/* cutover simulator */
(function(){var w=$('#cutSim');if(!w)return;
  var N=12,PURGED=6,STOP=9,LATE=10;
  function rg(a,b){var r=[];for(var i=a;i<=b;i++)r.push(i);return r;}
  var S={
    replay:{seed:[],live:rg(PURGED+1,N),m:'The new flow reads everything the source still has. e1\u2013e6 were purged, so they are gone for good.'},
    latest:{seed:[],live:rg(LATE+1,N),m:'A new checkpoint defaults to "latest". Everything before start, including e10, is missing.'},
    seedlatest:{seed:rg(1,STOP),live:rg(LATE+1,N),m:'The seed brings e1\u2013e9 from the old table, but the live flow started at latest. e10 falls into the gap.'},
    handover:{seed:rg(1,STOP),live:rg(STOP+1,N),m:'The seed brings e1\u2013e9; the live flow starts at the endOffset of the old flow\'s last batch, read from the event log. Complete, no overlap.'},
    overlap:{seed:rg(1,STOP),live:rg(STOP-1,N),m:'The live flow started two events early. In an append-only table, e8 and e9 now exist twice. Deduplicate or use an upsert target.'},
    cdc:{seed:rg(1,STOP),live:rg(STOP-1,N),dd:1,m:'Same early start, but the target upserts by key (Auto CDC). Replayed e8 and e9 overwrite themselves. Overlap is harmless.'}
  };
  var src=$('#cutSrc'),old=$('#cutOld'),nw=$('#cutNew'),sum=$('#cutSum'),log=$('#cutLog'),tm=[];
  src.innerHTML=rg(1,N).map(function(i){return '<span class="cv src'+(i<=PURGED?' purged':'')+(i>STOP?' after':'')+'">e'+i+'</span>';}).join('');
  old.innerHTML=rg(1,N).map(function(i){return i<=STOP?'<span class="cv old">e'+i+'</span>':'<span class="cv">\u00b7</span>';}).join('');
  function run(k){var d=S[k];if(!d)return;tm.forEach(clearTimeout);tm=[];
    var cells=[],miss=0,dup=0,seeded=0,lived=0;
    rg(1,N).forEach(function(i){var a=d.seed.indexOf(i)>=0,b=d.live.indexOf(i)>=0,c=(a?1:0)+(b?1:0);if(d.dd&&c>1)c=1;
      if(a)seeded++;if(b)lived++;
      if(c===0){miss++;cells.push('<span class="cv miss pop">e'+i+'</span>');}
      else if(c>1){dup++;cells.push('<span class="cv dup pop">e'+i+'\u00d72</span>');}
      else cells.push('<span class="cv '+(a?'seed':'live')+' pop">e'+i+'</span>');});
    nw.innerHTML='';log.textContent='Running the first update of the new table\u2026';
    cells.forEach(function(h,j){tm.push(setTimeout(function(){nw.insertAdjacentHTML?nw.insertAdjacentHTML('beforeend',h):(nw.innerHTML+=h);},j*70));});
    tm.push(setTimeout(function(){var ok=miss===0&&dup===0;
      sum.innerHTML='<span>12 expected</span><span>'+seeded+' seeded</span><span>'+lived+' read live</span><span class="'+(miss?'bad':'good')+'">'+miss+' missing</span><span class="'+(dup?'warn':'good')+'">'+dup+' duplicate</span><span class="'+(ok?'good':'bad')+'">'+(ok?'complete':'not safe')+'</span>';
      log.textContent=d.m;},N*70+80));}
  $$('#cutBar .chip').forEach(function(c){c.addEventListener('click',function(){
    $$('#cutBar .chip').forEach(function(x){x.classList.toggle('on',x===c);});run(c.getAttribute('data-s'));});});
  run('replay');var f=$('#cutBar .chip');if(f)f.classList.add('on');
})();

/* offset protocol */
(function(){
  if(!$('#offSim'))return;
  var GOOD=[['None','100','"10:00"'],['"10:00"','100','"11:30"'],['"11:30"','37','"12:05"'],['"12:05"','0','"12:05"']],k=0;
  function rows(){var bug=$('#offBug').checked,out=[];
    for(var j=0;j<k;j++){if(!bug){out.push(GOOD[Math.min(j,3)]);}else{var st=j===0?'None':'"now'+(j)+'"';out.push([st,j<3?GOOD[j][1]:'0','"now'+(j+1)+'"']);}}return out;}
  function draw(){var bug=$('#offBug').checked,r=rows(),h='<tr><th>call</th><th>start_offset</th><th>records</th><th>end_offset</th><th>result</th></tr>';
    r.forEach(function(x,j){var stop=!bug&&x[0]===x[2];h+='<tr class="'+(j===r.length-1?'flash ':'')+(stop?'pick':'')+(bug&&j>=3?'stale':'')+'"><td>'+(j+1)+'</td><td>'+x[0]+'</td><td>'+x[1]+'</td><td>'+x[2]+'</td><td>'+(stop?'end == start \u2192 STOP':(bug&&j>=3?'0 rows but offset moved \u2192 call again':'continue'))+'</td></tr>';});
    if(!r.length)h+='<tr><td colspan="5">no calls yet</td></tr>';$('#offTbl').innerHTML=h;
    var done=!bug&&k>=4;$('#offNext').disabled=done;
    if(done)$('#offLog').innerHTML='<b>Converged.</b> The framework checkpoints "12:05". The next update starts with start_offset = "12:05".';
    else if(bug&&k>=4)$('#offLog').innerHTML='<b>Never converges.</b> end_offset changes on every call even with 0 rows, so the update runs forever. Return start_offset unchanged when there is nothing new.';
    else $('#offLog').innerHTML=k===0?'First call of the first run receives <b>start_offset = None</b>.':'Framework passes the returned end_offset back as the next start_offset.';}
  $('#offNext').addEventListener('click',function(){k++;draw();});
  $('#offReset').addEventListener('click',function(){k=0;draw();});
  $('#offBug').addEventListener('change',function(){k=0;draw();});draw();
})();

/* checklists */
['labCheck'].forEach(function(id){var ul=document.getElementById(id);if(!ul)return;var key='lf-guide-'+id,saved=(store(key)||'').split(',');
  $$('li',ul).forEach(function(li,j){if(saved.indexOf(String(j))>=0)li.classList.add('on');li.addEventListener('click',function(){li.classList.toggle('on');
    store(key,$$('li',ul).map(function(x,q){return x.classList.contains('on')?q:null;}).filter(function(v){return v!==null;}).join(','));});});});
})();
