/* Capa de UI: pantallas, conversación guiada, Preparing, espacio de trabajo Review, Setup y confirmación. */
(function (NS) {
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var esc = NS.esc, I = NS.icon;
  var app = $('#app'), bar = $('#bar'), live = $('#live');
  var store = new NS.Store(), provider = new NS.MockProvider();
  NS.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = function () { return window.matchMedia('(max-width:760px)').matches; };
  var tablet = function () { return window.matchMedia('(min-width:761px) and (max-width:1024px)').matches; };

  var S = {
    screen: 'start',
    answers: { fullName: NS.AGENT.name, mainMarket: null, focus: [], clients: [], goal: null, tone: null, style: null, why: '' },
    answered: {}, q: 0, draft: NS.Store.restore(),
    rv: { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: false, refining: null, prop: 0, gen: false },
    msgs: [], busy: false, changed: null
  };
  function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; }
  function announce(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  /* ── Barra superior ───────────────────────────────────────────────── */
  function renderBar() {
    var steps = '';
    var visual=S.visualGuide&&S.screen==='review';
    if(visual)steps='<nav class="guide-timeline" aria-label="Setup progress">'+['Template','Brand','Pages','Profile','Review'].map(function(n,i){return '<button type="button" data-bar="guide-step" data-step="'+i+'" class="'+(i===S.visualGuide.step?'is-current':i<S.visualGuide.step?'is-done':'')+'" '+(i===S.visualGuide.step?'aria-current="step"':'')+'><span>'+(i<S.visualGuide.step?MI('check'):i+1)+'</span><b>'+n+'</b></button>';}).join('')+'</nav>';
    var acts = '';
    if (S.screen === 'review') {
      acts = '<button type="button" class="btn btn--ghost btn--icon" data-bar="undo" aria-label="Undo"' + (store.past.length ? '' : ' disabled') + '>' + I('undo') + '</button>' +
        '<button type="button" class="btn btn--ghost btn--icon" data-bar="redo" aria-label="Redo"' + (store.future.length ? '' : ' disabled') + '>' + I('redo') + '</button>' +
        '<button type="button" class="btn btn--ghost btn--icon bar-setup" data-bar="setup" aria-label="Website settings" title="Website settings">' + I('settings') + '</button>' +
        '<button type="button" class="btn cms-preview" data-bar="preview" aria-label="Preview">' + I('eye') + '<span>Preview</span></button>' +
        '<span class="publication-state" data-state="'+publicationState()+'">'+esc(publicationState())+'</span><button type="button" class="btn btn--primary publish-primary" data-bar="publish"'+(setupPending()?' disabled title="Create your draft before publishing"':'')+'>'+(publicationState()==='Publishing'?'View progress':publicationState()==='Published (demo)'?'Publication':'Publish')+'</button>';
    } else if (S.screen === 'setup') {
      acts = '<button type="button" class="btn" data-bar="back">Back to preview</button>';
    }
    document.documentElement.classList.toggle('has-visual-timeline',!!visual);
    bar.className = 'bar' + (visual?' has-guide':'') + (S.screen === 'review' ? ' cms-extension' : '') + (S.screen === 'review' || S.screen === 'setup' ? ' is-review' : '');
    bar.innerHTML = '<div class="bar__brand">'+(S.screen!=='start'?'<button type="button" class="btn btn--ghost btn--icon header-back" data-bar="home" aria-label="Back to website setup" title="Back to website setup">'+MI('chevron_left')+'</button>':'')+'<img src="assets/logo.svg" alt="IDXBoost">' + '<span class="bar__product">Website setup</span>' + '</div>' + steps + '<div class="bar__actions">' + acts + '</div>';
    if (S.screen === 'review') {
      syncPublicationOptions();
      var action=$('[data-bar=publish]',bar);
      if(action && publicationState()!=='Publishing' && publicationState()!=='Published (demo)'){
        action.hidden=setupPending() || !!(S.visualGuide && S.visualGuide.step===4);
        action.textContent='Review';
      }
      app.querySelectorAll('[data-open-publication]').forEach(function(button){
        button.textContent = publicationLabel();
      });
    }
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bar]'); if (!b || b.disabled) return;
    var k = b.getAttribute('data-bar');
    if (F() && F().step === 'generating') return;
    if(k==='guide-step'){changeGuideStep(Number(b.dataset.step));return;}
    if(k==='home'){if(S.busy || (S.publication&&S.publication.running)){announce('Please wait for the current operation.');return;}persistChat();S.draft=NS.Store.restore();go('start');return;}
    if (k === 'undo') doUndo(); else if (k === 'redo') doRedo();
    else if (k === 'setup') go('setup'); else if (k === 'back') go('review');
    else if (k === 'create') openConfirm();
    else if (k === 'domain') { go('setup'); $('#sd').scrollIntoView(); }
    else if (k === 'publish') reviewPublication();
    else if (k === 'theme') openTheme();
    else if (k === 'preview') openPreview();
    else if (k === 'ai') { if (S.rv.collapsed) focusAI(); else { S.rv.collapsed = true; S.rv.chatOpen = false; $('#rv').classList.add('is-collapsed'); $('#rv').classList.remove('is-chat-open'); syncAIButton(); placeOverlay(); } }
  });

  function go(screen) {
    var previous = S.screen; S.screen = screen; renderBar();
    ({ start: renderStart, templates: renderTemplates, preparing: renderPreparing, review: renderReview, setup: renderSetup })[screen]();
    var view = app.firstElementChild; if (view) { view.classList.add("view-arrival"); if (screen === "review" && previous === "preparing") view.classList.add("workspace-welcome"); }
    window.scrollTo(0, 0);
  }

  /* ── Get started (pantalla original, refinada) ────────────────────── */
  function savedSetup() {
    var d = S.draft;
    return d && d.site && d.session && d.session.setup && d.session.setup.v === 1 ? d : null;
  }
  function completedSteps(flow) {
    return SETUP_STEPS.filter(function (step) { return flow.done[step[0]]; }).length;
  }

  function resumePanel() {
    var draft = savedSetup(), flow = draft && draft.session.setup;
    var visual = S.draft && S.draft.session && S.draft.session.mode === 'template';
    if (!flow && !visual) return '';
    var count = flow ? completedSteps(flow) : 0;
    if (flow && !flow.generated && !count && !flow.agent && !flow.query) return '';
    var title = visual || flow.generated ? 'Your website draft' : 'Continue setup';
    var next = flow && SETUP_STEPS.find(function (step) { return !flow.done[step[0]]; });
    var detail = visual || flow.generated ? esc(S.draft.site.profile.name) + ' · ' +
      (Number.isInteger(S.draft.session.guideStep) ? 'Visual builder' : 'Ask AI') + ' · Saved in this tab' :
      count + ' of ' + SETUP_STEPS.length + ' steps complete · Next: ' +
      (next ? next[1] : 'Review');
    return '<section class="start__resume" aria-label="Saved in this tab">' +
      '<div><strong>' + title + '</strong><small>' + detail + '</small></div>' +
      '<div class="start__resume-acts"><button type="button" class="btn btn--ghost" data-start="discard">Start over</button>' +
      '<button type="button" class="btn" data-start="' + (visual ? 'resume-template' : 'resume') + '">Resume</button></div></section>';
  }

  function startChoice(ai) {
    var title = ai ? 'Launch your site' : 'Help me create my site';
    var copy = ai ? 'We’ll start with your profile and listings.' :
      'Pick a template and make it yours.';
    var label = ai ? 'AI-assisted' : 'Visual builder';
    var session = S.draft && S.draft.session;
    var existing = session && (session.mode === 'template' || (session.setup && session.setup.generated));
    var action = existing ? (ai ? 'Open in Ask AI' : 'Open in visual builder') : (ai ? 'Get started' : 'Explore templates');
    if (existing) {
      title = ai ? 'Edit with AI' : 'Edit visually';
      copy = ai ? 'Tell me what you’d like to change.' : 'Choose a page and edit its sections.';
    }
    return '<button type="button" class="pick ' + (ai ? 'pick--ai' : 'pick--visual') + '" data-start="' + (ai ? 'ai' : 'template') + '">' +
      '<span class="pick-mode"><span aria-hidden="true">' + (ai ? I('sparkles') : MI('layers')) + '</span>' + label +
      (ai && !existing ? '<span class="pick-badge">About 5 min</span>' : '') + '</span>' +
      '<strong>' + title + '</strong><span class="muted">' + copy + '</span>' +
      '<span class="pick-action">' + action + '</span></button>';
  }

  function renderStart() {
    app.innerHTML = '<main class="screen start"><div class="start__in">' +
      '<header><p class="start__broker">' + esc(NS.BROKERAGE.name) + '</p>' +
      '<h1>Let’s set up your website</h1></header>' +
      resumePanel() + '<div class="start__cards">' + startChoice(true) + startChoice(false) + '</div>' +
      '<p class="start__note">'+(S.draft && S.draft.session && (S.draft.session.mode === 'template' || (S.draft.session.setup && S.draft.session.setup.generated)) ? 'Both editors use the same draft.' : 'You’ll review your site before publishing.')+'</p></div></main>';
  }

  function confirmRestart(startNow) {
    var dialog = extensionDialog('Start over?', '<p>This will replace the website draft saved in this tab.</p>' +
      '<div class="dlg__acts"><button class="btn" data-ext-close>Keep draft</button>' +
      '<button class="btn btn--primary" data-restart>Start over</button></div>', 'restart-dialog');
    dialog.node.querySelector('[data-restart]').onclick = function () {
      dialog.close();
      NS.Store.clear();
      S.draft = null;
      if (startNow === 'template') startVisual(); else if (startNow) startAssistant(); else renderStart();
    };
  }

  function templateAnswers(k) {
    return {fullName:NS.AGENT.name,mainMarket:NS.AGENT.city,focus:['luxury','waterfront'],clients:['buyers','sellers'],goal:'buyer-leads',tone:'professional',style:k,why:''};
  }
  function renderTemplates(){
    var keys=Object.keys(NS.PRESET_META);
    app.innerHTML='<main class="screen template-gallery"><div class="template-inner"><button class="linkbtn" id="templateBack" type="button">Back</button><header><p class="visual-label">Visual builder</p><h1>Choose your website template</h1><p class="muted">Explore four real estate styles. Preview a template, then customize it in the editor. Sample profile and listings are included.</p></header><div class="template-grid">'+keys.map(function(k){
      var p=NS.PRESET_DATA[k],m=NS.PRESET_META[k],site=NS.compose(templateAnswers(k));
      return '<article class="template-card"><div class="template-window"><div class="template-browser"><i></i><i></i><i></i><span>Website preview</span></div><div class="template-crop"><div class="template-mini">'+NS.renderSite(site,'home',{})+'</div></div></div><div class="template-info"><div><strong>'+esc(m.name)+'</strong><div class="template-swatches">'+Object.values(p.palette).map(function(color){return '<i style="background:'+color+'"></i>';}).join('')+'</div></div><div class="template-actions"><button class="btn" type="button" data-template-preview="'+k+'">Preview</button><button class="btn btn--primary" type="button" data-template-use="'+k+'">Use template</button></div></div></article>';
    }).join('')+'</div></div></main>';
    $('#templateBack').onclick=function(){go('start');};
    $('.template-grid').onclick=function(e){
      var b=e.target.closest('[data-template-use],[data-template-preview]');if(!b)return;
      var k=b.dataset.templateUse||b.dataset.templatePreview;if(keys.indexOf(k)<0)return;
      if(b.dataset.templateUse)return openTemplate(k);
      var d=extensionDialog(NS.PRESET_META[k].name+' preview','<div class="template-full-preview">'+NS.renderSite(NS.compose(templateAnswers(k)),'home',{})+'</div><button class="btn btn--primary" type="button" data-template-confirm>Use template</button>');
      d.node.querySelector('[data-template-confirm]').onclick=function(){d.close();openTemplate(k);};
    };
  }
  function startVisual(){
    store.session=null;S.visualGuide={step:0};S.templateMode=true;S.setupFlow=null;S.pending=null;S.ask=null;S.busy=false;S.publication=null;S.publishedSnapshot=null;S.msgs=[];
    S.lastGuideStep=0;
    S.answers=templateAnswers(Object.keys(NS.PRESET_META)[0]);
    var agent=NS.DIRECTORY.find(function(a){return a.name===NS.AGENT.name;}) || NS.AGENT;
    var profile=Object.assign({}, NS.AGENT, {email:agent.email,photoUrl:agent.photoUrl,mlsId:agent.mlsId,source:'directory'});
    store.load(NS.compose(S.answers,{profile:profile,brokerage:NS.BROKERAGE,listingSource:sourceFor('own',profile) || sourceFor('brokerage',profile)}));
    S.rv={page:'home',device:'desktop',selected:null,pop:null,collapsed:false,chatOpen:false,touched:true,refining:null,prop:0,gen:false};
    go('review'); persistChat();
  }
  function changeGuideStep(i, fromReview){
    if(!S.visualGuide || i<0 || i>4)return;
    var previous=S.visualGuide.step;
    S.visualGuide.fromReview=!!fromReview;
    S.visualGuide.step=i;
    S.rv.pop=null;
    placeOverlay(); visualGuide(); renderBar();
    if(i>previous && motionEnabled())$('.guide-timeline .is-current',bar).classList.add('just-advanced');
    var body=$('.visual-guide-body');
    if(body)body.scrollTop=0;
    if(i===4)revealReview($('#visualReview'));
    togglePicker(false);
    persistChat();
  }
  function scaleTemplates() {
    app.querySelectorAll('.guide-template-preview').forEach(function(tile){
      tile.style.setProperty('--tile-scale',String(tile.clientWidth/1000));
    });
  }
  function customPanel(group,site){
    var fields=NS.designFields(site.meta.stylePreset)[group];
    return '<details class="custom-panel" data-group="'+group+'"><summary>Customize '+group+'</summary>'+
      fields.map(function(f){
        var raw=f[0]==='accent'?(NS.accents[site.settings.accent]||site.settings.accent):(site.settings[group]||{})[f[0]];
        var value=NS.designValue(f,raw);
        if(value===null)value=f[2];
        var attr=' data-custom="'+f[0]+'"';
        var control=Array.isArray(f[3])?'<select'+attr+'>'+f[3].map(function(x){
          return '<option'+(value===x?' selected':'')+'>'+esc(x)+'</option>';
        }).join('')+'</select>':f[3]==='color'?'<input type="color"'+attr+' value="'+esc(value)+'">':
          '<input type="number"'+attr+' min="'+f[3]+'" max="'+f[4]+'" value="'+value+'"><small>px</small>';
        return '<label><span>'+f[1]+'</span>'+control+'</label>';
      }).join('')+'<button type="button" class="linkbtn" data-reset-design>Reset to default</button></details>';
  }
  function visualGuide(){
    var g=S.visualGuide, c=$('#ctx');if(!g||!c)return;
    var previous=$('.custom-panel',c);
    var keepOpen=previous && previous.open && previous.dataset.group===['layout','styles'][g.step];
    var oldScroll=keepOpen?$('.visual-guide-body',c).scrollTop:0;
    var names=['Template','Brand','Pages','Profile','Review'], site=store.site;
    var body='';
    if(g.step===0){
      body='<p class="muted">Choose a starting point for your website.</p><div class="visual-guide-options">'+Object.keys(NS.PRESET_META).map(function(k){return '<button type="button" class="cms-theme guide-template" data-guide-preset="'+esc(k)+'" aria-pressed="'+((site.settings.layoutPreset||site.meta.stylePreset)===k)+'"><span class="guide-template-preview" inert aria-hidden="true"><span></span></span><strong>'+esc(NS.PRESET_META[k].name)+'</strong></button>';}).join('')+'</div>';
      body+=customPanel('layout',site);
    }else if(g.step===1){
      body='<p class="muted">Choose a palette and font pairing.</p><div class="visual-guide-options">'+Object.keys(NS.PRESET_META).map(function(k){var t=NS.PRESET_DATA[k];return '<button type="button" class="cms-theme guide-brand" data-guide-preset="'+esc(k)+'" aria-pressed="'+(site.meta.stylePreset===k)+'"><span class="guide-font" style="font-family:'+esc(t.heading.font)+'">Aa</span><strong>'+esc(t.heading.font)+'</strong><small>'+esc(t.paragraph.font)+'</small><span class="cms-swatches">'+Object.values(t.palette).map(function(color){return '<i style="background:'+color+'"></i>';}).join('')+'</span></button>';}).join('')+'</div>';
      body+=customPanel('styles',site);
    }else if(g.step===2){
      body='<p class="muted">Choose which links appear in your website menu.</p>' +
        '<div class="guide-pages" role="group" aria-label="Navigation pages">' + site.navigation.map(function(n,i){
          var locked = n.page === 'home', checked = locked || n.visible !== false;
          return '<label class="visual-guide-row' + (locked ? ' is-required' : checked ? ' is-selected' : '') + '">' +
            '<input type="checkbox" data-guide-nav="'+i+'" '+(checked?'checked ':'')+(locked?'disabled':'')+'>' +
            '<span class="page-check">'+I('check')+'</span><span>'+esc(n.label)+'</span>' +
            (locked ? '<small>Required</small>' : '') + '</label>';
        }).join('') + '</div>';
    }else if(g.step===3){
      body='<p class="muted">Confirm your professional profile.</p>' +
        '<section class="draft-card guide-contact">' + reviewProfileRow(site.profile) + '</section>' +
        '<p class="muted">'+esc(NS.BROKERAGE.name)+' · Demo listings</p>'+sourceChoices(site);
    }else{
      body='<section class="draft-card" id="visualReview">' + reviewMarkup(null) + '</section>';
    }
    var heading = ['Choose your template','Make it yours','Choose your pages','Is this you?'][g.step];
    var back = g.step && !g.fromReview ? '<button class="btn" data-guide-step="'+(g.step-1)+'">Back</button>' : '';
    var next = g.step === 4 ? '<button class="btn" data-guide-settings>Website settings</button>' :
      '<button class="btn btn--primary" data-guide-step="'+(g.fromReview ? 4 : g.step+1)+'">' +
      (g.fromReview ? 'Return to review' : 'Continue') + '</button>';
    c.innerHTML='<div class="visual-guide"><div class="visual-guide-body'+(g.step===4?' is-review-step':'')+'">' +
      '<small class="guide-kicker">STEP '+(g.step+1)+' OF 5 · '+names[g.step].toUpperCase()+'</small>' +
      (heading ? '<h2>'+heading+'</h2>' : '') + body +
      '</div><div class="visual-guide-actions">'+back+next+'</div></div>';

    if (g.step === 0) {
      c.querySelectorAll('.guide-template').forEach(function(tile){
        var preview=Object.assign({},site,{settings:Object.assign({},site.settings,{layoutPreset:tile.dataset.guidePreset}),meta:Object.assign({},site.meta,{stylePreset:tile.dataset.guidePreset})});
        $('.guide-template-preview>span',tile).innerHTML=NS.renderSite(preview,'home',{});
      });
      scaleTemplates();
    }
    var panel=$('.custom-panel',c), group=panel && panel.dataset.group;
    if(keepOpen){panel.open=true;$('.visual-guide-body',c).scrollTop=oldScroll;}
    function field(el){return NS.designFields(site.meta.stylePreset)[group].find(function(f){return f[0]===el.dataset.custom;});}
    function read(el){return NS.designValue(field(el),el.type==='number'?el.valueAsNumber:el.value);}
    c.oninput=function(e){
      var el=e.target;if(!el.dataset.custom)return;
      var x=read(el), root=$('#siteHost .site');
      if(x!==null && root)root.style.setProperty(field(el)[5],NS.designCSS(field(el),x));
    };
    c.onclick=function(e){
      var b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-reset-design')){
        var reset={};reset[group]={};if(group==='styles')reset.accent='';
        apply({type:'setSettings',values:reset},'Reset '+group);
        $('[data-reset-design]',c).focus({preventScroll:true});return;
      }
      if(b.hasAttribute('data-guide-step')){changeGuideStep(Number(b.dataset.guideStep));return;}
      if(b.dataset.sourceType) {
        var listing=sourceFor(b.dataset.sourceType,site.profile);
        if(listing)apply({type:'setListingSource',source:listing},'Update listing source');
        return;
      }
      if(b.dataset.guidePreset){
        var scroll=$('.visual-guide-body').scrollTop;
        var key=b.dataset.guidePreset;
        var ops=[{type:'setPreset',preset:key}];
        if(g.step===0)ops.push({type:'setSettings',values:{layoutPreset:key}});
        else if(!store.site.settings.layoutPreset)ops.push({type:'setSettings',values:{layoutPreset:site.meta.stylePreset}});
        apply(ops,'Change website style');
        $('.visual-guide-body').scrollTop=scroll;
        $('[data-guide-preset][aria-pressed="true"]',c).focus({preventScroll:true});
        return;
      }
      if(b.hasAttribute('data-guide-settings'))return go('setup');
      if(b.hasAttribute('data-guide-preview'))return openPreview();
      var key=b.dataset.editReview;
      if(key==='agent')return editReviewProfile(b.closest('.draft-card'),null);
      if(key==='photo')return pickPhoto(function(data){
        if(S.visualGuide===g && S.screen==='review')apply({type:'setProfile',values:{photoUrl:data}},'Change profile photo');
      });
      if(key==='domain')return editVisualDomain(b.closest('.draft-card'));
      var destination={template:0,brand:1,pages:2,sources:3}[key];
      if(destination!==undefined)changeGuideStep(destination,true);
    };
    c.onchange=function(e){
      var el=e.target;
      if(el.dataset.custom){
        var name=el.dataset.custom,x=read(el),values={};
        if(x===null){visualGuide();renderPreview();return;}
        if(name==='accent')values.accent=x;
        else {values[group]=Object.assign({},store.site.settings[group]);values[group][name]=x;}
        apply({type:'setSettings',values:values,liveDesign:true},'Customize '+field(el)[1]);
        return;
      }
      if(!e.target.hasAttribute('data-guide-nav') || e.target.disabled)return;
      var index=Number(e.target.dataset.guideNav), scroll=$('.visual-guide-body').scrollTop;
      var items=site.navigation.map(function(n,i){return i===index ? Object.assign({},n,{visible:e.target.checked}) : n;});
      apply({type:'setNavigation',items:items},'Update navigation');
      // The store redraws the panel after a change. Keep keyboard navigation in place.
      $('.visual-guide-body').scrollTop=scroll;
      $('[data-guide-nav="'+index+'"]').focus({preventScroll:true});
    };
  }
  function templateWorkspace(){
    S.templateMode=true;S.setupFlow=null;S.pending=null;S.ask=null;S.busy=false;S.publication=null;S.publishedSnapshot=null;
    S.rv={page:'home',device:'desktop',selected:null,pop:null,collapsed:true,chatOpen:false,refining:null,prop:0,gen:false};
    go('review');persistChat();
  }
  function openTemplate(k){
    if(S.draft&&S.draft.site&&!window.confirm('Replace your saved draft with this template?'))return;
    S.answers=templateAnswers(k);store.load(NS.compose(S.answers));S.msgs=[{r:'a',t:'Your template is ready to customize. The profile and listings are sample data.'}];templateWorkspace();
  }
  function resumeWorkspace(visual) {
    var d = S.draft, session = d.session;
    store.site = d.site; store.past = d.past || []; store.future = d.future || [];
    S.answers = d.site.answers; S.msgs = session.msgs || []; S.setupFlow = session.setup || null;
    S.templateMode = session.mode === 'template';
    S.publishedSnapshot = session.snapshot || null; S.publication = null;
    S.rv = {page:'home',device:'desktop',prop:0};
    S.lastGuideStep = session.guideStep == null ? session.lastGuideStep : session.guideStep;
    switchWorkspace(visual == null ? Number.isInteger(session.guideStep) : visual);
  }
  function switchWorkspace(visual) {
    if (S.busy || (S.publication && S.publication.running) || setupPending()) return;
    if (S.screen==='review' && $('.draft-card form')) { toast('Save or cancel your changes first.'); return; }
    if (S.visualGuide && S.screen === 'review') S.lastGuideStep = S.visualGuide.step;
    S.visualGuide = visual ? {step:Number.isInteger(S.lastGuideStep) ? S.lastGuideStep : 4} : null;
    S.pending = null; S.ask = null; S.returning = true;
    Object.assign(S.rv,{selected:null,pop:null,collapsed:false,chatOpen:!visual,touched:true,refining:null,gen:false});
    if (!visual && !S.msgs.length) S.msgs.push({r:'a',t:'We’re working on the same draft. Try “Change the color to blue”.'});
    if (!visual && !S.msgs.some(function(m){return m.card && m.card.type==='ready';})) S.msgs.push({r:'a',t:'',card:{type:'ready'}});
    go('review'); persistChat();
  }
  function resumeSetup() {
    S.visualGuide=null; S.templateMode=false; S.publication=null; S.publishedSnapshot=null;
    var d = savedSetup(); if (!d) return startAssistant();
    store.session = d.session; store.site = d.site; store.past = d.past || []; store.future = d.future || [];
    S.answers = store.site.answers; S.setupFlow = d.session.setup; S.pending = null; S.ask = null; S.busy = false;
    S.msgs = (d.session.msgs || []).map(function (m) { return { r: m.r, t: m.t, steps: m.steps, note: m.note, img: m.img, card:m.card, task:m.task }; });
    var f = S.setupFlow;
    // Older drafts stored transient summaries and publication tasks as messages.
    S.msgs = S.msgs.filter(function (m) { return !m.task && !(m.card && m.card.type === 'summary'); });
    if (f.step === 'generating') {
      f.step = 'generate-error';
      f.buildError = 'Creation was interrupted. Review your choices and try again.';
    }
    S.rv = { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: !f.generated, refining: null, prop: 0, gen: false };
    if (f.generated) {
      f.step = 'complete'; S.returning = true;
      if (!S.msgs.some(function (m) { return m.card && m.card.type === 'ready'; })) {
        S.msgs.push({r:'a', t:'', card:{type:'ready'}});
      }
      go('review'); persistChat(); return;
    }
    if (isReviewStep(f)) { f.options = []; go('review'); persistChat(); return; }
    go('review');
    say('Welcome back. Let’s continue where you left off.', { sep: true });
    if (f.lastAsk) { var opts = f.options; S.msgs.push({ r: 'a', t: f.lastAsk.t, steps: f.lastAsk.steps, img: f.lastAsk.img, card:f.lastAsk.card }); renderMsgs(); persistChat(); f.options = opts; renderCtx(); return; }
    setupAsk('name', 'What\u2019s your full name, as it appears in the brokerage directory?', [], 'Your first and last name\u2026');
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-start]'); if (!b) return;
    var k = b.getAttribute('data-start');
    if ((k === 'ai' || k === 'template') && $('.start__resume')) {
      var session = S.draft.session;
      if (session.setup && !session.setup.generated) {
        if (k === 'ai') return resumeSetup();
        return confirmRestart('template');
      }
      return resumeWorkspace(k === 'template');
    }
    if (k === 'ai') startAssistant();
    else if (k === 'template') startVisual();
    else if (k === 'resume') savedSetup().session.setup.generated ? resumeWorkspace() : resumeSetup();
    else if (k === 'resume-template') resumeWorkspace();
    else if (k === 'discard') confirmRestart(false);
  });

  /* ── Personalize: guiado, sin chat; cada clic avanza ─────────────── */
  function labelOf(list, k) { var x = list.filter(function (i) { return i[0] === k; })[0]; return x ? x[1] : k; }
  var GOAL_TITLE = { 'buyer-leads': 'Attract more buyers', 'win-listings': 'Win more listings', 'build-brand': 'Build your personal brand' };
  function goalTitle(k) { return GOAL_TITLE[k] || labelOf(NS.GOALS, k); }
  /* Opciones de negocio traducidas a los valores reales de schemas.ts (FOCUS, CLIENTS). */
  var FOCUS_OPTS = [
    { k: 'luxury', icon: 'gem', t: 'Luxury real estate', d: 'High-end and waterfront homes', v: ['luxury', 'waterfront'] },
    { k: 'residential', icon: 'home', t: 'Residential homes', d: 'Families and first-time buyers', v: ['first-time-buyers'] },
    { k: 'condos', icon: 'building', t: 'Condos & investment', d: 'Condos, rentals and investors', v: ['condos', 'investors'] },
    { k: 'developments', icon: 'crane', t: 'New developments', d: 'Pre-construction projects', v: ['pre-construction'] },
    { k: 'team', icon: 'users', t: 'Real estate team', d: 'A team site with several agents', v: ['team'] }
  ];
  var CLIENT_OPTS = [
    { k: 'buyers', icon: 'key', t: 'Buyers', d: 'People looking for a home', v: ['buyers'] },
    { k: 'sellers', icon: 'tag', t: 'Sellers', d: 'Owners ready to sell', v: ['sellers'] },
    { k: 'both', icon: 'swap', t: 'Both', d: 'Buyers and sellers alike', v: ['buyers', 'sellers'] },
    { k: 'international', icon: 'globe', t: 'International clients', d: 'Buyers from abroad', v: ['international', 'buyers'] }
  ];
  var QS = [
    { id: 'market', type: 'market', title: function () { return 'Where do you mainly work?'; }, hint: 'Your name, contact and IDX filters already come from cPanel.', chip: function (a) { return a.mainMarket; } },
    { id: 'focus', type: 'choice', opts: FOCUS_OPTS, key: 'focus', title: function () { return 'What\u2019s your primary focus?'; }, hint: 'Pick the one that best describes your business.', chip: function () { return pickTitle(FOCUS_OPTS, S.pick.focus); } },
    { id: 'clients', type: 'choice', opts: CLIENT_OPTS, key: 'clients', title: function () { return 'Who do you mostly work with?'; }, chip: function () { return pickTitle(CLIENT_OPTS, S.pick.clients); } },
    { id: 'goal', type: 'goal', title: function () { return 'What should your website do first?'; }, hint: 'This decides which sections lead your home page.', chip: function (a) { return goalTitle(a.goal); } },
    { id: 'style', type: 'style', title: function () { return 'How should your brand feel?'; }, hint: 'Each direction sets the look, the layout and the voice of your texts.', chip: function (a) { return NS.PRESET_META[a.style].name + ' style'; } }
  ];
  S.pick = {};
  function pickTitle(opts, k) { var o = opts.filter(function (x) { return x.k === k; })[0]; return o ? o.t : ''; }

  function renderPersonalize() {
    app.innerHTML = '<main class="screen pz" aria-labelledby="qTitle">' +
      '<div class="pz__answers"><div class="pz__chips" id="chips" role="list" aria-label="Your answers"></div><button type="button" class="linkbtn" id="histBtn" aria-expanded="false" aria-controls="history">History</button></div>' +
      '<div class="pz__stage"><div class="q" id="q"></div></div>' +
      '<div class="pz__foot"><span id="pzProg"></span><button type="button" class="linkbtn" id="pzBack">Back</button></div>' +
      '<div class="history" id="history" hidden></div></main>';
    $('#pzBack').addEventListener('click', function () { if (S.q > 0) showQ(S.q - 1); else go('start'); });
    $('#histBtn').addEventListener('click', toggleHistory);
    $('#chips').addEventListener('click', function (e) { var c = e.target.closest('[data-q]'); if (c) showQ(+c.getAttribute('data-q')); });
    var q = $('#q');
    q.addEventListener('click', onQClick);
    q.addEventListener('keydown', onQKey);
    renderChips();
    showQ(S.q, true);
  }
  function renderChips(newId) {
    $('#chips').innerHTML = QS.map(function (q, i) {
      if (!S.answered[q.id]) return '';
      return '<button type="button" role="listitem" class="achip' + (q.id === newId ? ' is-new' : '') + '" data-q="' + i + '" aria-label="Change answer: ' + esc(q.chip(S.answers)) + '">' + esc(q.chip(S.answers)) + '</button>';
    }).join('');
    $('#history').innerHTML = '<h2>Your answers</h2><dl>' + QS.filter(function (q) { return S.answered[q.id]; }).map(function (q) { return '<dt>' + esc(q.title()) + '</dt><dd>' + esc(q.chip(S.answers)) + '</dd>'; }).join('') + '</dl>' + (Object.keys(S.answered).length ? '' : '<p class="muted">No answers yet.</p>');
  }
  function toggleHistory() {
    var h = $('#history'), b = $('#histBtn'), open = h.hidden;
    h.hidden = !open; b.setAttribute('aria-expanded', String(open));
  }
  function radio(attrs, checked, inner, cls) {
    return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + checked + '" tabindex="-1" ' + attrs + '>' + inner + '</button>';
  }
  function showQ(i, first) {
    S.q = i;
    var q = QS[i], a = S.answers, html = '';
    html += '<h1 class="q__title" id="qTitle" tabindex="-1">' + esc(q.title()) + '</h1>' + (q.hint ? '<p class="q__hint">' + esc(q.hint) + '</p>' : '');
    if (q.type === 'market') {
      var other = a.mainMarket && [NS.AGENT.city, 'Miami'].indexOf(a.mainMarket) < 0;
      html += '<div class="opts" role="radiogroup" aria-labelledby="qTitle">' +
        radio('data-val="' + esc(NS.AGENT.city) + '"', a.mainMarket === NS.AGENT.city, esc(NS.AGENT.city) + '<span class="opt__tag">From cPanel</span>', 'opt') +
        radio('data-val="Miami"', a.mainMarket === 'Miami', 'Miami', 'opt') +
        radio('data-other', other, 'Other area\u2026', 'opt') + '</div>' +
        '<div class="other" id="otherBox"' + (other ? '' : ' hidden') + '><label class="sr-only" for="otherInput">Your main area</label><input id="otherInput" type="text" maxlength="60" placeholder="City or area, e.g. Coral Gables" value="' + (other ? esc(a.mainMarket) : '') + '"><button type="button" class="btn btn--primary" data-other-ok>Use this area</button></div>';
    } else if (q.type === 'choice') {
      html += '<div class="choices' + (q.opts.length === 4 ? ' choices--4' : '') + '" role="radiogroup" aria-labelledby="qTitle">' + q.opts.map(function (o) {
        return radio('data-pick="' + o.k + '"', S.pick[q.id] === o.k, '<span class="choice__ico">' + I(o.icon) + '</span><strong>' + esc(o.t) + '</strong><span>' + esc(o.d) + '</span>', 'choice');
      }).join('') + '</div>';
    } else if (q.type === 'tone') {
      var rt = NS.defaultTone(a.focus);
      html += '<div class="opts" role="radiogroup" aria-labelledby="qTitle">' + NS.TONES.map(function (o) {
        return radio('data-val="' + o[0] + '"', a.tone === o[0], esc(o[1]) + (rt === o[0] ? '<span class="opt__tag">Suggested</span>' : ''), 'opt');
      }).join('') + '</div>';
    } else if (q.type === 'goal') {
      var rg = NS.defaultGoal(a.clients);
      html += '<div class="cards" role="radiogroup" aria-labelledby="qTitle">' + NS.GOALS.map(function (g) {
        var visual = {'buyer-leads':['Attract more buyers','Help buyers find their next home.','Search · Featured listings',0], 'win-listings':['Win more listings','Show owners why they should sell with you.','Valuation · Recent sales',6], 'build-brand':['Build your personal brand','Make your expertise the reason clients choose you.','Agent profile · Your story',4]}[g[0]];
        return radio('data-val="' + g[0] + '"', a.goal === g[0], '<span class="gcard__photo"><img alt="" src="' + NS.samplePhoto(visual[3]) + '"></span>' + (rg === g[0] ? '<span class="opt__tag">Suggested</span>' : '') + '<strong>' + visual[0] + '</strong><span>' + visual[1] + '</span><span class="gcard__benefit">' + visual[2] + '</span>', 'gcard');
      }).join('') + '</div>';
    } else if (q.type === 'style') {
      var order = NS.recommendLooks(NS.defaultTone(a.focus), a.focus), scene = NS.SCENE_FOR[S.pick.focus] != null ? NS.SCENE_FOR[S.pick.focus] : 0;
      html += '<p class="brand-context">' + esc('Selected for your ' + (pickTitle(FOCUS_OPTS, S.pick.focus) || 'real estate').toLowerCase() + ' business in ' + a.mainMarket + '.') + '</p>';
      html += '<div class="styles" role="radiogroup" aria-labelledby="qTitle">' + order.map(function (k, idx) {
        var p = NS.PRESET_DATA[k], m = NS.PRESET_META[k], pl = p.palette, dark = p.page.colorScheme === 'darkest';
        var bg = dark ? pl.darkest : pl.lightest, fg = dark ? pl.lightest : pl.darkest;
        return radio('data-val="' + k + '" aria-label="' + esc(m.name) + ' style' + (idx === 0 ? ', recommended' : '') + '"', a.style === k,
          '<span class="scard__pv" style="background:' + bg + ';color:' + fg + '"><span class="scard__aa" style="font-family:\'' + p.heading.font + '\';font-weight:' + p.heading.weight + '">Find your next home.</span><span class="scard__line" style="font-family:\'' + p.label.font + '\'">' + esc(m.name) + ' homes</span>' +
          '<span class="scard__btn" style="font-family:\'' + p.label.font + '\';border-radius:' + p.button.radius + 'px;' + (p.button.fill === 'outline' ? 'border:1px solid ' + pl.accent + ';color:' + pl.accent : 'background:' + pl.accent + ';color:' + pl.lightest) + '">Contact</span></span>' +
          '<span class="scard__photo" data-preset="' + k + '"><img alt="" src="' + NS.samplePhoto(scene) + '"></span>' + '<span class="scard__sw" aria-hidden="true">' + ['darkest', 'dark', 'accent', 'light', 'lightest'].map(function (c) { return '<i style="background:' + pl[c] + '"></i>'; }).join('') + '</span>' +
          '<span class="scard__meta"><strong>' + esc(m.name) + (idx === 0 ? '<span class="opt__tag">Recommended</span>' : '') + '</strong><span>' + ({bahia:'Editorial \u00b7 professional voice',nocturno:'Gallery \u00b7 luxury voice',palma:'Classic \u00b7 warm voice',skyline:'Studio \u00b7 bold, modern voice'})[k] + '</span></span>', 'scard');
      }).join('') + '</div><p class="brand-context brand-context--foot">Your website can evolve with you. Change its look anytime with Ask AI.</p>';
    }
    var box = $('#q'); box.innerHTML = html;
    box.classList.remove('is-entering'); void box.offsetWidth; box.classList.add('is-entering');
    var group = box.querySelector('[role=radiogroup]');
    if (group) { var r = group.querySelector('[aria-checked=true]') || group.querySelector('[role=radio]'); r.tabIndex = 0; }
    $('#pzProg').textContent = 'Question ' + (i + 1) + ' of ' + QS.length;
    $('#pzBack').textContent = i === 0 ? 'Back to start' : 'Back';
    if (!first || !mobile()) $('#qTitle').focus({ preventScroll: true });
  }
  function onQKey(e) {
    var r = e.target.closest('[role=radio]');
    if (r && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key) >= 0) {
      e.preventDefault();
      var all = [].slice.call(r.parentNode.querySelectorAll('[role=radio]')), i = all.indexOf(r);
      var n = all[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length];
      all.forEach(function (x) { x.tabIndex = x === n ? 0 : -1; }); n.focus();
    }
    if (e.target.id === 'otherInput' && e.key === 'Enter') { e.preventDefault(); useOther(); }
  }
  function useOther() {
    var v = $('#otherInput').value.trim();
    if (v.length < 2) { $('#otherInput').focus(); announce('Type a city or area.'); return; }
    commit(QS[S.q], v.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).slice(0, 60));
  }
  function onQClick(e) {
    var q = QS[S.q], t;
    if (e.target.closest('[data-other]')) {
      $('#otherBox').hidden = false;
      $('#q').querySelectorAll('[role=radio]').forEach(function (b) { b.setAttribute('aria-checked', String(b.hasAttribute('data-other'))); });
      $('#otherInput').focus(); return;
    }
    if (e.target.closest('[data-other-ok]')) return useOther();
    if ((t = e.target.closest('[data-pick]'))) { var k = t.getAttribute('data-pick'); S.pick[q.id] = k; return commit(q, q.opts.filter(function (o) { return o.k === k; })[0].v); }
    if ((t = e.target.closest('[data-val]'))) return commit(q, t.getAttribute('data-val'));
  }
  var KEY = { market: 'mainMarket', focus: 'focus', clients: 'clients', goal: 'goal', style: 'style' };
  function commit(q, val) {
    S.answers[KEY[q.id]] = Array.isArray(val) ? val.slice() : val;
    S.answered[q.id] = true;
    if (q.id === 'focus') S.answers.focusKey = S.pick.focus;
    if (q.id === 'clients') S.answers.clientsKey = S.pick.clients;
    if (q.id === 'style') { S.answers.tone = NS.STYLE_TONE[val] || NS.defaultTone(S.answers.focus); S.answers.why = ''; go('preparing'); return; }
    renderChips(q.id);
    var next = -1;
    for (var i = 0; i < QS.length; i++) if (!S.answered[QS[i].id]) { next = i; break; }
    if (next < 0) next = QS.length - 1;
    showQ(next);
    announce(QS[next].title());
  }

  /* ── Preparing (pantalla independiente) ───────────────────────────── */
  var PHASES = [
    ['Building your pages', 'Home, About and Contact \u00b7 header and footer', 1300],
    ['Filling your details from cPanel', 'Name, contact, office and social links', 1000],
    ['Writing your texts', '', 1700],
    ['Adding system pages', 'Search, Exclusive Listings and Sold Properties', 900],
    ['Connecting your IDX search', 'Main filter from cPanel', 900]
  ];
  function ck() { return '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="10.5"/><circle class="arc" cx="12" cy="12" r="10.5"/><circle class="fill" cx="12" cy="12" r="12"/><path d="M7.5 12.3l3 3 6-6.3"/></svg>'; }
  function renderPreparing() {
    var site = NS.compose(S.answers);
    store.load(site);
    S.rv = { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: false, refining: null, prop: 0 }; S.pending = null; S.returning = false;
    var pagesTxt = 'Home, About and Contact \u00b7 header and footer';
    app.innerHTML = '<main class="screen prep"><div class="prep__in" role="status" aria-live="polite">' +
      '<h1 id="prepTitle">Bringing your real estate business online</h1><p class="muted" style="margin:0">' + esc(NS.AGENT.firstName) + ', we’re preparing your first version. ' + esc(goalTitle(S.answers.goal)) + ' \u00b7 ' + esc(NS.PRESET_META[S.answers.style].name) + ' style.</p>' +
      '<ol class="phases">' + PHASES.map(function (p, i) { return '<li class="phase" id="ph' + i + '">' + ck() + '<div><strong>' + p[0] + '</strong>' + (i === 0 ? '<small>' + pagesTxt + '</small>' : p[1] ? '<small>' + p[1] + '</small>' : '') + '</div></li>'; }).join('') + '</ol>' +
      '</div></main>';
    var total = PHASES.reduce(function (s, p) { return s + p[2]; }, 0), acc = 0, i = 0;
    var writing = '';
    function stepPhase() {
      if (S.screen !== 'preparing') return;
      if (i > 0) $('#ph' + (i - 1)).className = 'phase is-done';
      if (i === PHASES.length) {
        $('#prepTitle').textContent = 'Your website is ready to make your own'; announce('Your website is ready to make your own');
        setTimeout(function () { if (S.screen === 'preparing') { seedChat(); go('review'); } }, 900);
        return;
      }
      var el = $('#ph' + i); el.className = 'phase is-active';
      if (i === 2) { writing = 'Home, About, Contact'; el.querySelector('div').insertAdjacentHTML('beforeend', '<small>' + writing + '</small>'); }
      acc += PHASES[i][2];
      setTimeout(stepPhase, PHASES[i][2]); i++;
    }
    setTimeout(stepPhase, 300);
  }

  /* ── Review ───────────────────────────────────────────────────────── */
  function seedChat() {
    var site = store.site, om = site.meta.omitted.filter(function (v, k, a) { return a.indexOf(v) === k; });
    S.msgs = [{ r: 'a', t: 'Here\u2019s your first version, built to ' + goalTitle(site.meta.recipe).toLowerCase() + ' in ' + site.answers.mainMarket + ' with the ' + NS.PRESET_META[site.meta.stylePreset].name + ' style.' }];
    if (om.length) S.msgs.push({ r: 'a', t: 'I left out ' + om.join(' and ') + (om.length > 1 ? ' because I don\u2019t have yours yet' : ' because I don\u2019t have yours yet') + '. Send them to me anytime and I\u2019ll add them.' });
    S.msgs.push({ r: 'a', t: 'Tell me what you want to achieve, like reaching international buyers or promoting a new listing, and I\u2019ll build it into your site.' });
  }
  function MI(k) { return window.CMSIcons[k] || ""; }
  function pageList() {
    return store.site.pages.map(function (p) { return [p.kind, p.title, p.system]; }).concat(S.rv.page === 'property' ? [['property', 'Property detail', true]] : []);
  }
  function renderReview() {
    app.innerHTML = '<main class="screen rv' + (S.rv.collapsed ? ' is-collapsed' : '') + '" id="rv">' +
      '<aside class="as" id="aiPanel" aria-label="Ask AI"><div class="as__head"><span class="idx-ai-mark" id="aiDot" aria-hidden="true">' + I('sparkles') + '</span><h2>Ask AI</h2><button type="button" class="btn btn--ghost btn--icon" id="asToggle" aria-controls="journeyProgress msgs ctx rvComposer" aria-expanded="true" aria-label="Minimize chat" title="Minimize chat"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg></button></div>' +
      '<div id="journeyProgress" class="journey-progress" hidden></div><div class="as__msgs" id="msgs" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div><div class="as__ctx" id="ctx"></div>' +
      '<div class="as__composer"><div class="composer" id="rvComposer"><label class="sr-only" for="rvInput">Message the website assistant</label><textarea id="rvInput" rows="1" maxlength="500" placeholder="Tell me what to change"></textarea><button type="button" class="btn btn--icon" id="rvSend" aria-label="Send" data-ai-control>' + I('send') + '</button></div></div>' +
      '<div class="edit-dock" id="editDock" hidden></div></aside>' +
      '<button type="button" id="chatReturn" aria-controls="aiPanel" hidden>'+I('sparkles')+'Ask AI</button>' +
      '<section class="pv" aria-label="Site preview"><div class="pv__bar"><div class="page-nav"><button type="button" id="pageToggle" class="page-toggle" aria-expanded="false" aria-controls="pagePicker"><span id="pageAction"></span><strong id="pageCurrent"></strong><span aria-hidden="true">' + MI("expand_more") + '</span></button><div id="pagePicker" class="page-picker" role="dialog" aria-label="Your website pages" hidden></div></div>' +
      '<div class="seg dev-seg" role="group" aria-label="Preview device">' + ['desktop', 'tablet', 'mobile'].map(function (d) { return '<button type="button" data-dev="' + d + '" aria-pressed="' + (S.rv.device === d) + '" aria-label="' + d + ' preview">' + I(d) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pv__scroll" id="pvScroll"><div class="frame" id="frame" data-device="' + S.rv.device + '"><div id="siteHost"></div><div id="ov"></div></div></div></section></main>';
    if(S.visualGuide){$('#rv').classList.add('is-visual-guide');$('#aiPanel').setAttribute('aria-label','Visual setup');$('#aiPanel .as__head h2').textContent='Website setup';$('#aiDot').innerHTML=MI('layers');$('#asToggle').hidden=true;}
    var inp = $('#rvInput');
    inp.addEventListener('pointerdown', foldJourney);
    inp.addEventListener('input', function () {
      var log = $('#msgs'), pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 12;
      foldJourney();
      autoGrow(inp);
      syncSend();
      if (pinned) log.scrollTop = log.scrollHeight;
    });
    $('#chatReturn').onclick=function(){ animateChat(true); };
    if(S.visualGuide) $('#asToggle').insertAdjacentHTML('beforebegin','<button type="button" class="btn" data-switch-mode>'+I('sparkles')+'Ask AI</button>');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); sendChat(inp.value); } });
    $('#rvSend').addEventListener('click', function () { sendChat(inp.value); });
    if (tablet() && !S.visualGuide && !S.rv.touched && !setupPending()) { S.rv.collapsed = true; $('#rv').classList.add('is-collapsed'); }
    if (S.rv.chatOpen && !S.visualGuide) $('#rv').classList.add('is-chat-open');
    inp.addEventListener('focus', function () { if (mobile() && !S.rv.chatOpen) { S.rv.chatOpen = true; $('#rv').classList.add('is-chat-open'); syncAIButton(); } });
    $('#asToggle').addEventListener('click', function () {
      S.rv.touched = true;
      animateChat(false);
    });
    syncAIButton();
    $('#pageToggle').addEventListener('click', function () { togglePicker($('#pagePicker').hidden); });
    $('#pagePicker').addEventListener('click', function (e) {
      var t = e.target.closest('[data-page]'), section = e.target.closest('[data-nav-section]');
      var action=e.target.closest('[data-nav-action]');
      if(action && setupPending())return;
      if(action){ var id=action.dataset.navId, a=action.dataset.navAction; if(a==='hide'){ var hs=NS.findSection(store.site,id), hl=hs?NS.roleLabel(hs.section.role):'Section'; if(S.rv.selected===id){S.rv.selected=null;S.rv.pop=null;} if(apply({type:'setHidden',section:id,hidden:true},'Hide '+hl)) toast(hl+' hidden.', true); } else apply({type:'moveSection',section:id,delta:a==='up'?-1:1},'Move section'); renderPicker(); return; }
      if (t) { setPage(t.dataset.page); pickerLevel = 'sections'; renderPicker(); }
      else if (e.target.closest('[data-picker-back]')) { pickerLevel = 'pages'; renderPicker(); }
      else if (section) {
        var sid = section.dataset.navSection, edit = section.dataset.navEdit;
        togglePicker(false);
        if (setupPending()) {
          var el = document.getElementById('siteHost').querySelector('[data-sid="'+sid+'"]');
          if(el)el.scrollIntoView({block:'start'});
          return;
        }
        select(sid, null, true);
        if (edit || S.visualGuide) { var tool = edit ? $('#ov [data-tool="'+edit+'"]') : $('#ov [data-tool]'); if (tool) tool.click(); }
        else $('#pageToggle').focus({preventScroll:true});
      } else if (e.target.closest('[data-picker-close]')) togglePicker(false, true);
    });
    $('#pagePicker').addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); togglePicker(false, true); } });
    document.querySelector('.dev-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-dev]'); if (!b) return;
      S.rv.device = b.getAttribute('data-dev');
      this.querySelectorAll('[data-dev]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#frame').setAttribute('data-device', S.rv.device);
      setTimeout(placeOverlay, 380);
    });
    $('#siteHost').addEventListener('click', onSiteClick);
    $('#pvScroll').addEventListener('scroll',pinSectionTools,{passive:true});
    ['#ov', '#editDock'].forEach(function (sel) {
      $(sel).addEventListener('click', onOverlayClick);
      $(sel).addEventListener('input', editorChanged);
      $(sel).addEventListener('change', editorChanged);
      $(sel).addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closePop(true); } });
    });
    renderMsgs(); renderTabs(); renderPreview(); renderCtx(); syncSend();
  }
  function setPage(p) {
    if (S.rv.page === p) return;
    S.rv.page = p; S.rv.selected = null; S.rv.pop = null;
    renderTabs(); renderPreview(); renderCtx();
    $('#siteHost').classList.remove('page-arrival'); void $('#siteHost').offsetWidth; $('#siteHost').classList.add('page-arrival');
    $('#pvScroll').scrollTop = 0; if (mobile()) window.scrollTo(0, 0);
  }
  var pickerLevel = 'sections';
  function renderPicker(passive) {
    var picker = $('#pagePicker'), page = store.site.pages.find(function(p){return p.kind===S.rv.page;});
    var title = page ? page.title : 'Property detail';
    var close = '<button type="button" class="nav-close" data-picker-close aria-label="Close navigator">'+MI('close')+'</button>';
    var html = '<div class="customize-header native-nav-head">'+(pickerLevel==='sections'?'<button type="button" data-picker-back class="button-outline nav-back">'+MI('chevron_left')+'<span>All pages</span></button>':'<strong>All Pages</strong>')+close+'</div>';
    if (pickerLevel==='pages') {
      html += '<div class="native-nav-list native-pages">'+pageList().map(function(p){return '<div class="native-page-tile"><div class="native-page-preview" aria-hidden="true" inert><div class="native-page-canvas">'+NS.renderSite(store.site,p[0],{})+'</div></div><button type="button" class="native-page" data-page="'+esc(p[0])+'" aria-current="'+(p[0]===S.rv.page?'page':'false')+'"><span>'+esc(p[1])+'</span>'+MI(p[0]===S.rv.page?'check':'chevron_right')+'</button></div>';}).join('')+'</div>';
    } else {
      html += '<div class="customize-info native-nav-title"><span class="customize-info-title"><small>'+(setupPending()?'Preview · Edit after setup':'Edit sections')+'</small><div class="customize-info-header"><strong>'+esc(title)+'</strong></div></span></div><div class="native-nav-list">';
      var sections = [{id:'__header',role:'navigation'}].concat(page?page.sections.filter(function(s){return !s.hidden;}):[]);
      html += sections.map(function(sec,i){
        var label=sec.id==='__header'?'Header':NS.roleLabel(sec.role), selected=sec.id===S.rv.selected;
        var node=$('#siteHost [data-sid="'+sec.id+'"]'), bg=node?node.querySelector('img'):null;
        var tools=NS.toolbarFor(sec), match=tools.match(/data-tool="([^"]+)"/), edit=match?match[1]:'';
        var visual=false, movable=i>1&&page&&!page.system, hideable=movable&&['page-header','contact-form'].indexOf(sec.role)<0;
        var id=esc(sec.id), pos=page?page.sections.indexOf(sec):-1, canUp=pos>0&&!(page.kind==='home'&&(pos===1||/^(hero|hero-agent)$/.test(page.sections[pos-1].role))), canDown=pos>=0&&pos<page.sections.length-1;
        return '<div class="native-section'+(selected?' selected':'')+(visual?' visual':'')+'" data-card-id="'+id+'">'+(visual?'<div class="ln-sec-background"><img alt="" src="'+esc(bg.getAttribute('src'))+'"><div class="ln-sec-background-overlay"></div></div>':'')+'<div class="imgContainer"><div class="actions">'+'<button type="button" class="native-section-main label" data-nav-section="'+id+'" aria-pressed="'+selected+'">'+esc(label)+'</button><div class="buttons">'+(edit?'<button type="button" class="native-section-edit" data-nav-section="'+id+'" data-nav-edit="'+edit+'" aria-label="Edit '+esc(label)+'">'+MI('edit')+'</button>':'')+'<button type="button" data-nav-action="hide" data-nav-id="'+id+'" aria-label="Hide '+esc(label)+'" title="Hide" '+(hideable?'':'disabled')+'>'+I('hide')+'</button></div></div></div>'+(movable?'<div class="moveSection"><button type="button" data-nav-action="up" data-nav-id="'+id+'" aria-label="Move up" '+(!canUp?'disabled':'')+'>'+MI('expand_less')+'</button><button type="button" data-nav-action="down" data-nav-id="'+id+'" aria-label="Move down" '+(!canDown?'disabled':'')+'>'+MI('expand_more')+'</button></div>':'')+'</div>';
      }).join('')+'</div>';
    }
    picker.innerHTML=html;
    if (setupPending()) picker.querySelectorAll('[data-nav-edit],[data-nav-action]').forEach(function(control){control.hidden=true;});
    picker.querySelectorAll('.native-page-preview').forEach(function(preview){
      preview.querySelectorAll('[id],[data-sid]').forEach(function(n){n.removeAttribute('id');n.removeAttribute('data-sid');});
      preview.firstElementChild.style.transform='scale('+(preview.clientWidth/1100)+')';
    });
    if (!passive) (picker.querySelector('[aria-current="page"], [aria-pressed="true"]')||picker.querySelector('button')).focus({preventScroll:true});
  }
  function togglePicker(open, focus) {
    var picker=$('#pagePicker'), trigger=$('#pageToggle'); if(!picker)return;
    picker.hidden=!open; trigger.setAttribute('aria-expanded',String(open));
    if(open){pickerLevel='sections';renderPicker();}else{picker.innerHTML='';if(focus)trigger.focus({preventScroll:true});}
  }
  function renderTabs() {
    var pending = setupPending(), p = pageList().find(function(p){return p[0]===S.rv.page;});
    $('#pageCurrent').textContent = p ? p[1] : 'Home';
    $('#pageAction').textContent=pending?'Preview pages':'Edit pages';
    $('#pageToggle').title=pending?'Browse your website pages':'Choose a page and edit its sections';

    $('#pageToggle').disabled = !!(F() && F().step === 'generating');
  }
  document.addEventListener('pointerdown',function(e){var p=$('#pagePicker');if(p&&!p.hidden&&!e.target.closest('.page-nav,.guide-pages'))togglePicker(false);});
  function curSection() {
    if (!S.rv.selected) return null;
    if (S.rv.selected === '__header') return { id: '__header', role: 'navigation', content: {}, styles: {} };
    var f = NS.findSection(store.site, S.rv.selected); if (!f) return null;
    var s = Object.assign({}, f.section); s.system = f.page.system; return s;
  }
  function renderPreview() {
    var host = $('#siteHost'); if (!host) return;
    if (setupPending()) { host.innerHTML = NS.renderSite(store.site, S.rv.page, {prop:S.rv.prop}); var frame=$('#frame'); if(frame) frame.classList.toggle('ai-building', S.busy); return; }
    host.innerHTML = NS.renderSite(store.site, S.rv.page, { selected: S.rv.selected, refining: S.rv.refining, prop: S.rv.prop });
    var hdr = host.querySelector('.s-hdr'); if (hdr && S.rv.selected === '__header') hdr.classList.add('is-selected');
    if (S.changed) {
      (S.changed.sids || [S.changed.sid]).forEach(function (sid) {
        var sec = host.querySelector('[data-sid="' + sid + '"]');
        if (sec) { sec.classList.add('is-updated'); (S.changed.fields || []).forEach(function (f) { sec.querySelectorAll('[data-field="' + f + '"]').forEach(function (n) { n.classList.add('chg'); }); }); }
      });
      S.changed = null;
    }
    placeOverlay();
  }
  function pinSectionTools(){
    var tb=$('#ov .tbar');if(!tb || !S.rv.pop)return;
    var frame=$('#frame').getBoundingClientRect(), viewport=$('#pvScroll').getBoundingClientRect();
    var lower=Math.max(viewport.top,0)+8;
    var upper=Math.min(viewport.bottom,innerHeight,mobile()?$('#editDock').getBoundingClientRect().top:innerHeight)-tb.offsetHeight-8;
    tb.style.top=Math.max(0,Math.min(upper-frame.top,Math.max(lower-frame.top,Number(tb.dataset.origin))))+'px';
  }
  function placeOverlay() {
    var ov = $('#ov'); if (!ov) return;
    var sec = curSection();
    if (!sec) { ov.innerHTML = ''; renderDock(null); return; }
    var el = $('#siteHost [data-sid="' + sec.id + '"]');
    if (!el) { ov.innerHTML = ''; renderDock(null); return; }
    var dock = $('#editDock'), focusSel = null;
    if (dock && dock.contains(document.activeElement)) focusSel = selectorOf(document.activeElement);
    var top = el.offsetTop, fw = $('#frame').clientWidth;
    ov.innerHTML = '<span class="seclabel" style="top:' + top + 'px;left:0">' + esc(NS.roleLabel(sec.role)) + '</span>' +
      '<div class="tbar" role="toolbar" aria-label="' + esc(NS.roleLabel(sec.role)) + ' tools" style="top:' + (top + 10) + 'px">' + NS.toolbarFor(sec) + '</div>';
    renderDock(sec, focusSel);
    var tb = ov.querySelector('.tbar');
    var left = Math.max(8, fw - tb.offsetWidth - 10);
    tb.style.left = left + 'px';
    tb.dataset.origin=top+10;
    pinSectionTools();
    if (S.rv.pop) { var pb = tb.querySelector('[data-tool="' + S.rv.pop + '"]'); if (pb) pb.setAttribute('aria-expanded', 'true'); }
  }
  // Keep a section's edits out of the shared draft until Save.
  var editor = null;
  function renderDock(sec, focusSel) {
    var dock = $('#editDock'); if (!dock) return;
    if (!sec || !S.rv.pop) {
      editor = null;
      if (!dock.hidden) {
        dock.hidden = true; dock.innerHTML = ''; $('#rv').classList.remove('is-editing');
        var sc = $('#pvScroll'); if (sc) sc.style.paddingBottom = '';
      }
      return;
    }
    if (editor && editor.dock === dock && editor.id === sec.id && editor.kind === S.rv.pop && editor.base === store.site) return;
    if(S.rv.collapsed){
      S.rv.collapsed=false;
      $('#rv').classList.remove('is-collapsed');
      syncAIButton();
    }
    var opening = dock.hidden;
    var controls = S.rv.pop==='refine' ? '' :
      '<footer class="editor-actions"><button class="btn" type="button" data-cancel-edit>Cancel</button>'+
      '<button class="btn btn--primary" type="button" data-save-edit disabled>Save changes</button></footer>';
    dock.innerHTML = '<div class="pop pop--dock" role="dialog" aria-label="' + esc(NS.roleLabel(sec.role)) + ' ' + esc(S.rv.pop) + ' panel"><div class="editor-fields">' + NS.popoverFor(S.rv.pop, sec, store.site) + '</div>'+controls+'</div>';
    dock.hidden = false; $('#rv').classList.add('is-editing');
    editor = {dock:dock,id:sec.id,kind:S.rv.pop,base:store.site,label:'Edit '+NS.roleLabel(sec.role)};
    editor.initial = readEditor(dock);
    dock.scrollTop=0;
    if (focusSel) { var f = $(focusSel); if (f) f.focus({ preventScroll: true }); }
    if (opening && innerWidth <= 760) keepAboveDock(sec.id);
  }

  function readEditor(dock) {
    var state={fields:{},options:{},links:[]};
    dock.querySelectorAll('[data-f],[data-num],[data-chk]').forEach(function(el){
      var name=el.dataset.f || el.dataset.num || el.dataset.chk;
      state.fields[name]=el.type==='checkbox'?el.checked:el.value;
    });
    dock.querySelectorAll('[aria-pressed=true]').forEach(function(el){
      if(el.dataset.seg)state.options[el.dataset.seg]=el.dataset.v;
      if(el.dataset.img)state.options.image=el.dataset.img;
      if(el.dataset.scheme)state.options.scheme=el.dataset.scheme;
    });
    dock.querySelectorAll('.navrow').forEach(function(row){
      state.links.push({index:Number(row.dataset.i),label:$('[data-nlabel]',row).value,visible:$('[data-nvis]',row).checked});
    });
    return state;
  }
  function editorChanged(){
    var save=editor && editor.dock.isConnected && $('[data-save-edit]',editor.dock);
    if(!save)return false;
    var dirty=JSON.stringify(editor.initial)!==JSON.stringify(readEditor(editor.dock));
    save.disabled=!dirty;
    return dirty;
  }
  function saveEditor(){
    if(!editorChanged())return;
    var dock=editor.dock, state=readEditor(dock), ops=[], values={}, style={}, profile={};
    var names={pname:'name',pphone:'phone',pemail:'email',poffice:'office'};
    var fields=dock.querySelectorAll('input,textarea');
    for(var i=0;i<fields.length;i++){
      var input=fields[i];
      if (input.disabled) continue;
      input.setCustomValidity('');
      if((input.hasAttribute('data-nlabel') || editor.kind==='profile' || input.type==='number') && !input.value.trim())
        input.setCustomValidity('Enter a value before saving.');
      if(input.dataset.f==='pemail' && !NS.validField('email',input.value.trim()))input.setCustomValidity('Check the email address.');
      if(!input.reportValidity())return;
    }
    Object.keys(state.fields).forEach(function(k){
      if(state.fields[k]===editor.initial.fields[k])return;
      if(editor.kind==='profile')profile[names[k]]=state.fields[k].trim();
      else values[k]=$('[data-num="'+k+'"]',dock)?Number(state.fields[k]):state.fields[k];
    });
    Object.keys(state.options).forEach(function(k){
      var v=state.options[k]; if(editor.initial.options[k]===v)return;
      if(k==='scheme'||k==='align')style[k]=v;
      else if(k==='image'){var parts=v.split(':');values.image={kind:parts[0],index:Number(parts[1])};}
      else values[k]=(k==='columns'||k==='termYears')?Number(v):v;
    });
    if(profile.name){
      var parts=profile.name.split(/\s+/);profile.firstName=parts.shift();profile.lastName=parts.join(' ');
    }
    if(Object.keys(profile).length)ops.push({type:'setProfile',values:profile});
    if(Object.keys(style).length)ops.push({type:'setStyle',section:editor.id,values:style});
    if(Object.keys(values).length)ops.push({type:editor.kind==='listings'?'setListings':'setContent',section:editor.id,values:values});
    if(state.links.length)ops.push({type:'setNavigation',items:state.links.map(function(link){
      return Object.assign({},store.site.navigation[link.index],{label:link.label.trim(),visible:link.visible});
    })});
    if(!ops.length)return;
    var kind=editor.kind;
    S.rv.pop=null;
    if(!apply(ops,editor.label)){S.rv.pop=kind;return;}
    var tool=$('#ov [data-tool="'+kind+'"]');
    if(tool)tool.focus({preventScroll:true});
    toast('Changes saved to draft.',true);
  }
  function discardPrompt(){
    var d=extensionDialog('Discard changes?', '<p>Your edits haven’t been saved to the draft.</p><div class="dlg__acts"><button type="button" class="btn" data-discard-edit>Discard changes</button><button type="button" class="btn btn--primary" data-ext-close>Keep editing</button></div>');
    $('[data-discard-edit]',d.node).onclick=function(){d.close();closePop(true);};
  }
  document.addEventListener('click',function(e){
    if(!editor || e.target.closest('.scrim') || !editorChanged())return;
    if(e.target.closest('#editDock') && !e.target.closest('[data-close]'))return;
    if(!e.target.closest('button,a,[data-sid],input,textarea,summary'))return;
    e.preventDefault();e.stopPropagation();discardPrompt();
  },true);
  document.addEventListener('keydown',function(e){
    if(!editor || $('.scrim') || !editorChanged())return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();discardPrompt();}
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='z' && !e.target.closest('input,textarea')){e.preventDefault();e.stopPropagation();}
  },true);
  function selectEditorOption(button,selector){
    editor.dock.querySelectorAll(selector).forEach(function(el){el.setAttribute('aria-pressed',String(el===button));});
    editorChanged();
  }
  function moveEditorLink(row,up){
    var adjacent=up?row.previousElementSibling:row.nextElementSibling;
    if(!adjacent)return;
    if(up)adjacent.before(row);else adjacent.after(row);
    row.parentNode.querySelectorAll('.navrow').forEach(function(item){
      $('[data-nup]',item).disabled=!item.previousElementSibling;
      $('[data-ndown]',item).disabled=!item.nextElementSibling;
    });
    $('[data-nlabel]',row).focus({preventScroll:true});editorChanged();
  }
  function watchReviewForm(form){
    var save=$('[type=submit]',form);
    function sync(){
      save.disabled=!Array.from(form.querySelectorAll('input')).some(function(el){return el.value!==el.defaultValue;});
    }
    form.addEventListener('input',sync);form.addEventListener('change',sync);sync();
  }
  function keepAboveDock(sid) {
    var sc = $('#pvScroll'), el = $('#siteHost [data-sid="' + sid + '"]'), dock = $('#editDock'); if (!sc || !el || !dock) return;
    sc.style.paddingBottom = dock.offsetHeight + 'px';
    var own = getComputedStyle(sc).overflowY !== 'visible' && sc.scrollHeight > sc.clientHeight + 1;
    var bar = $('.pv__bar'), top = own ? sc.getBoundingClientRect().top : (bar ? bar.getBoundingClientRect().bottom : 0);
    var t = el.querySelector('h1,h2,h3,.s-logo') || el, free = dock.getBoundingClientRect().top - top, r = t.getBoundingClientRect();
    var delta = r.top - top - Math.max(12, (free - Math.min(r.height, free)) / 2);
    if (own) sc.scrollTop += delta; else window.scrollBy(0, delta);
  }
  function selectorOf(el) {
    var attrs = ['data-f', 'data-seg', 'data-num', 'data-chk', 'data-img', 'data-scheme', 'data-refine', 'data-ins', 'data-nlabel', 'data-nvis'];
    for (var i = 0; i < attrs.length; i++) if (el.hasAttribute(attrs[i])) {
      var v = el.getAttribute(attrs[i]), extra = el.hasAttribute('data-v') ? '[data-v="' + el.getAttribute('data-v') + '"]' : '';
      var row = el.closest('.navrow'); var pre = row ? '.navrow[data-i="' + row.getAttribute('data-i') + '"] ' : '';
      return pre + '[' + attrs[i] + (v ? '="' + v + '"' : '') + ']' + extra;
    }
    return null;
  }
  function select(sid, pop, scroll) {
    S.rv.selected = sid; S.rv.pop = pop || null;
    var host = $('#siteHost');
    host.querySelectorAll('.is-selected').forEach(function (n) { n.classList.remove('is-selected'); });
    var el = host.querySelector('[data-sid="' + sid + '"]'); if (el) el.classList.add('is-selected');
    placeOverlay(); renderCtx();
    if (el && !pop) { var r = el.getBoundingClientRect(), sc = $('#pvScroll').getBoundingClientRect(); if (scroll || r.top < sc.top || r.top > sc.bottom - 80) el.scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' }); }
  }
  function onSiteClick(e) {
    if (setupPending()) return;
    if (handleNavigation(e, store.site, setPage)) return;
    var card = e.target.closest('[data-prop]'), sec = e.target.closest('[data-sid]');
    if (card && sec && sec.getAttribute('data-sid') === S.rv.selected) { S.rv.prop = +card.getAttribute('data-prop'); setPage('property'); return; }
    if (!sec) return;
    var sid = sec.getAttribute('data-sid');
    if (sid === '__prop') return;
    if (sid === S.rv.selected && !S.rv.pop && !S.visualGuide) return;
    var tools = S.visualGuide && NS.toolbarFor({role:sec.dataset.role}).match(/data-tool="([^"]+)"/);
    select(sid,tools ? tools[1] : null);
    announce(NS.roleLabel(sec.getAttribute('data-role')) + ' selected. Tools are above the section.');
    var first = $('#ov .tbar button'); if (first && e.detail === 0) first.focus();
  }
  function closePop(refocus) {
    var k = S.rv.pop; S.rv.pop = null; placeOverlay();
    if (refocus && k) { var b = $('#ov [data-tool="' + k + '"]'); if (b) b.focus(); }
  }
  function apply(ops, label, opts) {
    try { store.apply(ops, label); return true; } catch (err) { toast(err.message); announce(err.message); return false; }
  }
  function syncAIButton() {
    var b=$('#asToggle'); if(!b)return;
    var open=mobile()?S.rv.chatOpen:!S.rv.collapsed;
    $('#chatReturn').hidden=!!S.visualGuide || !!open;
    b.setAttribute('aria-expanded',String(!!open));
  }
  var chatMotion=[];
  function animateChat(open){
    var panel=$('#aiPanel'), pill=$('#chatReturn'), preview=$('#rv .pv');
    chatMotion.forEach(function(a){a.cancel();});chatMotion=[];
    var before=(open?pill:panel).getBoundingClientRect(), old=preview.getBoundingClientRect();
    if(open)focusAI();
    else {
      S.rv.chatOpen=false; S.rv.collapsed=!mobile();
      $('#rv').classList.toggle('is-collapsed',S.rv.collapsed);
      $('#rv').classList.remove('is-chat-open');
      syncAIButton();placeOverlay();pill.focus({preventScroll:true});
    }
    if(!motionEnabled() || !panel.animate)return;
    function play(el,frames,ms,delay){
      chatMotion.push(el.animate(frames,{duration:ms,delay:delay||0,fill:'backwards',easing:'cubic-bezier(.22,.78,.25,1)'}));
    }
    var after=(open?panel:pill).getBoundingClientRect(), next=preview.getBoundingClientRect();
    if(old.width && next.width && old.width!==next.width){
      play(preview,[{transformOrigin:'left center',transform:'translateX('+(old.left-next.left)+'px) scaleX('+old.width/next.width+')'},{transformOrigin:'left center',transform:'none'}],350);
    }
    // An empty layer connects the two shapes without stretching text or duplicating fields.
    var shape=document.createElement('div');
    shape.className='chat-morph';shape.setAttribute('aria-hidden','true');document.body.appendChild(shape);
    function box(r,small){return {top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px',borderRadius:small?'28px':'16px',backgroundColor:small?'#ad3564':'#fff'};}
    play(shape,[box(before,open),box(after,!open)],315);
    var morph=chatMotion[chatMotion.length-1];
    morph.oncancel=morph.onfinish=function(){shape.remove();};
    play(open?panel:pill,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],170,open?195:245);
    if(!open)play($('svg',pill),[{transform:'scale(.7) rotate(-28deg)'},{transform:'scale(1.1) rotate(6deg)'},{transform:'none'}],340,280);
  }
  function focusAI() { togglePicker(false); S.rv.pop = null; S.rv.collapsed = false; S.rv.chatOpen = true; $('#rv').classList.remove('is-collapsed'); $('#rv').classList.add('is-chat-open'); syncAIButton(); placeOverlay(); renderCtx(); $('#rvInput').focus({preventScroll:true}); }
  function onOverlayClick(e) {
    var sec = curSection(); if (!sec) return; var t;
    if ((t = e.target.closest('[data-close]'))) return closePop(true);
    if ((t = e.target.closest('[data-tool]'))) {
      var k = t.getAttribute('data-tool'); S.rv.pop = S.rv.pop === k ? null : k; placeOverlay();
      var p = $('#editDock .pop'); if (p) { var f = p.querySelector('input,textarea,button:not([data-close])'); if (f) f.focus({ preventScroll: true }); }
      return;
    }
    if ((t = e.target.closest('[data-act]'))) {
      var a = t.getAttribute('data-act');
      if (a === 'up' || a === 'down') { if (apply({ type: 'moveSection', section: sec.id, delta: a === 'up' ? -1 : 1 }, 'Move ' + NS.roleLabel(sec.role))) { var nb = $('#ov [data-act="' + a + '"]'); if (nb) nb.focus(); } }
      else if (a === 'hide') { var lbl = NS.roleLabel(sec.role); S.rv.selected = null; S.rv.pop = null; if (apply({ type: 'setHidden', section: sec.id, hidden: true }, 'Hide ' + lbl)) addMsg({ r: 'a', t: 'I hid the ' + lbl + ' section.', undo: true }); }
      return;
    }
    if(e.target.closest('[data-save-edit]'))return saveEditor();
    if(e.target.closest('[data-cancel-edit]'))return closePop(true);
    if((t=e.target.closest('[data-seg]')))return selectEditorOption(t,'[data-seg="'+t.dataset.seg+'"]');
    if((t=e.target.closest('[data-scheme]')))return selectEditorOption(t,'[data-scheme]');
    if((t=e.target.closest('[data-img]')))return selectEditorOption(t,'[data-img]');
    if ((t = e.target.closest('[data-gen]'))) { return simulateImages(sec, t); }
    if ((t = e.target.closest('[data-refine]'))) { var r = t.getAttribute('data-refine'); S.rv.pop = null; placeOverlay(); runRefine(sec.id, r === 'shorter' ? { instruction: 'shorter' } : { tone: r, instruction: r }, refineLabel(r, sec)); return; }
    if ((t = e.target.closest('[data-refine-go]'))) { var ins = $('#editDock [data-ins]').value.trim(); if (!ins) { $('#editDock [data-ins]').focus(); return; } S.rv.pop = null; sendChat(ins); return; }
    var row = e.target.closest('.navrow');
    if (row && (e.target.closest('[data-nup]') || e.target.closest('[data-ndown]'))) {
      moveEditorLink(row,!!e.target.closest('[data-nup]'));
    }
  }
  function refineLabel(r, sec) {
    var l = NS.roleLabel(sec.role).toLowerCase();
    return ({ shorter: 'Make the ' + l + ' shorter', luxury: 'Make the ' + l + ' more luxurious', warm: 'Make the ' + l + ' warmer', bold: 'Make the ' + l + ' bolder', professional: 'Make the ' + l + ' more professional' })[r];
  }
  function simulateImages(sec, btn) {
    btn.disabled = true; S.rv.refining = sec.id; renderPreview(); $('#aiDot').classList.add('is-busy');
    setTimeout(function () {
      S.rv.refining = null; $('#aiDot').classList.remove('is-busy'); renderPreview();
      var out = $('#editDock [data-genout]'); if (!out) return;
      out.innerHTML = [0, 2, 4, 6].map(function (i) { return '<button type="button" data-img="simulated:' + i + '" aria-label="Generated variation ' + (i / 2 + 1) + ' (simulated)"><img alt="" src="' + NS.simulatedPhoto(i) + '"></button>'; }).join('');
      var g = $('#editDock [data-gen]'); if (g) { g.disabled = false; g.lastChild.textContent = 'Generate again'; }
      announce('Four simulated variations ready.');
    }, NS.reducedMotion ? 200 : 1200);
  }

  /* ── Chat del Review ──────────────────────────────────────────────── */
  function profileCardMarkup(c){
    var e=function(v){return esc(v||'Not provided');};
    var photo=c.photo?'<img class="chat-profile-photo" src="'+esc(c.photo)+'" alt="Profile photo">':'<span class="chat-profile-photo chat-profile-initials">'+e((c.name||'').split(' ').map(function(x){return x[0];}).slice(0,2).join(''))+'</span>';
    var row=function(label,value){return '<div class="chat-profile-field"><span>'+label+'</span><strong>'+e(value)+'</strong></div>';};
    return '<div class="chat-profile-head">'+photo+'<div><strong>'+e(c.name)+'</strong><small>'+e(c.broker)+'</small><span class="chat-profile-source">'+e(c.source)+'</span></div></div>'+
      '<div class="chat-profile-body profile-facts">'+row('Email',c.email)+row('Phone',c.phone)+row('MLS agent ID',c.mls)+row('Headshot',c.photo?'On file':'Not provided')+'</div>';
  }
  function renderMsgs() {
    var box = $('#msgs'); if (!box) return;
    var inline = $('#inlineChoices'); if(inline) inline.remove();
    var review = $('#draftReview'); if (review) review.remove();
    var existing = box.querySelectorAll('.msg');
    if (existing.length > S.msgs.length) { box.replaceChildren(); existing = []; }
    var oldUndo = box.querySelector('[data-undo]'); if (oldUndo && existing.length < S.msgs.length) oldUndo.parentNode.remove();
    box.querySelectorAll('.msg__acts[data-plan]').forEach(function (a) { if (!S.pending || S.pending.id !== a.getAttribute('data-plan')) a.remove(); });
    S.msgs.slice(existing.length).forEach(function(m,i){
      var node = document.createElement('div'); node.className = 'msg '+(m.card?'msg--structured ':'')+'msg--'+m.r+(m.fresh?' is-new':'')+(m.sep?' msg--sep':''); node.textContent=m.t;
      if(m.card && m.card.type === 'ready') {
        node.className = 'msg draft-card draft-ready';
        node.innerHTML = readyMarkup();
      } else if(m.card) {
        var card=document.createElement('div');card.className='chat-profile-card';card.innerHTML=profileCardMarkup(m.card);node.appendChild(card);
      }
      if (m.steps && !m.card) { var ol = document.createElement('ol'); ol.className = 'msg__plan'; m.steps.forEach(function (st) { var li = document.createElement('li'); li.textContent = st; ol.appendChild(li); }); node.appendChild(ol); }
      if (m.note) { var nt = document.createElement('p'); nt.className = 'msg__note'; nt.textContent = m.note; node.appendChild(nt); }
      if (m.img) { var im = document.createElement('img'); im.className = 'msg__img'; im.alt = m.r === 'u' ? 'Uploaded photo' : 'Headshot on file'; im.src = m.img; node.appendChild(im); }
      if (m.plan && S.pending && S.pending.id === m.plan) { var pa = document.createElement('div'); pa.className = 'msg__acts'; pa.setAttribute('data-plan', m.plan); pa.innerHTML = '<button type="button" class="linkbtn" data-plan-apply>Apply</button><button type="button" class="linkbtn" data-plan-change>Change something</button>'; pa.querySelector('[data-plan-apply]').addEventListener('click', function () { applyPending(); }); pa.querySelector('[data-plan-change]').addEventListener('click', function () { cancelPending(true); }); node.appendChild(pa); }
      if(m.undo && existing.length+i===S.msgs.length-1){var acts=document.createElement('div');acts.className='msg__acts';acts.innerHTML='<button type="button" class="linkbtn" data-undo>Undo</button>';acts.firstChild.addEventListener('click',doUndo);node.appendChild(acts);}
      box.appendChild(node); m.fresh=false;
    });
    box.scrollTop = box.scrollHeight;
  }
  function persistChat() { store.session = { msgs: S.msgs.slice(-40).map(function (m) { return { r: m.r, t: m.t, steps: m.steps || null, note: m.note || null, img: m.img || null, card:m.card||null, task:m.task || null }; }), setup: S.setupFlow || null, mode: S.templateMode ? 'template' : 'launch',
      guideStep:S.visualGuide ? S.visualGuide.step : null, lastGuideStep:S.lastGuideStep, snapshot:S.publishedSnapshot || null };
    if (!store.save() && !S.storageWarning) { S.storageWarning = true; announce('Draft could not be saved in this tab. Keep this page open.'); } }
  function addMsg(m) { m.fresh = true; S.msgs.push(m); renderMsgs(); persistChat(); }
  function suggestions(sec) {
    var r = sec && sec.role, site = store.site;
    if (S.ask) return S.ask.options;
    if (!sec) return businessSuggestions();
    if (r === 'hero' || r === 'hero-agent') return ['Make it shorter', 'Make it warmer', 'Change the image', 'Center the text'];
    if (r === 'listings') return ['Show as a carousel', 'Show 12 properties', '3 columns', 'Use a grid'];
    if (r === 'navigation') return ['Rename About to Meet ' + site.profile.firstName];
    if (NS.TEXT_FIELDS[r]) return ['Make it shorter', 'More professional', 'Make this section dark'];
    return ['Make this section dark'];
  }
  function renderCtx(entry) {
    var c = $('#ctx'); if (!c) return;
    if(S.visualGuide)return visualGuide();
    $('#aiPanel').classList.toggle('draft-building', !!F() && F().step === 'generating');
    renderJourney();
    if (setupPending()) return renderSetupCtx(c, entry);
    $('#rvInput').readOnly = false;
    var inline = $('#inlineChoices'); if(inline) inline.remove();
    var sec = curSection();
    c.innerHTML = (sec ? '<div class="ctxsel">Editing <b>' + esc(pageName(S.rv.page) + ' · ' + NS.roleLabel(sec.role)) + '</b><button type="button" class="linkbtn" data-desel>Clear</button></div>' : '') +
      '<div class="sugs" aria-label="Suggestions">' + (S.busy || S.pending ? [] : suggestions(sec).slice(0,3)).map(function (s) { var label = typeof s === 'string' ? s : s[0], prompt = typeof s === 'string' ? s : s[1]; return '<button type="button" class="sug ai-lightning" data-prompt="' + esc(prompt) + '">' + esc(label) + '</button>'; }).join('') + '</div>';
    c.onclick = function (e) {
      if (e.target.closest('[data-desel]')) { S.rv.selected = null; S.rv.pop = null; renderPreview(); renderCtx(); return; }
      var b = e.target.closest('.sug'); if (b) sendChat(b.dataset.prompt || b.textContent);
    };
    $('#rvInput').placeholder = S.ask ? S.ask.placeholder : sec ? 'Tell me what to change in ' + NS.roleLabel(sec.role) : 'What do you want your site to do?';
  }
  function syncSend() {
    var inp = $('#rvInput'), send = $('#rvSend'), c = $('#rvComposer'); if (!inp || !send) return;
    var ready = !S.busy && !inp.readOnly && inp.value.trim().length > 0;
    send.disabled = !ready; c.classList.toggle('has-text', ready);
  }
  function thinking(on) {
    var c = $('#rvComposer'); if (c) c.classList.toggle('is-thinking', on);
    var d = $('#aiDot'); if (d) d.classList.toggle('is-busy', on);
    S.busy = on; renderCtx();
    var box = $('#msgs'), status = $('#aiThinking');
    if (on && box && !status) { status = document.createElement('div'); status.id='aiThinking'; status.className='ai-thinking'; status.setAttribute('role','status'); status.innerHTML='<span class="ai-thinking__text">'+esc(S.aiStatus||'Thinking')+'</span>'; box.appendChild(status); box.scrollTop=box.scrollHeight; }
    if (!on && status) status.remove();
    if (!on) S.aiStatus = null;
    syncSend();

  }
  function pageName(k) { return k === 'home' ? 'your home page' : 'the ' + k.charAt(0).toUpperCase() + k.slice(1) + ' page'; }
  function matches(x, role) { return role === 'listings:sold' ? x.role === 'listings' && x.content.source === 'sold' : role === 'listings' ? x.role === 'listings' && x.content.source !== 'sold' : role === 'hero' ? (x.role === 'hero' || x.role === 'hero-agent') : x.role === role; }
  function locate(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    var sec = p && p.sections.filter(function (x) { return matches(x, role) && !x.hidden; })[0];
    return sec ? { page: p, section: sec } : null;
  }
  function findHidden(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    return p && p.sections.filter(function (x) { return matches(x, role) && x.hidden; })[0] || null;
  }
  function roleWords(role) { return ({ 'property-search': 'the property search', 'about-teaser': 'the agent introduction', 'listings:sold': 'recent sales', listings: 'your listings', hero: 'the hero' })[role] || 'the ' + NS.roleLabel(role).toLowerCase(); }
  function findRole(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    var s = p && p.sections.filter(function (x) { return x.role === role && !x.hidden; })[0];
    return s || null;
  }
  function targetText() {
    var sec = curSection();
    if (sec && NS.TEXT_FIELDS[sec.role]) return sec;
    var pk = S.rv.page === 'property' || ['search', 'exclusive', 'sold'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page;
    return findRole('hero', pk) || findRole('hero-agent', pk) || findRole('page-header', pk);
  }
  function targetListings() {
    var sec = curSection(); if (sec && sec.role === 'listings') return sec;
    return findRole('listings', S.rv.page) || findRole('listings', 'home');
  }
  function sendChat(text) {
    if (!S.busy && (text || '').trim()) foldJourney();
    if (F() && (F().step === 'generating' || $('#draftReview form'))) return;
    if (/^website setup$/i.test((text||'').trim())) {go('setup');return;}
    if (/^publish demo website$/i.test((text||'').trim())) {reviewPublication();return;}
    if (setupPending()) {
      if (!S.busy && /^(?:(?:please )?(?:change|set|make|use|switch|cambia|cambiar|pon|usa)\b.*\b(?:accent|colou?rs?|colores|paleta)\b|(?:accent|colou?r)\s+)/i.test(text.trim())) {
        $('#rvInput').value=''; autoGrow($('#rvInput')); syncSend();
        addMsg({r:'u',t:text.trim()});
        colorRequest(text);
        renderCtx();
        return;
      }
      setupInput(text);
      if (isReviewStep(F()) && !$('#draftReview')) renderCtx();
      // Validation messages replace inline replies. Keep the same choices available.
      if (!S.busy && setupPending() && (F().options.length || F().reviewBackup) && !$('#inlineChoices')) renderCtx();
      return;
    }
    text = (text || '').trim(); if (!text || S.busy) return;
    $('#rv').classList.remove('workspace-welcome');
    if (mobile()) { S.rv.chatOpen=true; $('#rv').classList.add('is-chat-open'); syncAIButton(); }
    $('#rvInput').value = ''; autoGrow($('#rvInput')); syncSend();
    addMsg({ r: 'u', t: text });
    var low = text.toLowerCase();
    if (S.pending && /^(yes|yep|sure|ok|okay|apply|apply it|go ahead|do it|looks good|sounds good)\b/.test(low)) { applyPending(); return; }
    if (S.pending && /^(no|cancel|stop|never ?mind|not now)\b/.test(low)) { cancelPending(false); return; }
    if (S.pending) cancelPending(false, true);
    var ask = S.ask; S.ask = null;
    thinking(true);
    setTimeout(function () {
      if (ask) return ask.resolve(text);
      if (colorRequest(text) || profileEdit(text)) return;
      var g = NS.parseGoal(text);
      if (g) return handleGoal(g, text);
      handleIntent(NS.parseIntent(text, { selected: S.rv.selected }), text);
    }, NS.reducedMotion ? 150 : 650);
  }
  function done(msg, undo) { thinking(false); addMsg({ r: 'a', t: msg, undo: !!undo }); renderBar(); }
  function handleIntent(it, text) {
    var sec, site = store.site;
    switch (it.kind) {
      case 'undo': thinking(false); doUndo(); return;
      case 'redo': thinking(false); doRedo(); return;
      case 'preset':
        return done('Colors, fonts and the overall style come from ' + (site.brokerage ? site.brokerage.name : 'your brokerage') + ' and can’t be changed here. I can help with your text, sections and listings.');
      case 'listings':
        sec = targetListings();
        if (!sec && it.add) { var ops = [{ type: 'addSection', page: 'home', role: it.add }]; if (apply(ops, 'Add recent sales')) { setPage('home'); select(ops[0].created); return done('Added Recent Sales to your home page. It shows sample sold properties until IDX is connected.', true); } return thinking(false); }
        if (!sec) return done('This page has no listings. Open the Home page or Exclusive Listings and try again.');
        if (S.rv.page !== sec.page && !S.rv.selected) setPage(sec.page);
        S.changed = { sid: sec.id, fields: [] };
        if (apply({ type: 'setListings', section: sec.id, values: it.values }, 'Listings')) { select(sec.id); var c = NS.findSection(store.site, sec.id).section; return done('Listings now show ' + c.content.pageSize + ' ' + (c.content.source === 'sold' ? 'recent sales' : 'exclusive properties') + ' as a ' + c.content.layout + (c.content.layout !== 'list' ? ' with ' + c.styles.columns.desktop + ' columns' : '') + '.', true); }
        return thinking(false);
      case 'add':
        var pk = it.page || (['search', 'exclusive', 'sold', 'property'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page);
        var srcRole = it.role === 'listings:sold' ? 'listings' : it.role, src = it.role === 'listings:sold' ? 'sold' : 'exclusive';
        var pg = site.pages.filter(function (x) { return x.kind === pk; })[0];
        var have = pg && pg.sections.filter(function (x) { return x.role === srcRole && (srcRole !== 'listings' || x.content.source === src); })[0];
        var nice = it.role === 'listings:sold' ? 'Recent Sales' : it.role === 'listings' ? 'Exclusive Listings' : NS.roleLabel(it.role);
        if (have && !have.hidden) { setPage(pk); select(have.id); return done(pageName(pk) + ' already has ' + nice + '. I selected it so you can adjust it.'); }
        if (have) { S.changed = { sid: have.id, fields: [] }; apply({ type: 'setHidden', section: have.id, hidden: false }, 'Show ' + nice); setPage(pk); select(have.id); return done('Brought back ' + nice + ' on ' + pageName(pk) + '.', true); }
        var op = { type: 'addSection', page: pk, role: it.role };
        if (apply(op, 'Add ' + nice)) {
          S.changed = { sid: op.created, fields: [] }; setPage(pk); select(op.created);
          var extra = it.role === 'mortgage' ? ' Visitors start from $500,000, 20% down, 7% and 30 years; change the defaults with \u201cCalculator\u201d.' : srcRole === 'listings' ? ' It shows sample properties here; your IDX listings replace them once the site is connected.' : '';
          return done('Added ' + nice + ' to ' + pageName(pk) + ', before the last section. Move it with \u201cMove ' + nice.toLowerCase() + ' above \u2026\u201d or the arrows.' + extra, true);
        }
        return thinking(false);
      case 'show':
        var hid = findHidden(it.role, S.rv.page) || findHidden(it.role, 'home');
        if (hid) { S.changed = { sid: hid.id, fields: [] }; apply({ type: 'setHidden', section: hid.id, hidden: false }, 'Show ' + NS.roleLabel(hid.role)); setPage(hid.page); select(hid.id); return done('The ' + NS.roleLabel(hid.role) + ' section is visible again.', true); }
        return handleIntent({ kind: 'add', role: it.role, page: null }, text);
      case 'move':
        var mp = ['search', 'exclusive', 'sold', 'property'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page;
        var mv = locate(it.role, mp) || locate(it.role, 'home');
        if (!mv) return done('I can\u2019t find ' + roleWords(it.role) + ' on this page.');
        var arr = mv.page.sections, from = arr.indexOf(mv.section), to;
        if (it.ref) {
          var refS = arr.filter(function (x) { return matches(x, it.ref) && !x.hidden; })[0];
          if (!refS) return done('There is no ' + roleWords(it.ref) + ' on ' + pageName(mv.page.kind) + ' to move it next to.');
          var ri = arr.indexOf(refS);
          to = it.where === 'above' ? (from < ri ? ri - 1 : ri) : (from < ri ? ri : ri + 1);
        } else to = it.where === 'top' ? 1 : it.where === 'bottom' ? arr.length - 1 : from + (it.where === 'up' ? -1 : 1);
        if (to === from) return done('It\u2019s already there.');
        S.changed = { sid: mv.section.id, fields: [] };
        if (apply({ type: 'moveSection', section: mv.section.id, delta: to - from }, 'Move ' + NS.roleLabel(mv.section.role))) {
          setPage(mv.page.kind); select(mv.section.id);
          return done('Moved ' + roleWords(it.role) + (it.ref ? (it.where === 'above' ? ' above ' : ' below ') + roleWords(it.ref) : ' ' + it.where) + '.', true);
        }
        return thinking(false);
      case 'bio':
        var clean = NS.redactContact(it.text || '').slice(0, 600);
        if (!clean) return done('Tell me about yourself in a few lines: where you grew up or work, how long you\u2019ve been in real estate, what you\u2019re known for. For example: \u201cRewrite my bio: born in Miami, 12 years helping families buy waterfront homes.\u201d Phone, email and links stay out of the text.');
        var tea = findRole('about-teaser', 'home'), abt = findRole('about', 'about');
        var ops = [], first = clean.split(/(?<=[.!?])\s/).slice(0, 2).join(' ').slice(0, 220);
        if (tea) ops.push({ type: 'setContent', section: tea.id, values: { body: first } });
        if (abt) ops.push({ type: 'setContent', section: abt.id, values: { body: clean + '\n\nBased in ' + site.answers.mainMarket + '. Contact details come from my profile.' } });
        if (!ops.length) return done('Your site has no introduction or About section visible. Ask me to show the agent introduction first.');
        var target = (S.rv.page === 'about' && abt) || tea || abt;
        S.rv.refining = target.id; if (S.rv.page !== target.page) setPage(target.page); S.rv.selected = target.id; renderPreview();
        var removed = clean.length < (it.text || '').trim().length;
        return setTimeout(function () {
          S.rv.refining = null; S.changed = { sid: target.id, fields: ['body'] };
          apply(ops, 'Rewrite bio');
          done('Updated your bio on ' + (tea && abt ? 'the home introduction and the About page' : pageName(target.page)) + '.' + (removed ? ' I left out contact details and links; those come from your profile.' : ''), true);
        }, NS.reducedMotion ? 100 : 700);
      case 'page':
        return handleGoal({ goal: 'landing', topic: '' }, text);
      case 'hide':
        var hl = locate(it.role, S.rv.page) || locate(it.role, 'home'); sec = hl && hl.section;
        if (!sec) return done('I can\u2019t find a visible ' + it.role.replace('-', ' ') + ' section on this page.');
        if (S.rv.selected === sec.id) { S.rv.selected = null; S.rv.pop = null; }
        apply({ type: 'setHidden', section: sec.id, hidden: true }, 'Hide ' + NS.roleLabel(sec.role));
        return done('I hid the ' + NS.roleLabel(sec.role) + ' section.', true);
      case 'content':
        sec = targetText(); if (!sec || !('headline' in sec.content || 'title' in sec.content)) return done('Select the section whose headline you want to change.');
        var fld = 'headline' in sec.content ? 'headline' : 'title', vals = {}; vals[fld] = it.value;
        return refineWith(sec, vals, 'Headline updated.');
      case 'nav-rename':
        var items = JSON.parse(JSON.stringify(site.navigation)), hit = items.filter(function (n) { return n.label.toLowerCase() === it.from.toLowerCase(); })[0];
        if (!hit) return done('I can\u2019t find a menu link called \u201c' + it.from + '\u201d. Links: ' + items.map(function (n) { return n.label; }).join(', ') + '.');
        hit.label = it.to; S.rv.selected = '__header';
        apply({ type: 'setNavigation', items: items }, 'Rename link');
        return done('Renamed \u201c' + it.from + '\u201d to \u201c' + it.to + '\u201d in the menu.', true);
      case 'rewrite':
        sec = targetText(); if (!sec) return done('Select a section with text first.');
        return runRefine(sec.id, { tone: it.tone, instruction: it.instruction }, null, true);
      case 'style':
        sec = curSection();
        if (!sec || sec.role === 'navigation') { sec = targetText(); }
        if (!sec) return done('Select a section first.');
        S.changed = { sid: sec.id, fields: [] };
        apply({ type: 'setStyle', section: sec.id, values: it.values }, 'Section design');
        select(sec.id);
        return done(it.values.scheme ? 'The ' + NS.roleLabel(sec.role) + ' now uses the ' + it.values.scheme + ' color scheme.' : 'Text is now centered.', true);
      case 'image':
        thinking(false);
        sec = curSection();
        if (sec && ['hero','hero-agent'].indexOf(sec.role) < 0) return done('Image editing is available for hero sections. Select a hero to change its image.');
        if (!sec) { sec = findRole('hero', S.rv.page) || findRole('hero-agent', S.rv.page); }
        if (!sec) return done('Select a hero section to change its image.');
        select(sec.id, 'image');
        return done('Pick another sample photo or generate variations. Your own photos can be uploaded once the site is created.');
      default:
        return done('I\u2019m not sure how to do that yet. I can build pages for an audience or a campaign, feature a listing, focus the site on a market, add or reorder sections, change the style or rewrite any text. The suggestions below are a good place to start.');
    }
  }
  /* ── Objetivos comerciales (simulación funcional sobre operaciones reales del Store) ─────────── */
  function home() { return store.site.pages[0]; }
  function pageOf(kind) { return store.site.pages.filter(function (p) { return p.kind === kind; })[0] || null; }
  function hasPurpose(p) { return store.site.pages.some(function (x) { return x.purpose === p; }); }
  function homeHero() { return home().sections.filter(function (x) { return x.role === 'hero' || x.role === 'hero-agent'; })[0]; }
  function homeIndex(pred) { var a = home().sections; for (var i = 0; i < a.length; i++) if (pred(a[i])) return i; return -1; }
  function uniqueKind(base) { var k = base, n = 2; while (pageOf(k)) k = base + '-' + (n++); return k; }
  function market() { return store.site.answers.mainMarket; }
  function shortStreet(h) { return h.street.replace(/\s+#.*$/, ''); }
  var planSeq = 0;
  function propose(plan) {
    plan.id = 'plan-' + (++planSeq);
    S.pending = plan;
    thinking(false);
    addMsg({ r: 'a', t: plan.intro, steps: plan.steps, note: plan.note, plan: plan.id });
    renderCtx();
  }
  function applyPending() {
    var plan = S.pending; if (!plan || S.busy) return;
    S.pending = null; renderMsgs();
    thinking(true);
    setTimeout(function () {
      var ops = plan.ops();
      if (!apply(ops, plan.label)) { thinking(false); renderCtx(); return; }
      var sids = [];
      ops.forEach(function (op) { if (op.createdSections) sids = sids.concat(op.createdSections); if (op.created) sids.push(op.created); if (op.section) sids.push(op.section); });
      var target = plan.page || 'home';
      if (S.rv.page !== target) setPage(target);
      S.changed = { sids: sids, fields: [] }; renderPreview();
      var first = sids.map(function (sid) { return $('#siteHost [data-sid="' + sid + '"]'); }).filter(Boolean)[0];
      if (first) first.scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' });
      done(plan.doneMsg, true);
    }, NS.reducedMotion ? 120 : 600);
  }
  function cancelPending(askChange, silent) {
    if (!S.pending) return;
    S.pending = null; renderMsgs(); renderCtx();
    if (silent) return;
    addMsg({ r: 'a', t: askChange ? 'Sure. Tell me what you\u2019d like different and I\u2019ll adjust the plan.' : 'Okay, I left your site as it was.' });
    if (askChange) $('#rvInput').focus({ preventScroll: true });
  }
  function askQ(text, options, placeholder, resolve) {
    S.ask = { options: options || [], placeholder: placeholder || 'Type your answer', resolve: resolve };
    thinking(false);
    addMsg({ r: 'a', t: text });
    renderCtx();
  }
  function direct(ops, label, msg, page) {
    if (!apply(ops, label)) return thinking(false);
    var sids = []; ops.forEach(function (op) { if (op.created) sids.push(op.created); if (op.section) sids.push(op.section); });
    if (page && S.rv.page !== page) setPage(page);
    S.changed = { sids: sids, fields: [] }; renderPreview();
    var el = sids.length && $('#siteHost [data-sid="' + sids[0] + '"]'); if (el) el.scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' });
    done(msg, true);
  }

  function handleGoal(g, text) {
    var M = market(), first = store.site.profile.firstName;
    switch (g.goal) {
      case 'international': {
        var existing = store.site.pages.filter(function (p) { return p.purpose === 'international'; })[0];
        if (existing) { setPage(existing.kind); return done('You already have an ' + existing.title + ' page, so I opened it. Tell me what to change on it.'); }
        var hero = homeHero(), speaks = hero && /abroad/.test(hero.content.subheadline || '');
        return propose({
          intro: 'Here\u2019s how I\u2019d help you reach buyers from abroad:',
          steps: ['Create an \u201cInternational Buyers\u201d page with listings, a buying-from-abroad FAQ and a virtual tour request form', 'Link it in your main menu, before About'].concat(speaks ? [] : ['Speak to buyers abroad in your home page introduction']),
          label: 'International buyers page', page: 'international-buyers',
          doneMsg: 'Your International Buyers page is in the draft and linked in the menu. Change anything on it by selecting a section or telling me.',
          ops: function () {
            var ops = [{ type: 'addPage', page: { kind: 'international-buyers', title: 'International Buyers', purpose: 'international', nav: 'International Buyers', sections: [
              { role: 'page-header', content: { title: 'Buying in ' + M + ' from abroad', subtitle: 'Virtual tours, remote closing and one local point of contact.' } },
              { role: 'listings', content: { title: 'Homes international buyers ask about', pageSize: 6, viewAll: null } },
              { role: 'faqs-international' },
              { role: 'contact-form', content: { title: 'Schedule a virtual tour', ctaLabel: 'Request a tour' } }] } }];
            if (hero && !speaks) ops.push({ type: 'setContent', section: hero.id, values: { subheadline: 'Buying from abroad? Explore ' + M + ' homes, tour them virtually and close with a local guide on your side.' } });
            return ops;
          } });
      }
      case 'waterfront': {
        var h2 = homeHero(), li = homeIndex(function (x) { return x.role === 'listings' && x.content.source !== 'sold' && !x.hidden; });
        return propose({
          intro: 'To put waterfront homes front and center:',
          steps: ['Switch your hero to a waterfront image and headline', li >= 0 ? 'Show only waterfront homes in your home page listings, titled \u201cWaterfront homes\u201d' : 'Add a \u201cWaterfront homes\u201d listings section to your home page'],
          note: 'Filtering listings by waterfront is a proposed capability; the preview uses sample waterfront homes.',
          label: 'Waterfront focus', page: 'home',
          doneMsg: 'Your home page now leads with waterfront living. Undo brings back the previous hero and listings.',
          ops: function () {
            var ops = [{ type: 'setContent', section: h2.id, values: { image: { kind: 'sample', index: 8 }, headline: 'Waterfront living in ' + M } }];
            if (li >= 0) ops.push({ type: 'setListings', section: home().sections[li].id, values: { filter: { waterfront: true }, title: 'Waterfront homes' } });
            else ops.push({ type: 'addSection', page: 'home', role: 'listings', at: 1, content: { filter: { waterfront: true }, title: 'Waterfront homes' } });
            return ops;
          } });
      }
      case 'sellers': {
        var h3 = homeHero(), vi = homeIndex(function (x) { return x.role === 'home-valuation'; }), si = homeIndex(function (x) { return x.role === 'listings' && x.content.source === 'sold'; });
        var steps = [vi < 0 ? 'Add a home valuation form right below your hero' : 'Move your home valuation form right below your hero', si < 0 ? 'Show your recent sales next to it as proof of results' : 'Keep your recent sales next to it', 'Change your hero to speak to homeowners: \u201cWhat\u2019s my home worth?\u201d'];
        return propose({
          intro: 'Here\u2019s how I\u2019d turn your home page toward homeowners thinking of selling:', steps: steps,
          label: 'Seller focus', page: 'home',
          doneMsg: 'Your home page now invites owners to get a valuation first. Undo restores the previous layout.',
          ops: function () {
            var ops = [], v = vi >= 0 ? home().sections[vi] : null;
            if (v) { if (v.hidden) ops.push({ type: 'setHidden', section: v.id, hidden: false }); if (vi !== 1) ops.push({ type: 'moveSection', section: v.id, delta: 1 - vi }); }
            else ops.push({ type: 'addSection', page: 'home', role: 'home-valuation', at: 1 });
            if (si < 0) ops.push({ type: 'addSection', page: 'home', role: 'listings:sold', at: 2 });
            ops.push({ type: 'setContent', section: h3.id, values: { search: false, subheadline: 'Thinking of selling? Find out what your home is worth today and how I\u2019ll market it across ' + M + '.', ctaLabel: 'What\u2019s my home worth?' } });
            return ops;
          } });
      }
      case 'development': {
        if (!g.name) return askQ('What\u2019s the development called? I\u2019ll build its page and add a teaser to your home page.', [['Use a sample name', 'Bayview Residences']], 'Development name', function (t) { var pg = NS.parseGoal(t); handleGoal({ goal: 'development', name: (pg && pg.name) || t.replace(/^(it'?s |it is |called |named )/i, '').replace(/[.!?]+$/, '').slice(0, 40).replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }) }, t); });
        var name = g.name, kind = uniqueKind(NS.slug(name) || 'new-development'), teaser = homeIndex(function (x) { return x.role === 'developments'; });
        return propose({
          intro: 'Here\u2019s the launch plan for ' + name + ':',
          steps: ['Create a ' + name + ' page with the project overview, nearby condos and a \u201cRegister your interest\u201d form', 'Add ' + name + ' to your main menu', teaser >= 0 ? 'Point the development teaser on your home page to ' + name : 'Add a ' + name + ' teaser right below your home page hero'],
          note: 'The development showcase is a proposed section; it isn\u2019t in the CMS catalog yet.',
          label: 'Launch ' + name, page: kind,
          doneMsg: name + ' has its own page, a menu link and a home page teaser. Add details anytime, like the number of residences or the delivery date.',
          ops: function () {
            var ops = [{ type: 'addPage', page: { kind: kind, title: name, purpose: 'development', nav: name.length > 22 ? 'New Development' : name, sections: [
              { role: 'developments', content: { eyebrow: 'Pre-construction \u00b7 ' + M, title: name, ctaLabel: 'Register your interest' } },
              { role: 'listings', content: { title: 'Condos nearby', filter: { type: 'Condominium' }, pageSize: 4 } },
              { role: 'contact-form', content: { title: 'Register your interest in ' + name, ctaLabel: 'Register' } }] } }];
            if (teaser >= 0) ops.push({ type: 'setContent', section: home().sections[teaser].id, values: { title: name, ctaLabel: 'Explore ' + name } });
            else ops.push({ type: 'addSection', page: 'home', role: 'developments', at: 1, content: { title: name, eyebrow: 'New development', ctaLabel: 'Explore ' + name } });
            return ops;
          } });
      }
      case 'campaign': {
        if (!g.type) return askQ('What\u2019s the campaign for?', [['Open house', 'Create an open house page'], ['New listing launch', 'Create a launch page for a new listing'], ['Home sellers', 'Create a campaign page for home sellers']], 'Describe the campaign', function (t) {
          var low = t.toLowerCase(), type = /open house/.test(low) ? 'open-house' : /launch|new listing|just listed/.test(low) ? 'launch' : /seller|owner|valuation/.test(low) ? 'sellers' : '';
          if (!type) return done('I can build an open house page, a launch page for a new listing or a page for home sellers. Which one fits your campaign?');
          handleGoal({ goal: 'campaign', type: type, when: (NS.parseGoal(t) || {}).when || '' }, t);
        });
        var feat = homeHero() && homeHero().content.featured != null ? homeHero().content.featured : 4, fh = NS.HOMES[feat];
        if (g.type === 'open-house' && !g.when) return askQ('When is the open house?', [['This Saturday, 1\u20134 PM', 'This Saturday, 1\u20134 PM'], ['This Sunday, 12\u20133 PM', 'This Sunday, 12\u20133 PM']], 'Day and time', function (t) { handleGoal({ goal: 'campaign', type: 'open-house', when: t.replace(/[.!]+$/, '').slice(0, 60) }, t); });
        if (g.type === 'sellers') {
          var sk = uniqueKind('sell-with-' + NS.slug(first));
          return propose({ intro: 'Here\u2019s a campaign page for homeowners:', steps: ['Create a \u201cSell with ' + first + '\u201d page with a home valuation form, your recent sales and a contact form', 'Add it to your main menu'], label: 'Seller campaign', page: sk,
            doneMsg: 'Your seller campaign page is ready to share. Use its link in emails, ads or postcards.',
            ops: function () { return [{ type: 'addPage', page: { kind: sk, title: 'Sell with ' + first, purpose: 'campaign', nav: 'Sell with ' + first, sections: [{ role: 'page-header', content: { title: 'Thinking of selling in ' + M + '?', subtitle: 'Get a valuation, see recent results and talk through your plan.' } }, { role: 'home-valuation' }, { role: 'listings:sold' }, { role: 'contact-form', content: { title: 'Talk about your sale', ctaLabel: 'Send' } }] } }]; } });
        }
        var ok = g.type === 'open-house', ck = uniqueKind(ok ? 'open-house' : 'just-listed');
        return propose({
          intro: ok ? 'Here\u2019s your open house page:' : 'Here\u2019s a launch page for your new listing:',
          steps: [ok ? 'Create an \u201cOpen House\u201d page for ' + shortStreet(fh) + ' (' + g.when + ') with an RSVP form' : 'Create a \u201cJust Listed\u201d page for ' + shortStreet(fh) + ' with a request-details form', 'Add a mortgage calculator so visitors can estimate payments', 'Link it in your main menu while the campaign runs'],
          label: ok ? 'Open house page' : 'Launch page', page: ck,
          doneMsg: (ok ? 'Your open house page is ready.' : 'Your launch page is ready.') + ' Share its link in emails and ads, and hide it from the menu when the campaign ends.',
          ops: function () { return [{ type: 'addPage', page: { kind: ck, title: ok ? 'Open House' : 'Just Listed', purpose: 'campaign', nav: ok ? 'Open House' : 'Just Listed', sections: [
            { role: 'campaign', content: ok ? { eyebrow: 'Open house', title: 'Open house at ' + shortStreet(fh), when: g.when, index: feat } : { eyebrow: 'Just listed', title: shortStreet(fh), when: '', subtitle: 'Be among the first to see it. Ask for details or a private showing.', ctaLabel: 'Request details', index: feat } },
            { role: 'mortgage', content: { price: fh.price } },
            { role: 'contact-form', content: ok ? { title: 'Reserve your visit', ctaLabel: 'RSVP' } : { title: 'Request details', ctaLabel: 'Send' } }] } }]; } });
      }
      case 'feature': {
        if (g.index < 0) {
          var picks = [4, 2, 6].map(function (i) { return [shortStreet(NS.HOMES[i]), 'Feature my new listing at ' + NS.HOMES[i].street]; });
          return askQ('Which listing should I feature? Give me the address or MLS number.', picks, 'Address or MLS number', function (t) { var i = NS.findHome(t); if (i < 0) return done('I couldn\u2019t match that to a listing. In this preview you can pick one of the sample properties.'); handleGoal({ goal: 'feature', index: i }, t); });
        }
        var hf = homeHero(), hh = NS.HOMES[g.index];
        return direct([{ type: 'featureProperty', section: hf.id, index: g.index }], 'Feature ' + shortStreet(hh), 'Your home page now opens with ' + shortStreet(hh) + ', ' + NS.money(hh.price) + '. Undo brings back your previous hero.', 'home');
      }
      case 'market': {
        if (!g.place) return askQ('Which market should your site focus on?', ['Miami', 'Miami Beach'].filter(function (x) { return x !== M; }).map(function (x) { return [x, 'Focus my site on ' + x]; }), 'City or area', function (t) { handleGoal({ goal: 'market', place: t.replace(/^(focus (my site )?on|switch to|move to)\s+/i, '').replace(/[.!?]+$/, '').trim().replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }) }, t); });
        var P = g.place;
        if (P === M) return done('Your site already focuses on ' + M + '.');
        var known = NS.KNOWN_NEIGHBORHOODS(P), nb = homeIndex(function (x) { return x.role === 'neighborhoods'; });
        return propose({
          intro: 'Here\u2019s how I\u2019d refocus your site on ' + P + ':',
          steps: ['Rewrite your hero, search and page headers for ' + P, known ? 'Show the neighborhoods you cover in ' + P : (nb >= 0 ? 'Hide your ' + M + ' neighborhoods until you tell me which areas of ' + P + ' you cover' : 'Leave neighborhoods out until you tell me which areas of ' + P + ' you cover'), 'Update your SEO title'],
          label: 'Focus on ' + P, page: 'home',
          doneMsg: 'Your site now speaks to ' + P + '. Your listings come from your IDX filters in cPanel, so check that they cover ' + P + ' too.',
          ops: function () {
            var a2 = JSON.parse(JSON.stringify(store.site.answers)); a2.mainMarket = P;
            var tone = store.site.meta.tone, ops = [{ type: 'setAnswers', values: { mainMarket: P } }];
            store.site.pages.forEach(function (pg) { pg.sections.forEach(function (sx) {
              if (sx.role === 'hero' || sx.role === 'hero-agent') { var c = NS.copyFor(sx.role, a2, tone); ops.push({ type: 'setContent', section: sx.id, values: { eyebrow: c.eyebrow, headline: c.headline, subheadline: /abroad/.test(sx.content.subheadline || '') ? 'Buying from abroad? Explore ' + P + ' homes, tour them virtually and close with a local guide on your side.' : c.subheadline } }); }
              if (sx.role === 'property-search') ops.push({ type: 'setContent', section: sx.id, values: { title: 'Find your home in ' + P } });
              if (sx.role === 'page-header' && pg.kind === 'contact') ops.push({ type: 'setContent', section: sx.id, values: { subtitle: 'Questions about buying or selling in ' + P + '? Write or call.' } });
              if (sx.role === 'neighborhoods') ops.push(known ? { type: 'setContent', section: sx.id, values: { items: known.map(function (n, i) { return { name: n, image: { kind: 'sample', index: [1, 3, 5, 7][i] } }; }) } } : { type: 'setHidden', section: sx.id, hidden: true });
            }); });
            ops.push({ type: 'setSettings', values: { seoTitle: store.site.profile.name + ' | ' + P + ' Real Estate' } });
            return ops;
          } });
      }
      case 'landing': {
        if (!g.topic) return askQ('What\u2019s the page about? A community, a property type or an audience all work.', [['Luxury condos', 'Create a page for luxury condos in ' + M], ['First-time buyers', 'Create a page for first-time buyers']], 'What the page is about', function (t) { var pg = NS.parseGoal(t); handleGoal(pg && pg.goal !== 'landing' ? pg : { goal: 'landing', topic: (pg && pg.topic) || t.replace(/[.!?]+$/, '') }, t); });
        var topic = g.topic.replace(/^(a|an|the)\s+/i, ''), title = topic.replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }).slice(0, 48), low = topic.toLowerCase(), lk = uniqueKind(NS.slug(topic) || 'landing');
        var filter = {}; if (/luxury|high-end|upscale/.test(low)) filter.minPrice = 1000000; if (/condo/.test(low)) filter.type = 'Condominium'; if (/house|homes for families|single/.test(low)) filter.type = 'house'; if (/water/.test(low)) filter.waterfront = true;
        var area = (topic.match(/\b(?:in|near|around)\s+([A-Z][\w .'-]+)$/) || [])[1];
        return propose({
          intro: 'Here\u2019s the page I\u2019d create:',
          steps: ['Create a \u201c' + title + '\u201d page with matching listings and a contact form', 'Add it to your main menu'],
          note: area ? 'Filtering listings by area (' + area + ') is a proposed capability; the preview uses sample listings.' : null,
          label: 'Page: ' + title, page: lk,
          doneMsg: 'Your \u201c' + title + '\u201d page is in the draft and linked in the menu.',
          ops: function () { return [{ type: 'addPage', page: { kind: lk, title: title, purpose: 'landing', nav: title.length > 24 ? title.split(' ').slice(0, 3).join(' ') : title, sections: [
            { role: 'page-header', content: { title: title, subtitle: 'Listings and local guidance from ' + first + '.' } },
            { role: 'listings', content: { title: title, filter: Object.keys(filter).length ? filter : null, pageSize: 8, viewAll: null } },
            { role: 'contact-form', content: { title: 'Ask ' + first + ' about ' + low, ctaLabel: 'Send' } }] } }]; } });
      }
      case 'review': {
        if (!g.quote) return askQ('Paste the review and the client\u2019s name, and I\u2019ll add it to your home page.', [], 'e.g. "Jane found us the perfect home" \u2014 Maria G.', function (t) { var m = t.match(/^\s*["\u201c]?([^"\u201d]+?)["\u201d]?\s*(?:[\u2014\u2013-]\s*(.+))?$/); handleGoal({ goal: 'review', quote: m ? m[1].trim() : t, author: m && m[2] ? m[2].trim() : '' }, t); });
        var ti = homeIndex(function (x) { return x.role === 'testimonials'; }), item = { quote: g.quote.slice(0, 280), author: g.author || 'Client' };
        if (ti >= 0) { var tsec = home().sections[ti]; return direct([{ type: 'setContent', section: tsec.id, values: { items: (tsec.content.sample ? [] : tsec.content.items).concat([item]), sample: false } }].concat(tsec.hidden ? [{ type: 'setHidden', section: tsec.id, hidden: false }] : []), 'Add review', 'Added the review to your home page.', 'home'); }
        var ci = homeIndex(function (x) { return x.role === 'cta'; });
        return direct([{ type: 'addSection', page: 'home', role: 'testimonials', at: ci < 0 ? undefined : ci, content: { title: 'What clients say', sample: false, items: [item] } }], 'Add review', 'Added a reviews section with this review to your home page. Send me more anytime.', 'home');
      }
    }
    return done('I\u2019m not sure how to do that yet.');
  }
  function businessSuggestions() {
    var site = store.site, a = site.answers, hero = homeHero(), out = [];
    var feat = hero && hero.content.featured != null, camp = hasPurpose('campaign'), intl = hasPurpose('international');
    var lst = home().sections.filter(function (x) { return x.role === 'listings' && x.content.source !== 'sold'; })[0];
    if (S.returning) { if (!feat) out.push(['Feature a new listing', 'Feature a new listing']); if (!camp) out.push(['Plan an open house', 'Create an open house page']); out.push(['Create a page for a community', 'Create a page for a community']); }
    if (a.focusKey === 'developments' && !hasPurpose('development')) out.push(['Promote a new development', 'Promote a new development']);
    if (!intl && a.clients.indexOf('international') >= 0) out.push(['Reach international buyers', 'I want more international buyers']);
    if (a.clients.indexOf('sellers') >= 0 && homeIndex(function (x) { return x.role === 'home-valuation'; }) !== 1) out.push(['Attract more sellers', 'Attract homeowners who want to sell']);
    if (a.focusKey === 'luxury' && !(lst && lst.content.filter && lst.content.filter.waterfront)) out.push(['Highlight waterfront homes', 'Highlight our waterfront homes']);
    if (!feat) out.push(['Feature a new listing', 'Feature a new listing']);
    if (!intl) out.push(['Reach international buyers', 'I want more international buyers']);
    if (!camp) out.push(['Plan an open house', 'Create an open house page']);
    if (homeIndex(function (x) { return x.role === 'testimonials'; }) < 0) out.push(['Add a client review', 'Add a client review']);
    out.push(['Rewrite my bio', 'Rewrite my bio']);
    var seen = {}; return out.filter(function (x) { if (seen[x[0]]) return false; seen[x[0]] = 1; return true; }).slice(0, 3);
  }

  function runRefine(sid, input, label, fromChat) {
    var f = NS.findSection(store.site, sid); if (!f) return;
    var sec = f.section, names = (NS.TEXT_FIELDS[sec.role] || []).map(function (x) { return x[0]; }).filter(function (k) { return typeof sec.content[k] === 'string'; });
    if (!fromChat) { if (S.busy) return; $('#rv').classList.remove('workspace-welcome'); S.rv.collapsed = false; S.rv.chatOpen = true; $('#rv').classList.remove('is-collapsed'); $('#rv').classList.add('is-chat-open'); syncAIButton(); addMsg({ r: 'u', t: label }); thinking(true); }
    if (S.rv.page !== sec.page) setPage(sec.page);
    S.rv.selected = sid; S.rv.refining = sid; S.rv.pop = null; renderPreview(); renderCtx();
    var el = $('#siteHost [data-sid="' + sid + '"]'); if (el) el.scrollIntoView({ block: 'nearest' });
    var fields = {}; names.forEach(function (k) { fields[k] = sec.content[k]; });
    provider.generate({ schemaName: 'section_rewrite', latency: NS.reducedMotion ? 100 : 900, input: { role: sec.role, answers: store.site.answers, tone: input.tone, instruction: input.instruction, fields: fields } }).then(function (res) {
      var changed = {}; Object.keys(res.data).forEach(function (k) { if (res.data[k] !== sec.content[k]) changed[k] = res.data[k]; });
      S.rv.refining = null;
      if (!Object.keys(changed).length) { renderPreview(); return done('That text already reads that way. Try another instruction, like \u201cshorter\u201d.'); }
      S.changed = { sid: sid, fields: Object.keys(changed) };
      apply({ type: 'setContent', section: sid, values: changed }, label || 'Refine ' + NS.roleLabel(sec.role));
      done('Updated the ' + NS.roleLabel(sec.role).toLowerCase() + (input.tone ? ' with a ' + input.tone + ' tone' : '') + ': ' + Object.keys(changed).map(function (k) { return (NS.TEXT_FIELDS[sec.role].filter(function (x) { return x[0] === k; })[0] || [0, k])[1].toLowerCase(); }).join(', ') + '.', true);
    }, function (err) { S.rv.refining = null; renderPreview(); done('I couldn\u2019t rewrite that: ' + err.message); });
  }
  function refineWith(sec, vals, msg) {
    S.rv.refining = sec.id; S.rv.selected = sec.id; renderPreview();
    setTimeout(function () {
      S.rv.refining = null; S.changed = { sid: sec.id, fields: Object.keys(vals) };
      apply({ type: 'setContent', section: sec.id, values: vals }, 'Edit headline');
      done(msg, true);
    }, NS.reducedMotion ? 100 : 700);
  }

  function doUndo() { var l = store.undo(); if (l) { toast('Undid: ' + l); announce('Undid ' + l); } }
  function doRedo() { var l = store.redo(); if (l) { toast('Redid: ' + l); announce('Redid ' + l); } }
  store.on(function (site, info) {
    if (S.screen === 'review') {
      if(info.type==='apply' && info.ops && info.ops.length===1 && info.ops[0].liveDesign){
        renderPreview();renderBar();persistChat();return;
      }
      if (info.type==='apply' && info.ops && info.ops.length===1 && info.ops[0].type==='setSettings' && info.ops[0].values.excludedPages) {
        syncPublicationOptions(); renderBar(); return;
      }
      if (info.type === 'apply' && info.ops && info.ops.every(function (op) { return op.type === 'setMeta'; })) {
        if (site.meta.status !== 'demo-published') renderBar();
        return;
      }
      if (S.rv.selected && S.rv.selected !== '__header' && !NS.findSection(site, S.rv.selected)) { S.rv.selected = null; S.rv.pop = null; }
      var exists = site.pages.some(function (p) { return p.kind === S.rv.page; }) || S.rv.page === 'property';
      if (!exists) S.rv.page = 'home';
      renderPreview(); renderCtx(); renderBar(); renderTabs();
      if (!$('#pagePicker').hidden) renderPicker(true);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (S.screen !== 'review' || (F() && F().step === 'generating')) return;
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if (e.key === 'Escape' && !$('.scrim')) { if ($('#pagePicker') && !$('#pagePicker').hidden) togglePicker(false,true); else if (S.rv.pop) closePop(true); else if (S.rv.selected) { S.rv.selected = null; renderPreview(); renderCtx(); } }
  });
  window.addEventListener('resize', function () { if (S.screen === 'review') {syncAIButton();placeOverlay();scaleTemplates();} });

  /* ── Website setup (vista independiente) ──────────────────────────── */
  var DNS_RECORDS = [['A', '@', '192.0.2.10'], ['CNAME', 'www', 'sites.idxboost-demo.example']];
  function normDomain(v) { return String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); }
  function validDomain(d) { return /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d); }
  function domainSection(st) {
    var d = st.customDomain || '';
    return '<section id="sd"><h2>Domain &amp; publishing</h2>' +
      '<dl class="ro"><dt>Platform address</dt><dd>' + esc(st.subdomain) + ' · assigned when hosting is connected</dd></dl>' +
      '<label class="fld"><span>Your own domain</span><input type="text" data-domain maxlength="80" placeholder="janerivera.com" value="' + esc(d) + '"><small id="domainErr" class="fld-err" role="alert"></small><small>Optional. Add the records below at your domain provider, then check them.</small></label>' +
      (d ? '<div class="dns-wrap"><table class="dns"><thead><tr><th>Type</th><th>Name</th><th>Value</th><th>Status</th></tr></thead><tbody>' +
        DNS_RECORDS.map(function (r, i) { return '<tr><td>' + r[0] + '</td><td>' + (r[1] === '@' ? esc(d) : r[1] + '.' + esc(d)) + '</td><td><code>' + r[2] + '</code></td><td id="dns' + i + '" class="dns__st">Not checked</td></tr>'; }).join('') +
        '</tbody></table></div><div class="dns__acts"><button type="button" class="btn" data-dns-check>Check DNS</button><span class="muted" id="dnsWhen" role="status"></span></div>' : '') +
      '<dl class="ro"><dt>Hosting</dt><dd>Not connected in this prototype</dd><dt>SSL certificate</dt><dd>Not checked · needs the hosting connection</dd></dl>' +
      '<div class="note">The record values are demo placeholders. “Check DNS” runs a real public lookup, so it shows what your domain has today.</div>' +
      '<div class="dns__acts"><button type="button" class="btn btn--primary" disabled>Publish</button><span class="muted">Publishing turns on when hosting is connected. Nothing is published from this prototype.</span></div></section>';
  }
  function checkDns() {
    var d = store.site.settings.customDomain; if (!d) return;
    var btn = $('[data-dns-check]'), when = $('#dnsWhen');
    btn.disabled = true; btn.textContent = 'Checking…'; when.textContent = '';
    Promise.all(DNS_RECORDS.map(function (r, i) {
      var name = r[1] === '@' ? d : r[1] + '.' + d, cell = $('#dns' + i);
      cell.className = 'dns__st'; cell.textContent = 'Checking…';
      return fetch('https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + r[0], { headers: { accept: 'application/dns-json' } })
        .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
        .then(function (j) {
          var found = (j.Answer || []).filter(function (a) { return a.type === (r[0] === 'A' ? 1 : 5); }).map(function (a) { return a.data.replace(/\.$/, ''); });
          if (j.Status === 3) { cell.textContent = 'Domain not found'; cell.classList.add('is-bad'); return; }
          if (!found.length) { cell.textContent = 'No ' + r[0] + ' record yet'; cell.classList.add('is-wait'); return; }
          if (found.indexOf(r[2]) >= 0) { cell.textContent = 'Matches'; cell.classList.add('is-ok'); return; }
          cell.textContent = 'Points to ' + found.join(', '); cell.classList.add('is-bad');
        })
        .catch(function () { cell.textContent = 'Couldn’t reach the DNS service'; cell.classList.add('is-bad'); });
    })).then(function () {
      btn.disabled = false; btn.textContent = 'Check DNS';
      when.textContent = 'Checked ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' via Google Public DNS';
    });
  }
  function renderSetup() {
    var st = store.site.settings, p = store.site.profile;
    app.innerHTML = '<main class="screen setup"><nav class="setup__nav" aria-label="Setup sections"><button type="button" aria-current="true" data-go="g">General</button><button type="button" data-go="d">Domain &amp; publishing</button><button type="button" data-go="a">Agent info</button><button type="button" data-go="s">SEO</button><button type="button" data-go="i">Integrations</button></nav>' +
      '<div class="setup__main" id="setupMain"><h1 style="font-size:22px;margin-bottom:18px">Website setup</h1>' +
      '<section id="sg"><h2>General</h2><button type="button" class="btn" data-colors>Website colors</button><label class="fld"><span>Site name</span><input type="text" data-set="siteName" maxlength="60" value="' + esc(st.siteName) + '"></label>' +
      '<label class="fld"><span>Site address</span><input type="text" data-set="subdomain" maxlength="40" value="' + esc(st.subdomain) + '"><small>The final domain is assigned when you publish. You can connect your own domain later.</small></label></section>' +
      domainSection(st) +
      '<section id="sa"><h2>Agent info</h2><dl class="ro"><dt>Name</dt><dd>' + esc(p.name) + '</dd><dt>Phone</dt><dd>' + esc(p.phone) + '</dd><dt>Email</dt><dd>' + esc(p.email) + '</dd><dt>Office</dt><dd>' + esc(p.office) + '</dd></dl><div class="note">' + (p.source === 'directory' ? 'From the brokerage directory' : 'Entered during setup') + ' (demo data in this prototype). Ask the assistant to update your phone or email.</div></section>' +
      '<section id="ss"><h2>SEO</h2><label class="fld"><span>Home page title</span><input type="text" data-set="seoTitle" maxlength="60" value="' + esc(st.seoTitle) + '"><small>Up to 60 characters.</small></label><label class="fld"><span>Description</span><textarea data-set="seoDescription" maxlength="160">' + esc(st.seoDescription) + '</textarea><small>Up to 160 characters.</small></label><button type="button" class="btn btn--primary" data-seo-done>Done</button><small> Changes are saved to this draft.</small></section>' +
      '<section id="si"><h2>Integrations</h2><dl class="ro"><dt>Google Maps</dt><dd>Not connected in this prototype</dd><dt>reCAPTCHA</dt><dd>Not connected in this prototype</dd><dt>Listings</dt><dd>' + esc(store.site.listingSource ? store.site.listingSource.label + ' (demo MLS data)' : 'Not selected') + '</dd></dl><label class="fld"><span>Google Tag Manager ID</span><input type="text" data-set="gtmId" maxlength="20" placeholder="GTM-XXXXXXX" value="' + esc(st.gtmId) + '"></label></section></div></main>';
    var main = $('#setupMain');
    main.addEventListener('click', function (e) { if(e.target.closest('[data-seo-done]')) return go('review'); if (e.target.closest('[data-dns-check]')) checkDns(); });
    main.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-domain')) {
        var d = normDomain(e.target.value), err = $('#domainErr');
        if (d && !validDomain(d)) { err.textContent = 'Enter a domain like janerivera.com, without http:// or paths.'; return; }
        err.textContent = '';
        apply({ type: 'setSettings', values: { customDomain: d } }, 'Setup: custom domain');
        $('#sd').outerHTML = domainSection(store.site.settings);
        return;
      }
    });
    main.addEventListener('change', function (e) { if (e.target.hasAttribute('data-domain')) return; var k = e.target.getAttribute('data-set'); if (!k) return; var o = {}; o[k] = e.target.value; apply({ type: 'setSettings', values: o }, 'Setup: ' + k); });
    document.querySelector('.setup__nav').addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]'); if (!b) return;
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-current', String(x === b)); });
      $('#s' + b.getAttribute('data-go')).scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' });
    });
    $('#setupMain h1').setAttribute('tabindex', '-1'); $('#setupMain h1').focus();
  }

  /* ── Confirmación final (parte de Review) ─────────────────────────── */
  // Extension controls use the existing store and renderer, never a second document model.
  function extensionDialog(title, content, extraClass) {
    var opener = document.activeElement, wrap = document.createElement('div');
    wrap.className = 'scrim cms-dialog ' + (extraClass || '');
    wrap.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="cms-dialog-head"><h2>'+esc(title)+'</h2><button type="button" class="btn btn--ghost btn--icon" data-ext-close aria-label="Close">'+I('x')+'</button></div>'+content+'</div>';
    document.body.appendChild(wrap);
    var inertNodes = [app, bar]; inertNodes.forEach(function(n){n.inert=true;});
    function close(){wrap.remove();inertNodes.forEach(function(n){n.inert=false;});if(opener&&opener.isConnected)opener.focus();else if($('#bar [data-bar=theme]'))$('#bar [data-bar=theme]').focus();}
    wrap.addEventListener('click',function(e){if(e.target===wrap||e.target.closest('[data-ext-close]'))close();});
    wrap.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){var a=Array.from(wrap.querySelectorAll('button:not([disabled]),a[href],input,select,textarea,[tabindex="0"]'));if(!a.length)return; if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a[a.length-1].focus();}else if(!e.shiftKey&&document.activeElement===a[a.length-1]){e.preventDefault();a[0].focus();}}});
    wrap.querySelector('button').focus();return {node:wrap,close:close};
  }
  function openTheme(){
    var d=extensionDialog('Change Theme','<p class="muted">Choose a visual style. Your content stays the same.</p><div class="cms-themes">'+Object.keys(NS.PRESET_META).map(function(k){return '<button class="cms-theme" type="button" data-ext-preset="'+k+'" aria-pressed="'+(store.site.meta.stylePreset===k)+'"><strong>'+esc(NS.PRESET_META[k].name)+'</strong><span class="cms-swatches">'+Object.values(NS.PRESET_DATA[k].palette).map(function(c){return '<i style="background:'+c+'"></i>';}).join('')+'</span></button>';}).join('')+'</div>');
    d.node.addEventListener('click',function(e){var b=e.target.closest('[data-ext-preset]');if(!b)return;var k=b.dataset.extPreset;if(k===store.site.meta.stylePreset||apply({type:'setPreset',preset:k},'Style '+NS.PRESET_META[k].name))d.close();});
  }
  function sourceFor(type, profile) {
    var own = type === 'own', id = own ? profile.mlsId : NS.BROKERAGE.officeMlsId;
    var homes = id && NS.Listings.homesOf(id);
    if (!homes || !homes.length) return null;
    return {type:type,homes:homes,label:own?'Your listings':'Brokerage listings',detail:'MLS ID '+id};
  }
  function sourceChoices(site) {
    return '<div class="source-options" role="group" aria-label="Featured listings">'+['own','brokerage'].map(function(type){
      var src=sourceFor(type,site.profile);
      return '<button type="button" data-source-type="'+type+'" aria-pressed="'+!!(site.listingSource && site.listingSource.type===type)+'" '+(src?'':'disabled')+'>'+
        (src ? esc(src.label)+' · '+src.homes.length : 'No personal listings')+'</button>';
    }).join('')+'</div>';
  }

  function accentChoices() {
    var current=store.site.settings.accent || 'default';
    return '<fieldset class="accent-options"><legend>Accent color</legend>'+['default'].concat(Object.keys(NS.accents)).map(function(name){
      var color=NS.accents[name] || NS.PRESET_DATA[store.site.meta.stylePreset].palette.accent;
      return '<button type="button" data-accent="'+name+'" aria-pressed="'+(name===current)+'"><i style="background:'+color+'"></i>'+name+'</button>';
    }).join('')+'</fieldset>';
  }
  function setAccent(name) {
    return apply({type:'setSettings',values:{accent:name==='default'?'':name}},'Accent color');
  }
  function colorRequest(text) {
    var value=text.toLowerCase().trim().replace(/[.!?]+$/,'');
    var match=value.match(/\b(default|blue|green|plum|navy|bronze|azul marino|azul|verde|ciruela|bronce|original)\b/);
    var request=/\b(colou?rs?|accent|colores|paleta)\b/.test(value);
    if (!request && !(match && (value===match[0] || /\b(change|set|make|use|try|switch|cambia|cambiar|pon|usa)\b/.test(value)))) return false;
    if (!match || /\b(not|don't|no)\b/.test(value)) {
      done('Choose an accent color: blue, green, plum, navy or bronze. Say “default” to restore the template color.');
      return true;
    }
    var name=({'azul marino':'navy',azul:'blue',verde:'green',ciruela:'plum',bronce:'bronze',original:'default'})[match[0]] || match[0];
    if(setAccent(name))done(name==='default'?'I restored the template color.':'I changed the accent color to '+name+'.',true);
    else thinking(false);
    return true;
  }
  app.addEventListener('click',function(e){
    if(e.target.closest('[data-switch-mode]'))return switchWorkspace(false);
    if(e.target.closest('[data-colors]')){
      var dialog=extensionDialog('Website colors',accentChoices(),'color-dialog');
      dialog.node.onclick=function(ev){
        var choice=ev.target.closest('[data-accent]');
        if(choice && setAccent(choice.dataset.accent))dialog.close();
      };
    }
    var choice=e.target.closest('[data-accent]');
    if(choice && setAccent(choice.dataset.accent))$('[data-accent][aria-pressed=true]').focus();
  });

  function publicationOptions(expanded) {
    var site=store.site, excluded=site.settings.excludedPages || [];
    var pages=site.pages.map(function(p){
      var home=p.kind==='home';
      return '<label><input type="checkbox" value="'+esc(p.kind)+'" '+(home || excluded.indexOf(p.kind)<0?'checked ':'')+(home?'disabled':'')+'><span>'+esc(p.title)+'</span>'+(home?'<small>Required</small>':'')+'</label>';
    }).join('');
    return '<details data-publish-pages '+(expanded?'open':'')+'><summary>Pages to publish <span>'+
      publishedSite(site).pages.length+' of '+site.pages.length+'</span></summary>'+pages+
      '<p>Unchecked pages stay in your draft.</p></details>';
  }
  app.addEventListener('change',function(e){
    var list=e.target.closest('[data-publish-pages]');
    if (!list || e.target.disabled) return;
    var skip=Array.from(list.querySelectorAll('input:not(:checked)'),function(el){return el.value;});
    apply({type:'setSettings',values:{excludedPages:skip}},'Choose publication pages');
  });
  function syncPublicationOptions(){
    app.querySelectorAll('[data-publish-pages]').forEach(function(list){
      var site=store.site, skip=site.settings.excludedPages || [];
      var inputs=list.querySelectorAll('input');
      if(inputs.length!==site.pages.length){list.outerHTML=publicationOptions(list.open);return;}
      inputs.forEach(function(input){input.checked=input.disabled || skip.indexOf(input.value)<0;});
      $('summary span',list).textContent=publishedSite(site).pages.length+' of '+site.pages.length;
    });
  }
  function publishedSite(snapshot){
    var excluded=snapshot.settings.excludedPages || [];
    function include(key){return key==='home' || excluded.indexOf(key)<0;}
    return Object.assign({},snapshot,{
      pages:snapshot.pages.filter(function(p){return include(p.kind);}),
      navigation:snapshot.navigation.filter(function(n){return include(n.page);})
    });
  }

  function handleNavigation(e,site,visit) {
    var menu=e.target.closest('.s-burger'),link=e.target.closest('a[data-nav]');
    if(menu){
      var open=menu.closest('.s-nav').classList.toggle('menu-open');
      menu.setAttribute('aria-expanded',String(open));
      return true;
    }
    if(!link)return false;
    e.preventDefault();
    var nav=link.closest('.s-nav');
    nav.classList.remove('menu-open');
    $('.s-burger',nav).setAttribute('aria-expanded','false');
    if(site.pages.some(function(p){return p.kind===link.dataset.nav;}))visit(link.dataset.nav);
    return true;
  }
  document.addEventListener('keydown',function(e){
    if(e.key==='Enter' && e.target.closest('a[data-nav]'))e.target.click();
    if(e.key==='Escape'){
      var menu=$('.cms-preview-site .menu-open .s-burger') || (!$('.scrim') && $('#siteHost .menu-open .s-burger'));
      if(menu){e.stopImmediatePropagation();menu.click();menu.focus();}
    }
  },true);
  function previewDialog(title,site,kind){
    var dialog=extensionDialog(title,'<div class="cms-preview-site" tabindex="0" aria-label="Website preview"></div><button class="btn" data-ext-close>Back to editor</button>','cms-preview-dialog');
    var host=$('.cms-preview-site',dialog.node);
    function visit(page){
      host.innerHTML=NS.renderSite(site,page,{prop:S.rv.prop});
      host.scrollTop=0;
    }
    visit(kind);
    host.onclick=function(e){handleNavigation(e,site,visit);};
  }

  function openPreview(){
    var site = (isReviewStep(F()) || !setupPending()) ? publishedSite(store.site) : store.site;
    previewDialog('Preview',site,site.pages.some(function(p){return p.kind===S.rv.page;}) ? S.rv.page : 'home');
  }

  function publicationState(){
    if(S.publication && S.publication.running)return 'Publishing';
    if(store.site.meta.status==='demo-published')return S.publishedSnapshot && S.publishedSnapshot!==JSON.stringify(store.site)?'Unpublished changes':'Published (demo)';
    return 'Draft';
  }
  function motionEnabled(){
    return !NS.reducedMotion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function fillProgress(fill,value,total){
    var next=(value/total*100)+'%', previous=fill.style.width;
    if(previous===next)return;
    var moving=!!previous && motionEnabled();
    fill.classList.toggle('is-moving',moving);
    fill.style.width=next;
    // Sweep once on forward progress, never on redraw or when resuming.
    if(moving && parseFloat(next)>parseFloat(previous) && fill.animate){
      fill.animate([{backgroundPosition:'100% 0%, 0% 0%'},{backgroundPosition:'0% 0%, 0% 0%'}],
        {duration:560,easing:'ease-in-out'});
    }
  }
  function updatePublicationPanel(t){
    var panel=$('.publication-dialog .task-progress');
    if(!panel)return;
    var fill=$('.task-track i',panel);
    if(!fill)return;
    fillProgress(fill,t.n,t.items.length);
    $('.task-head span',panel).textContent=t.n+' / '+t.items.length;
    panel.querySelectorAll('.task-row').forEach(function(row,index){
      row.classList.toggle('task-active',index===t.n);
      row.classList.toggle('task-done',index<t.n);
    });
    if(!t.running){
      var finish=function(){
        if(panel.isConnected && S.publication===t)panel.innerHTML=taskMarkup(t);
      };
      if(motionEnabled())setTimeout(finish,480);else finish();
    }
  }
  function taskMarkup(t) {
    if (t.n===t.items.length) return '<div class="publication-success" role="status"><span>'+I('check')+'</span><h3>Your website is ready</h3>'+
      '<button class="btn publish-primary task-view" data-task-view="published">View my website</button></div>';
    return '<div class="task-head" role="status"><strong>Publishing your website</strong><span>'+t.n+' / '+t.items.length+'</span></div>'+
      '<div class="task-track"><i style="width:'+Math.round(t.n/t.items.length*100)+'%"></i></div>'+
      t.items.map(function(label,index){
        var state=index<t.n?'task-done':index===t.n?'task-active':'';
        return '<div class="task-row '+state+'"><span class="task-check" aria-hidden="true"></span>'+esc(label)+'</div>';
      }).join('');
  }
  function reviewPublication(){
    if (S.busy) return;
    if (publicationState()==='Publishing' || publicationState()==='Published (demo)') return launchDemo();
    if (S.visualGuide) return changeGuideStep(4);
    if (setupPending() && !isReviewStep(F())) return;
    if(S.rv.collapsed || (mobile() && !S.rv.chatOpen)) focusAI();
    if (!setupPending() && !$('#msgs .draft-ready')) addMsg({r:'a',t:'',card:{type:'ready'}});
    var list=$('#msgs [data-publish-pages]');
    if(list){list.open=true;$('summary',list).focus();list.scrollIntoView({block:'nearest'});}
  }
  function launchDemo(){
    if ($('.publication-dialog') || S.busy) return;
    if (isReviewStep(F())) return prepareSite();
    if (setupPending()) return;
    if (!$('#pagePicker').hidden) togglePicker(false);
    if (S.publication && S.publication.running) return showPublication(S.publication);
    var items=['Preparing your website','Checking selected pages','Setting up hosting','Securing your website','Publishing your website'];
    var complete=publicationState()==='Published (demo)';
    var t={n:complete?items.length:0,items:items,running:!complete,snapshot:JSON.stringify(store.site)};
    S.publication=t;
    showPublication(t);
    if (complete) return;
    renderBar();
    function advancePublication(){
      if (S.publication!==t || !t.running) return;
      t.n++;
      if (t.n===items.length) {
        t.running=false;
        var published=JSON.parse(t.snapshot);
        published.meta.status='demo-published';
        S.publishedSnapshot=JSON.stringify(published);
        store.apply({type:'setMeta',values:{status:'demo-published'}},'Simulated publication');
        if (!S.visualGuide) addMsg({r:'a',t:'Your demo website is ready.'});
        persistChat();renderBar();
        announce('Demo publication complete.');
      } else setTimeout(advancePublication,NS.reducedMotion?100:650);
      updatePublicationPanel(t);
    }
    setTimeout(advancePublication,NS.reducedMotion?100:650);
  }
  function publicationLabel() {
    var state = publicationState();
    if (state === 'Publishing') return 'View progress';
    if (state === 'Published (demo)') return 'View publication';
    return state === 'Unpublished changes' ? 'Publish changes' : 'Publish website';
  }
  function showPublication(t){
    var d=extensionDialog('Website publication','<p class="muted">Demo only. Your site stays private.</p><div class="task-progress">'+taskMarkup(t)+'</div><div class="dlg__acts"><button class="btn" data-ext-close>Back to editor</button></div>', 'publication-dialog');
    d.node.addEventListener('click',function(e){
      if (!e.target.closest('[data-task-view]')) return;
      var snapshot=S.publishedSnapshot?JSON.parse(S.publishedSnapshot):store.site;
      d.close();
      previewDialog('Published website · Simulation',publishedSite(snapshot),'home');
    });
  }
  function openConfirm() {
    var site = store.site, opener = document.activeElement;
    var wrap = document.createElement('div'); wrap.className = 'scrim';
    wrap.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><h2 id="dlgT">Save your site as a draft?</h2>' +
      '<dl><dt>Pages</dt><dd>' + esc(site.pages.map(function (x) { return x.title; }).join(', ')) + '</dd><dt>Goal</dt><dd>' + esc(goalTitle(site.meta.recipe)) + '</dd><dt>Style</dt><dd>' + esc(NS.PRESET_META[site.meta.stylePreset].name) + '</dd><dt>Address</dt><dd>' + esc(site.settings.subdomain) + '</dd></dl>' +
      '<p class="muted" style="margin:0">Nothing is published. Your site stays a draft until you publish it. Sample properties are replaced by your IDX listings.</p>' +
      '<div class="dlg__acts"><button type="button" class="btn" data-dlg="cancel">Keep editing</button><button type="button" class="btn btn--primary" data-dlg="ok">Save draft</button></div></div>';
    document.body.appendChild(wrap);
    var dlg = wrap.querySelector('.dlg');
    function close() { wrap.remove(); if (opener) opener.focus(); }
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = dlg.querySelectorAll('button'); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) return close();
      var b = e.target.closest('[data-dlg]'); if (!b) return;
      if (b.getAttribute('data-dlg') === 'cancel') return close();
      if (b.getAttribute('data-dlg') === 'ok') {
        b.disabled = true; b.textContent = 'Saving\u2026';
        setTimeout(function () {
          try { store.apply({ type: 'setMeta', values: { status: 'draft-created' } }, 'Create draft'); } catch (err) { /* nada */ }
          dlg.innerHTML = '<div class="done"><svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle class="fill" cx="12" cy="12" r="12"/><path d="M7.5 12.3l3 3 6-6.3"/></svg><h2 id="dlgT" tabindex="-1">Draft saved</h2><p class="muted" style="margin:0">Simulated in this prototype: nothing was saved to a server or published.</p><div class="dlg__acts"><button type="button" class="btn btn--primary" data-dlg="cancel">Back to review</button></div></div>';
          dlg.querySelector('h2').focus(); announce('Draft saved (simulated).');
        }, NS.reducedMotion ? 100 : 900);
      }
    });
    wrap.querySelector('[data-dlg="ok"]').focus();
  }

  var toastT;
  function toast(t, undo) {
    var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t;
    if (undo) { var b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn'; b.textContent = 'Undo'; b.addEventListener('click', function () { doUndo(); el.remove(); }); el.appendChild(b); }
    clearTimeout(toastT); toastT = setTimeout(function () { el.remove(); }, undo ? 5000 : 2600);
  }


  /* ── Brokerage AI website assistant (directory and MLS adapters return demo data) ── */
  var SETUP_STEPS = [
    ['agent', 'Confirm profile', 'user', 'Change my details'],
    ['photo', 'Choose photo', 'image', 'Change the photo'],
    ['listings', 'Select listings', 'home', 'Change listings'],
    ['domain', 'Choose address', 'globe', 'Change address'],
    ['confirm', 'Review & create', 'eye']
  ];
  var LISTING_OPTS = [['Brokerage listings', 'Brokerage listings'], ['My listings', 'My listings'], ['Custom filter', 'Custom filter']];
  function setStatus(label) {
    S.aiStatus = label;
    var st = $('#aiThinking .ai-thinking__text'); if (st) st.textContent = label;
  }
  function F() { return S.setupFlow; }
  function setupPending() { return !!(S.setupFlow && S.setupFlow.step !== 'complete'); }
  function fieldLabel(k) { return ({ email: 'email address', phone: 'phone number', name: 'full name' })[k] || k; }
  function setupAsk(step, msg, options, placeholder) {
    var f = F(), m = typeof msg === 'string' ? { r: 'a', t: msg } : Object.assign({ r: 'a' }, msg);
    f.step = step; f.options = options || []; f.placeholder = placeholder || 'Type your answer…';
    f.lastAsk = { t: m.t, steps: m.steps || null, img: m.img || null, card:m.card||null };
    addMsg(m); renderCtx();
    var inp = $('#rvInput'); if (inp) inp.placeholder = f.placeholder;
  }
  function say(t, extra) { addMsg(Object.assign({ r: 'a', t: t }, extra || {})); }

  function startAssistant() {
    store.session=null; S.publication=null; S.publishedSnapshot=null;
    S.visualGuide=null; S.templateMode=false;
    var b = NS.BROKERAGE;
    S.answers = { fullName: 'New agent', mainMarket: b.markets[0], focus: ['luxury', 'waterfront'], clients: ['buyers', 'sellers'], goal: 'buyer-leads', tone: 'professional', style: b.preset, why: '' };
    S.lastGuideStep = null; S.pick = {}; S.msgs = []; S.ask = null; S.pending = null; S.busy = false; S.returning = false;
    S.setupFlow = { v: 1, mode: 'launch', step: 'name', options: [], done: { agent: false, photo: false, listings: false, domain: false, confirm: false }, agent: null, query: '', candidates: [], missing: [], listing: null, generated: false };
    S.rv = { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: mobile(), refining: null, prop: 0, gen: false };
    store.load(NS.compose(S.answers, { brokerage: b, profile: { name: '', firstName: '', lastName: '', email: '', phone: '', office: b.office } }));
    go('review');
    $('#rv').classList.add('workspace-welcome');
    setupAsk('name', {
      t: 'Hi! Let’s find your profile at ' + b.name + '. What’s your full name?',
      note: 'Demo profiles and listings · Try Jane Rivera'
    }, [], 'First and last name…');
    if (!mobile()) $('#rvInput').focus({ preventScroll: true });
  }

  function advance() {
    var f = F(); refreshDraftPreview();
    if (!f.done.agent) return nextMissing();
    if (!f.done.photo) return askPhoto();
    if (!f.done.listings) return askListings();
    if (!f.done.domain) return askDomain();
    askSummary();
  }

  function lookup() {
    var f = F(), b = NS.BROKERAGE;
    thinking(true); setStatus('Searching the ' + b.name + ' directory…');
    NS.Directory.search(f.query).then(function (res) {
      thinking(false);
      f.candidates = res.matches;
      if (res.status === 'found') return showMatch(res.matches[0]);
      if (res.status === 'multiple') return setupAsk('pick', 'I found ' + res.matches.length + ' agents matching “' + f.query + '”. Which one is you?', res.matches.map(function (r) { return [r.name + ' · ' + r.email, r.email]; }).concat([['None of these', 'None of these']]));
      setupAsk('not-found', 'I couldn’t find “' + f.query + '” in the ' + b.name + ' directory, so I won’t use anyone else’s details. Check the spelling, or continue and I’ll ask for the basics.', [['Search again', 'Search again'], ['Continue with my details', 'Continue with my details']]);
    }).catch(function (err) {
      thinking(false);
      setupAsk('lookup-error', 'I couldn’t reach the brokerage directory, so nothing was retrieved. ' + err.message, [['Try again', 'Try again'], ['Continue with my details', 'Continue with my details']]);
    });
  }
  function showMatch(r) {
    F().match = r;
    setupAsk('confirm-match', { t: 'I found your profile. Is this you?', card: {type:'profile',name:r.name,email:r.email,phone:r.phone,mls:r.mlsId,photo:r.photoUrl,broker:NS.BROKERAGE.name,source:'Directory profile'} }, [['Yes, that’s me', 'Yes, that is me'], ['No, that’s not me', 'No, that is not me']]);
  }
  function adopt(r) {
    var f = F();
    f.agent = { name: r.name, email: r.email || '', phone: r.phone || '', mlsId: r.mlsId || '', city: r.city || '', existingPhoto: r.photoUrl || null, photoUrl: null, photoSource: null, fromDirectory: true, recordId: r.id };
    f.missing = NS.REQUIRED_PROFILE.map(function (x) { return x[0]; }).filter(function (k) { return !NS.validField(k, f.agent[k]); });
    if (f.missing.length) say('Thanks, ' + r.name.split(' ')[0] + '. Your record is missing your ' + f.missing.map(fieldLabel).join(' and ') + ', so I’ll ask only for that.');
    else say('Thanks, ' + r.name.split(' ')[0] + '. Your profile is ready.');
    advance();
  }
  function manual() {
    var f = F();
    f.agent = { name: NS.validField('name', f.query) ? f.query : '', email: '', phone: '', mlsId: '', city: '', existingPhoto: null, photoUrl: null, photoSource: null, fromDirectory: false, recordId: null };
    f.missing = (f.agent.name ? [] : ['name']).concat(['email', 'phone']);
    say('OK. I’ll build your profile from what you tell me. I only need your ' + f.missing.map(fieldLabel).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.');
    advance();
  }
  function nextMissing() {
    var f = F();
    if (!f.missing.length) { f.done.agent = true; return advance(); }
    var k = f.missing[0];
    setupAsk('field:' + k, 'What’s your ' + fieldLabel(k) + '?', [], k === 'email' ? 'name@example.com' : k === 'phone' ? '+1 (305) 555-0100' : 'First and last name');
  }

  function askPhoto() {
    var a = F().agent;
    if (a.existingPhoto) setupAsk('photo', { t: 'Would you like to use this photo?', img: a.existingPhoto }, [['Use this photo', 'Use this photo'], ['Upload a new photo', 'Upload a new photo']]);
    else setupAsk('photo', 'There’s no headshot on file. You can upload one now, or skip it and add it later.', [['Upload a photo', 'Upload a photo'], ['Skip for now', 'Skip for now']]);
  }
  function photoDone() { var f = F(); f.done.photo = true; advance(); }
  function pickPhoto(onPhoto) {
    var report = onPhoto ? toast : say;
    var flow = F();
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp'; inp.hidden = true;
    document.body.appendChild(inp);
    inp.addEventListener('cancel', function () { inp.remove(); });
    inp.addEventListener('change', function () {
      var file = inp.files && inp.files[0]; inp.remove();
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return report('That file isn’t a JPG, PNG or WebP image. Please choose another one.');
      if (file.size > 5 * 1024 * 1024) return report('That image is larger than 5 MB. Please choose a smaller one.');
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var side = 480, k = Math.min(1, side / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var data = cv.toDataURL('image/jpeg', 0.85);
        if (onPhoto) return onPhoto(data);
        if (!flow || flow !== F() || flow.step !== 'photo') return;
        var a = flow.agent;
        a.photoUrl = data; a.photoSource = 'upload';
        addMsg({ r: 'u', t: 'New photo: ' + file.name, img: data });
        say('Got it. I’ll use your new photo. It’s stored only in this browser in this prototype.');
        photoDone();
      };
      img.onerror = function () { URL.revokeObjectURL(url); report('I couldn’t read that image. Please try another file.'); };
      img.src = url;
    });
    inp.click();
  }

  function askListings() {
    setupAsk('listings', { t: 'Which listings should your website show?', steps: [
      'Brokerage listings: all active ' + NS.BROKERAGE.name + ' inventory',
      'My listings: properties where you’re the listing agent',
      'Custom filter: a market plus an agent or office MLS ID'
    ] }, LISTING_OPTS);
  }
  function askMarket(prefix) {
    var m = NS.BROKERAGE.markets;
    setupAsk('market', (prefix || '') + 'Which market should the filter cover? This brokerage covers ' + m.join(' and ') + '.', m.map(function (x) { return [x, x]; }), 'e.g. Miami');
  }
  function askMls(prefix) {
    var a = F().agent, b = NS.BROKERAGE, opts = [];
    if (a.mlsId) opts.push(['My ID ' + a.mlsId, a.mlsId]);
    opts.push(['Office ID ' + b.officeMlsId, b.officeMlsId]);
    opts.push(['Choose another source', 'Choose another source']);
    setupAsk('mls', (prefix || '') + 'Which MLS ID should the filter use? It can be your agent ID or the office ID.', opts, 'MLS ID');
  }
  function resolveListings(req) {
    var f = F();
    thinking(true); setStatus('Checking listings in the MLS…');
    NS.Listings.resolve(req).then(function (r) {
      thinking(false);
      if (r.status === 'ok') {
        f.listing = { type: req.type, market: req.market || null, mlsId: req.mlsId || null, label: r.label, detail: r.detail, homes: r.homes };
        f.done.listings = true;
        say('Found ' + r.homes.length + ' active ' + (r.homes.length === 1 ? 'listing' : 'listings') + ' for ' + r.label + ' (' + r.detail + ').');
        return advance();
      }
      if (r.reason === 'market') return askMarket('I couldn’t find “' + req.market + '” among this brokerage’s markets. ');
      if (r.reason === 'mls-id') { f.listing = { type: 'custom', market: req.market }; return askMls('MLS ID “' + req.mlsId + '” didn’t match any agent or office in the MLS. '); }
      if (r.reason === 'no-id') return setupAsk('own-mls', 'MLS ID “' + req.mlsId + '” didn’t match any agent in the MLS. Check it, or choose another listing source.', [['Choose another source', 'Choose another source']], 'Your MLS agent ID');
      if (r.reason === 'no-listings') return setupAsk('listings', 'There are no active listings under MLS ID ' + req.mlsId + ' right now. Choose another source so your site isn’t empty.', LISTING_OPTS.filter(function (o) { return o[0] !== 'My listings'; }));
      setupAsk('mls', 'There are no listings in ' + r.market + ' for MLS ID ' + req.mlsId + '. Try another ID, another market or another source.', [['Change market', 'Change market'], ['Choose another source', 'Choose another source']], 'MLS ID');
      f.listing = { type: 'custom', market: req.market };
    }).catch(function (err) {
      thinking(false);
      f.retry = req;
      setupAsk('listings-error', 'I couldn’t reach the MLS, so no listings were loaded. ' + err.message, [['Try again', 'Try again'], ['Choose another source', 'Choose another source']]);
    });
  }

  function askDomain() {
    setupAsk('domain', 'Which address would you like? You can always decide later.', [['Use a free address','Use a free address'],['Connect my domain','Connect my domain'],['Do it later','Do it later']]);
  }
  function isReviewStep(f) {
    return !!f && (f.step === 'summary' || f.step === 'generate-error');
  }

  function askSummary() {
    var f = F();
    f.step = 'summary'; f.options = []; f.lastAsk = null; f.buildError = '';
    f.reviewBackup = null;
    f.placeholder = 'Tell me what to change…';
    renderCtx('review'); persistChat();
  }

  function websiteActions(visual) {
    var prefix = visual ? 'data-guide' : 'data-draft';
    return '<button type="button" class="btn draft-action" '+prefix+'-preview>'+I('eye')+'Preview website</button>'+
      '<button type="button" class="btn btn--primary draft-action" data-open-publication '+prefix+'-publish>'+publicationLabel()+'</button>'+
      '<p class="draft-note">Demo only. Your site stays private.</p>';
  }
  function readyMarkup() {
    return publicationOptions(false)+websiteActions(false);
  }

  // Both paths use the same contact row, field actions and page disclosure.
  function reviewEdit(key, label) {
    return '<button type="button" class="draft-edit" data-edit-review="' + key +
      '" aria-label="Edit ' + label + '" title="Edit ' + label + '">' + I('pencil') + '</button>';
  }
  function reviewRow(label, value, action) {
    return '<div class="draft-row"><div><small>' + label + '</small><strong>' + esc(value) + '</strong></div>' + (action || '') + '</div>';
  }
  function reviewProfileRow(a) {
    var photo = a.photoUrl ? '<img src="' + esc(a.photoUrl) + '" alt="">' : I('image');
    return '<div class="draft-row draft-profile"><button class="draft-photo" type="button" data-edit-review="photo" aria-label="Change profile photo" title="Change profile photo">' +
      photo + '<span>' + I('pencil') + '</span></button><div><strong>' + esc(a.name) + '</strong><span>' + esc(a.email) +
      '</span><span>' + esc(a.phone) + '</span></div>' + reviewEdit('agent','profile') + '</div>';
  }
  function reviewPages(labels, visual) {
    var title = labels.length + (labels.length === 1 ? ' page' : ' pages') + (visual ? ' in navigation' : ' included');
    var details = '<details class="draft-pages"><summary>' + title + '</summary><p>' +
      labels.map(function(label){return esc(label);}).join(' · ') + '</p></details>';
    return visual ? '<div class="draft-row draft-navigation">' + details + reviewEdit('pages','navigation pages') + '</div>' : details;
  }
  function reviewMarkup(f) {
    var site = store.site;
    var title = '<h3 class="draft-title">Review your website</h3>';
    if (!f) {
      var preset = site.meta.stylePreset, theme = NS.PRESET_DATA[preset];
      var labels = site.navigation.filter(function(n){return n.visible !== false;}).map(function(n){return n.label;});
      var fonts = theme.heading.font === theme.paragraph.font ? theme.heading.font : theme.heading.font + ' / ' + theme.paragraph.font;
      return title + reviewProfileRow(site.profile) +
        reviewRow('Listings',site.listingSource ? site.listingSource.label : 'Brokerage listings',reviewEdit('sources','listings')) +
        reviewRow('Template', NS.PRESET_META[preset].name, reviewEdit('template','template')) +
        reviewRow('Brand style', fonts, reviewEdit('brand','brand style')) +
        reviewPages(labels,true) +
        reviewRow('Domain', site.settings.customDomain || 'Decide later', reviewEdit('domain','address')) +
        publicationOptions(true) + websiteActions(true);
    }
    var listing = f.listing, count = listing.homes.length;
    var address = f.domain || (f.domainChoice === 'Decide later' ? 'Decide later' : 'Free platform address');
    return title + (f.buildError ? '<p role="alert" class="draft-error">' + esc(f.buildError) + '</p>' : '') +
      reviewProfileRow(f.agent) +
      reviewRow('Brokerage', NS.BROKERAGE.name, '<span class="draft-lock" title="Managed by your brokerage" role="img" aria-label="Managed by your brokerage"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>') +
      reviewRow('Listings', count + (count === 1 ? ' property' : ' properties') + ' · ' + listing.label, reviewEdit('listings','listings')) +
      reviewRow('Domain', address, reviewEdit('domain','address')) +
      publicationOptions(true) + websiteActions(false);
  }

  function editVisualDomain(card) {
    card.innerHTML = '<form novalidate><h3 class="draft-title">Website address</h3>' +
      '<label>Custom domain<input type="text" name="domain" placeholder="example.com" maxlength="253" value="' +
      esc(store.site.settings.customDomain || '') + '"></label><p class="draft-note">Leave this empty to decide later. DNS and hosting are not connected.</p>' +
      '<p role="alert" class="draft-error"></p><div class="draft-actions"><button type="button" class="btn" data-cancel-domain>Cancel</button>' +
      '<button type="submit" class="btn btn--primary">Save changes</button></div></form>';
    var form = $('form',card), input = $('input',form);
    watchReviewForm(form);
    $('[data-cancel-domain]',card).onclick = function(){visualGuide();};
    form.onsubmit = function(e){
      e.preventDefault();
      var domain = normDomain(input.value);
      if(input.value.trim() && !validDomain(domain)){
        $('.draft-error',form).textContent='Enter a valid domain, like example.com.';
        input.focus();return;
      }
      apply({type:'setSettings',values:{customDomain:domain}},'Change website address');
    };
    input.focus();
  }

  function revealReview(card) {
    if (!card || NS.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    card.classList.add('review-arrival');
    return true;
  }

  function renderReviewCard(f, entry) {
    var log = $('#msgs'), card = $('#draftReview');
    if (!card) {
      card = document.createElement('section');
      card.id = 'draftReview'; card.className = 'draft-card';
      card.setAttribute('aria-label','Website draft');
      log.appendChild(card);
    }
    if (f.step === 'generating') return card;
    if ($('form',card)) return card;
    card.innerHTML = reviewMarkup(f);
    var top = log.scrollTop + card.getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
    if (entry === 'review' && revealReview(card)) {
      log.scrollTo({top:top, behavior:'smooth'});
    } else {
      log.scrollTop = top;
    }
    return card;
  }

  function editReviewProfile(card, f) {
    var agent = f ? f.agent : store.site.profile;
    var fields = [['name','Full name','text'],['email','Email','email'],['phone','Phone','tel']];
    card.innerHTML = '<form novalidate><h3 class="draft-title">Edit profile</h3>' +
      fields.map(function(field){
        return '<label>' + field[1] + '<input required maxlength="' + (field[0]==='name'?60:254) +
          '" type="' + field[2] + '" name="' + field[0] + '" value="' + esc(agent[field[0]]) + '"></label>';
      }).join('') + '<p role="alert" class="draft-error"></p><div class="draft-actions"><button type="button" class="btn" data-cancel-profile>Cancel</button>' +
      '<button type="submit" class="btn btn--primary">Save changes</button></div></form>';
    var form = $('form',card);
    if (!f) {
      $('.draft-error',form).insertAdjacentHTML('beforebegin','<label>MLS agent ID<input name="mlsId" maxlength="40" value="'+esc(agent.mlsId || '')+'"></label>');
    }
    if (f) {
      $('#rvInput').readOnly = true;
      $('#rvInput').placeholder = 'Save or cancel your changes…';
      $('#rvSend').disabled = true;
    }
    function close() {
      if (!f) return visualGuide();
      form.remove(); renderCtx(); syncSend();
      $('[data-edit-review="agent"]',card).focus({preventScroll:true});
    }
    watchReviewForm(form);
    $('[data-cancel-profile]',form).onclick = close;
    form.onsubmit = function(e) {
      e.preventDefault();
      var values = {};
      for (var i=0;i<fields.length;i++) {
        var key=fields[i][0], input=form.elements.namedItem(key);
        values[key]=input.value.trim();
        if (!NS.validField(key,values[key])) {
          $('.draft-error',form).textContent='Check your ' + fieldLabel(key) + '.';
          input.focus(); return;
        }
      }
      if (!f) {
        var names = values.name.split(/\s+/);
        values.firstName = names.shift(); values.lastName = names.join(' ');
        values.mlsId=form.elements.mlsId.value.trim();
        var ops = [{type:'setProfile',values:values}];
        if (values.mlsId !== (agent.mlsId || '') && store.site.listingSource && store.site.listingSource.type==='own') {
          var source=sourceFor('own',values);
          if (!source) {
            $('.draft-error',form).textContent='No listings found. Check the MLS ID or choose brokerage listings first.';
            return;
          }
          ops.push({type:'setListingSource',source:source});
        }
        if((store.site.settings.seoTitle || '').indexOf(agent.name+' | ')===0){
          ops.push({type:'setSettings',values:{seoTitle:values.name+store.site.settings.seoTitle.slice(agent.name.length)}});
        }
        if (store.site.settings.siteName === agent.name) ops.push({type:'setSettings',values:{siteName:values.name}});
        apply(ops,'Update profile');
        return;
      }
      Object.assign(f.agent,values);
      form.remove(); refreshDraftPreview(); askSummary(); syncSend();
      $('[data-edit-review="agent"]',card).focus({preventScroll:true});
    };
    $('input',form).focus();
  }

  app.addEventListener('click',function(e) {
    if (e.target.closest('[data-open-publication]')) return launchDemo();
    var b=e.target.closest('[data-edit-review],[data-draft-preview]');
    if (!b || S.busy) return;
    if (b.hasAttribute('data-draft-preview')) return openPreview();
    if (!isReviewStep(F())) return;
    var key=b.dataset.editReview;
    if (key==='agent') return editReviewProfile($('#draftReview'),F());
    var step=SETUP_STEPS.find(function(x){return x[0]===key;});
    if (step) sendChat(step[3]);
  });

  function refreshDraftPreview(){
    var f=F();if(!f||!f.agent||!f.agent.name||f.generated)return;
    var a=f.agent,b=NS.BROKERAGE,parts=a.name.trim().split(/\s+/);
    var ctx={brokerage:b,profile:{name:a.name,firstName:parts[0],lastName:parts.slice(1).join(' '),email:a.email||'',phone:a.phone||'',city:a.city||b.markets[0],office:b.office,photoUrl:a.photoUrl||null}};
    if(f.listing&&f.listing.homes)ctx.listingSource={type:f.listing.type,label:f.listing.label,detail:f.listing.detail,homes:f.listing.homes.slice()};
    try{var ans=Object.assign({},S.answers,{fullName:a.name,mainMarket:ctx.profile.city});var draft=NS.compose(ans,ctx);['layout','styles','layoutPreset'].forEach(function(k){draft.settings[k]=store.site.settings[k];});draft.settings.accent=store.site.settings.accent || '';draft.settings.excludedPages=store.site.settings.excludedPages || [];store.load(draft);}catch(e){console.warn('Draft preview update',e);}
  }
  function siteContext() {
    var f = F(), a = f.agent, b = NS.BROKERAGE, parts = a.name.trim().split(/\s+/);
    return {
      brokerage: { id: b.id, name: b.name, office: b.office, officeMlsId: b.officeMlsId, isDemo: b.isDemo },
      profile: { name: a.name, firstName: parts[0], lastName: parts.slice(1).join(' '), email: a.email, phone: a.phone, office: b.office, city: a.city || b.markets[0], state: 'FL', zip: '', photoUrl: a.photoUrl || null, mlsId: a.mlsId || null, source: a.fromDirectory ? 'directory' : 'agent', isSample: true },
      listingSource: { type: f.listing.type, label: f.listing.label, detail: f.listing.detail, homes: f.listing.homes.slice() }
    };
  }
  function prepareSite() {
    var f=F(), card=$('#draftReview');
    if (!card || $('form',card) || S.busy) return;
    if ($('#rvInput').value.trim()) {$('#rvInput').focus();toast('Send or clear your message first.');return;}
    var ctx=siteContext(), site, answers=Object.assign({},S.answers,{style:NS.BROKERAGE.preset,fullName:ctx.profile.name,mainMarket:f.listing.market || ctx.profile.city});
    try {
      if (!NS.validField('name',ctx.profile.name) || !NS.validField('email',ctx.profile.email) || !NS.validField('phone',ctx.profile.phone)) throw new Error('Please check your contact details.');
      if (!ctx.listingSource.homes.length) throw new Error('Select a source with active listings.');
      if (/(^|[?&])fail=[^&]*\bgenerate\b/.test(location.search)) throw new Error('The page builder is unavailable.');
      site=NS.compose(answers,ctx);
      Object.assign(site.settings,store.site.settings,{siteName:ctx.profile.name});
      site.settings.customDomain=f.domain || '';
    } catch(error) {
      f.step='generate-error';f.buildError=error.message+' Your choices are saved.';
      renderCtx();persistChat();return;
    }
    f.generated=true;f.done.confirm=true;f.step='complete';f.buildError='';
    S.answers=answers;S.rv.page='home';S.rv.prop=0;S.rv.selected=null;S.rv.pop=null;
    togglePicker(false);
    card.removeAttribute('id');card.className='msg draft-card draft-ready';card.innerHTML=readyMarkup();
    S.msgs.push({r:'a',t:'',card:{type:'ready'}});
    store.load(site);syncSend();persistChat();
    launchDemo();
  }

  function setupInput(raw) {
    var text = (raw || '').trim(), f = F();
    if (!text || S.busy || f.step === 'generating') return;
    $('#rv').classList.remove('workspace-welcome');
    if (mobile()) { S.rv.chatOpen = true; $('#rv').classList.add('is-chat-open'); }
    $('#rvInput').value = ''; autoGrow($('#rvInput')); syncSend();
    if (isReviewStep(f) && (/^(?:build|create) my website$/i.test(text) || (f.step === 'generate-error' && /^try again$/i.test(text)))) return reviewPublication();
    if (isReviewStep(f) && /photo|listing|^change address$/i.test(text)) {
      f.reviewBackup = {listing:f.listing, mlsId:f.agent.mlsId};
    }
    if (f.reviewBackup && /^back to review$/i.test(text)) {
      f.listing = f.reviewBackup.listing; f.agent.mlsId = f.reviewBackup.mlsId;
      f.done.photo = f.done.listings = f.done.domain = true;
      return askSummary();
    }
    addMsg({ r: 'u', t: text });
    var low = text.toLowerCase();
    if (/\b(domain|website address)\b.*\b(later|after|change)\b/.test(low) && f.step!=='domain') {say('Yes. You can choose a platform address now and connect your own domain before publication. Let’s continue where we left off.');renderCtx();return;}
    if(f.agent && /^(?:please )?(?:change|update) my (email|phone) (?:to )?(.+)$/i.test(text)){
      var edit=text.match(/^(?:please )?(?:change|update) my (email|phone) (?:to )?(.+)$/i), key=edit[1].toLowerCase(), val=edit[2].trim();
      if(!NS.validField(key,val)){say('Please check that '+key+' and try again.');renderCtx();return;}
      f.agent[key]=val;say('I’ve updated your '+key+'. Let’s continue with '+(f.step==='photo'?'your photo':'your website setup')+'.');refreshDraftPreview();renderCtx();return;
    }
    if (!isReviewStep(f) && /^continue with my details$/.test(low)) return manual();
    if (!isReviewStep(f) && /^choose another source$/.test(low)) { f.listing = null; return askListings(); }
    if (!isReviewStep(f) && /^change market$/.test(low)) return askMarket();
    switch (f.step) {
      case 'name':
        if (!NS.validField('name', text)) return say('Please enter your first and last name.');
        f.query = text; return lookup();
      case 'not-found':
      case 'lookup-error':
        if (/^try again$/.test(low)) return lookup();
        if (/^search again$/.test(low)) return setupAsk('name', 'Type your full name again, exactly as it appears in the directory.', [], 'Your first and last name…');
        if (NS.validField('name', text)) { f.query = text; return lookup(); }
        return say('Choose one of the options, or type your full name to search again.');
      case 'pick':
        if (/^none of these$/.test(low)) return setupAsk('not-found', 'OK, none of those records is you. You can search again or continue with your details.', [['Search again', 'Search again'], ['Continue with my details', 'Continue with my details']]);
        var r = f.candidates.filter(function (c) { return low.indexOf(c.email.toLowerCase()) >= 0 || low === c.name.toLowerCase(); })[0];
        return r ? showMatch(r) : say('Please choose one of the records listed, or “None of these”.');
      case 'confirm-match':
        if (/^(yes|yep|correct|that is me|it'?s me)/.test(low)) return adopt(f.match);
        return setupAsk('not-found', 'Thanks for checking. I won’t use that record. You can search again or continue with your details.', [['Search again', 'Search again'], ['Continue with my details', 'Continue with my details']]);
      case 'photo':
        if (/use this photo/.test(low) && f.agent.existingPhoto) { f.agent.photoUrl = f.agent.existingPhoto; f.agent.photoSource = 'directory'; say('I’ll use your directory headshot.'); return photoDone(); }
        if (/upload/.test(low)) return pickPhoto();
        if (/skip/.test(low)) { f.agent.photoUrl = null; f.agent.photoSource = null; say('No problem. The site will show your initials until you add a photo.'); return photoDone(); }
        return say('Choose one of the options to continue.');
      case 'listings':
        if (/brokerage|office/.test(low)) return resolveListings({ type: 'brokerage' });
        if (/my listings|own|mine/.test(low)) return f.agent.mlsId ? resolveListings({ type: 'own', mlsId: f.agent.mlsId }) : setupAsk('own-mls', 'Your profile has no MLS agent ID. What is it?', [['Choose another source', 'Choose another source']], 'Your MLS agent ID');
        if (/custom|filter/.test(low)) return askMarket();
        return say('Choose brokerage listings, your listings or a custom filter.');
      case 'own-mls':
        f.agent.mlsId = text.trim(); return resolveListings({ type: 'own', mlsId: f.agent.mlsId });
      case 'market':
        var mk = NS.BROKERAGE.markets.filter(function (x) { return x.toLowerCase() === low; })[0];
        if (!mk) return askMarket('I couldn’t find “' + text + '” among this brokerage’s markets. ');
        f.listing = { type: 'custom', market: mk }; return askMls();
      case 'mls':
        return resolveListings({ type: 'custom', market: f.listing && f.listing.market, mlsId: text.trim() });
      case 'listings-error':
        if (/^try again$/.test(low) && f.retry) return resolveListings(f.retry);
        return say('Choose “Try again” or another listing source.');
      case 'domain':
        if (/connect/.test(low)) return setupAsk('domain-name','Enter your domain. DNS and SSL can be configured later.', [['Do it later','Do it later']], 'example.com');
        if (!/free address|later/.test(low)) return say('Choose an address option.');
        f.domainChoice = /free/.test(low) ? 'Platform address (pending hosting)' : 'Decide later'; f.domain = ''; f.done.domain = true; return askSummary();
      case 'domain-name':
        if (/later/.test(low)) { f.domain = ''; f.domainChoice = 'Decide later'; }
        else { var domain = normDomain(text); if (!validDomain(domain)) return say('Enter a valid domain, like example.com.'); f.domain = domain; f.domainChoice = 'Custom domain'; }
        f.done.domain = true; return askSummary();
      case 'summary':
      case 'generate-error':
        if (/review my answers/.test(low)) return askSummary();
        if (/^change address$/.test(low)) { f.done.domain = false; return askDomain(); }
        if (/change my details|details|profile/.test(low)) {
          f.done.agent = false;
          return setupAsk('edit-which', 'What would you like to change?', [['Name', 'Name'], ['Email', 'Email'], ['Phone', 'Phone'], ['Keep my details','Keep my details']]);
        }
        if (/photo/.test(low)) { f.done.photo = false; return askPhoto(); }
        if (/listing/.test(low)) { f.done.listings = false; return askListings(); }
        return say('Choose pages to publish, preview your site or use a pencil to edit.');
      case 'edit-which':
        if (low === 'keep my details') { f.done.agent = true; return askSummary(); }
        var k = /mail/.test(low) ? 'email' : /phone/.test(low) ? 'phone' : /name/.test(low) ? 'name' : null;
        if (!k) return say('Choose name, email or phone.');
        f.done.agent = false; f.missing = [k]; return nextMissing();
      default:
        if (f.step.indexOf('field:') === 0) {
          var key = f.step.slice(6);
          if (!NS.validField(key, text)) return say('That doesn’t look like a valid ' + fieldLabel(key) + '. Please try again.');
          f.agent[key] = text.trim(); f.missing.shift(); return nextMissing();
        }
    }
  }

  // Fold on interaction, never on the automatic focus at launch.
  function foldJourney() {
    var panel = $('#journeyProgress');
    if (!panel || panel.hidden || panel.dataset.open === 'false') return;
    panel.dataset.open = 'false';
    renderJourney();
  }

  // The saved setup is the single source of truth, including intentional skips.
  function renderJourney() {
    var panel = $('#journeyProgress'), f = F();
    if (!panel) return;
    panel.hidden = !f || !!S.visualGuide;
    if (panel.hidden) return;
    if (f.generated) {
      panel.onclick = null;
      if (!$('.journey-finished',panel)) panel.innerHTML = '<div class="journey-finished">' + I('check') +
        '<span>Setup complete</span><small>' + completedSteps(f) + ' of ' + SETUP_STEPS.length + '</small></div>';
      return;
    }
    if (f.step === 'generating') { panel.hidden = true; return; }
    if (isReviewStep(f)) {
      panel.onclick = null;
      panel.dataset.open = 'false';
      panel.innerHTML = '<div class="review-step"><span>Review &amp; create</span><small>Step ' +
        SETUP_STEPS.length + ' of ' + SETUP_STEPS.length + '</small></div>';
      return;
    }
    var count = completedSteps(f);
    var current = SETUP_STEPS.find(function (step) { return !f.done[step[0]]; });
    var title = f.step === 'edit-which' ? 'Edit profile' : current ? current[1] : 'Review';
    var open = panel.dataset.open === 'true';
    var rows = SETUP_STEPS.map(function (step) {
      var key = step[0], done = f.done[key], active = current === step;
      var label = step[1];
      if (done && key === 'domain' && f.domainChoice === 'Decide later') label = 'Address deferred';
      if (done && key === 'photo' && !f.agent.photoUrl) label = 'Photo skipped';
      if (done && key === 'confirm') label = 'Draft created';
      var clickable = active && !S.busy;
      var content = '<span class="journey-dot">' + (done ? I('check') : '') + '</span>' +
        '<span>' + label + '</span>' + I(step[2]);
      var attrs = ' class="journey-row' + (done ? ' journey-complete' : '') + '"' + (active ? ' aria-current="step"' : '');
      return '<li>' + (clickable ? '<button type="button"' + attrs + ' data-step="' + key +
        '" aria-label="' + ('Continue ' + label) + '">' + content + '</button>' :
        '<div' + attrs + '><span class="sr-only">' + (done ? 'Completed. ' : '') + '</span>' + content + '</div>') + '</li>';
    }).join('');
    // Keep the toggle and meter mounted between replies so their transitions
    // follow real state changes, including edits and rapid direction changes.
    var card = $('.journey-card', panel);
    if (!card) {
      panel.innerHTML = '<div class="journey-card"><button type="button" class="journey-toggle" aria-controls="journeyList">' +
        '<strong>Getting started</strong><span></span>' + I('down') + '</button>' +
        '<div class="journey-status"><progress class="sr-only" aria-label="Website setup"></progress>' +
        '<span class="journey-track" aria-hidden="true"><i></i></span><div class="journey-caption"></div></div>' +
        '<div class="journey-drawer"><div><ol id="journeyList"></ol></div></div></div>';
      card = $('.journey-card', panel);
    }
    var toggle = $('.journey-toggle', card), meter = $('progress', card);
    var list = $('#journeyList', card), caption = $('.journey-caption', card);
    var changed = meter.hasAttribute('value') && meter.value !== count;
    card.classList.toggle('is-folded', !open);
    toggle.setAttribute('aria-expanded', String(open));
    $('span', toggle).textContent = count + ' of ' + SETUP_STEPS.length;
    meter.max = SETUP_STEPS.length;
    meter.value = count;
    fillProgress($('.journey-track i',card),count,meter.max);
    if (caption.textContent !== title) caption.textContent = title;
    if (changed) {
      var counter = $('span', toggle);
      if (counter.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        counter.animate([{transform:'scale(1.1)'}, {transform:'scale(1)'}], {duration:240,easing:'ease-out'});
      }
    }
    list.setAttribute('aria-hidden', String(!open));
    list.toggleAttribute('inert', !open);
    if (list.lastRows !== rows) {
      list.innerHTML = rows;
      list.lastRows = rows;
    }
    panel.onclick = function (e) {
      var button = e.target.closest('button');
      if (!button) return;
      var key = button.dataset.step;
      if (!key) {
        var log = $('#msgs'), pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 12;
        panel.dataset.open = String(!open);
        renderJourney();
        $('.journey-toggle', panel).focus({preventScroll:true});
        if (pinned) {
          log.scrollTop = log.scrollHeight;
          // Keep the last reply in view as the drawer takes up space.
          if (open && window.ResizeObserver) {
            var previousHeight = log.clientHeight;
            var watcher = new ResizeObserver(function () {
              if (log.scrollHeight - log.scrollTop - previousHeight > 12) return watcher.disconnect();
              log.scrollTop = log.scrollHeight;
              previousHeight = log.clientHeight;
            });
            watcher.observe(log);
            setTimeout(function () { watcher.disconnect(); }, 320);
          }
        }
        return;
      }
      if (S.busy) return;
      panel.dataset.open = 'false';
      renderJourney();
      var target = $('#inlineChoices button') || $('#rvInput');
      if (target) target.focus();
    };
  }

  function renderSetupCtx(c, entry) {
    var f = F();
    c.innerHTML=''; c.onclick=null;
    var old=$('#inlineChoices'); if(old) old.remove();
    if ($('#draftReview form') && isReviewStep(f)) return;
    $('#rvInput').readOnly = f.step === 'generating';
    if (isReviewStep(f) || f.step === 'generating') {
      $('#rvInput').placeholder = f.step === 'generating' ? 'Creating your draft…' : 'Tell me what to change…';
      renderReviewCard(f, entry);
      return;
    }
    var previous=$('#draftReview'); if(previous) previous.remove();
    var replies = f.options.slice();
    if (f.reviewBackup) replies.push(['Back to review','Back to review']);
    var opts = S.busy || !replies.length ? '' : '<div class="sugs" aria-label="Suggested replies">' +
      replies.map(function(o) {
        return '<button type="button" class="sug setup-choice" data-prompt="' + esc(o[1]) +
          '"><span class="choice-radio" aria-hidden="true"></span><span>' + esc(o[0]) +
          '</span></button>';
      }).join('') + '</div>';
    var log=$('#msgs'); if(opts && log){var choices=document.createElement('div'); choices.id='inlineChoices'; choices.className='inline-choices'; choices.innerHTML=opts; choices.onclick=function(e){var b=e.target.closest('[data-prompt]'); if(b) sendChat(b.dataset.prompt);}; log.appendChild(choices);
      // Show the question first when its answer card is taller than the viewport.
      var question = choices.previousElementSibling;
      log.scrollTop = log.scrollHeight;
      if (question && question.classList.contains('msg--a')) {
        var offset = question.offsetTop - log.scrollTop;
        if (offset < 0) log.scrollTop += offset - 8;
      }
    }
    var frame=$('#frame'); if(frame) frame.classList.toggle('ai-building', S.busy);
    var inp = $('#rvInput'); if (inp) inp.placeholder = f.placeholder || 'Type your answer…';
  }
  function pendingPreview() {
    return '<div class="pv-pending"><span class="pv-pending__mark" aria-hidden="true">' + I('sparkles') + '</span><strong>Your website preview</strong><p>It appears here after you confirm your profile and listings. Branding and templates come from ' + esc(NS.BROKERAGE.name) + '.</p></div>';
  }
  function profileEdit(text) {
    var m = text.match(/^(?:please\s+)?(?:change|update|set)\s+my\s+(phone(?:\s+number)?|email(?:\s+address)?)\s+(?:to\s+)?(.+)$/i);
    if (!m) return false;
    var k = /phone/i.test(m[1]) ? 'phone' : 'email', v = m[2].trim().replace(/[.]$/, '');
    if (!NS.validField(k, v)) { done('That doesn’t look like a valid ' + fieldLabel(k) + '. Nothing was changed.'); return true; }
    var o = {}; o[k] = v;
    if (apply({ type: 'setProfile', values: o }, 'Update ' + fieldLabel(k))) done('Updated your ' + fieldLabel(k) + ' to ' + v + ' across the site.', true);
    else thinking(false);
    return true;
  }

  /* Slightly softer product chrome: fewer rules, rounder surfaces, restrained elevation. */
  
  /* API de prueba (Playwright): estado legible sin tocar la UI. */
  window.__idx = { S: S, store: store, go: go, QS: QS };
  if(location.hash==='#visual' && !S.draft){history.replaceState(null,'',location.pathname);startVisual();}else go('start');
})(window.IDXAI = window.IDXAI || {});
