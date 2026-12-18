
(function(){
const APP = document.getElementById('bdc-app');

// ---------- helpers ----------
const uid = () => Math.random().toString(36).slice(2,10);
const todayISO = () => new Date().toISOString();
function calcAge(dob){
  if(!dob) return '';
  const b = new Date(dob + "T00:00:00"); const t = new Date();
  let age = t.getFullYear()-b.getFullYear();
  const m = t.getMonth()-b.getMonth();
  if(m<0 || (m===0 && t.getDate()<b.getDate())) age--;
  return age>=0 && age<130 ? age : '';
}
function maskPhone(v){
  v = v.replace(/\D/g,'').slice(0,11);
  if(v.length>=10){const split=v.length===10?6:7;return `(${v.slice(0,2)}) ${v.slice(2,split)}-${v.slice(split)}`;}
  if(v.length>6) return `(${v.slice(0,2)}) ${v.slice(2)}`;
  if(v.length>2) return `(${v.slice(0,2)}) ${v.slice(2)}`;
  return v;
}
function maskCPF(v){
  v = v.replace(/\D/g,'').slice(0,11);
  return v.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
}
function maskCEP(v){
  v = v.replace(/\D/g,'').slice(0,8);
  if(v.length>5) return v.slice(0,5)+'-'+v.slice(5);
  return v;
}
function fmtMoney(v){
  const n = parseFloat(v);
  if(!Number.isFinite(n)) return '';
  return n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
}
function fmtDate(iso){
  if(!iso) return '';
  const d = new Date(typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso+"T00:00:00" : iso);
  return d.toLocaleDateString('pt-BR');
}
function esc(s){ return (s||'').toString().replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function safePhoto(s){ return typeof s==='string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) && s.length<=180000 ? s : ''; }
function downscaleImage(dataUrl, maxW){
  return new Promise((resolve,reject)=>{
    const img = new Image();
    img.onload = ()=>{
      const scale = Math.min(1, maxW/Math.max(img.width,img.height));
      const w = Math.max(1,Math.round(img.width*scale)), h = Math.max(1,Math.round(img.height*scale));
      const c = document.createElement('canvas'); c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      for(const q of [0.75,0.55,0.35,0.2]){
        const jpeg=c.toDataURL('image/jpeg',q);
        if(safePhoto(jpeg)) return resolve(jpeg);
      }
      reject(new Error('Foto muito grande'));
    };
    img.onerror = ()=> reject(new Error('Imagem inválida'));
    img.src = dataUrl;
  });
}
// ---------- static option lists ----------
const PECAS = ['Modinha / moda feminina','Uniformes','Jalecos','Scrubs / pijamas cirúrgicos','Hospitalar','Moda íntima','Moda praia','Moda infantil','Moda masculina','Camisetas','Calças','Bermudas / shorts','Vestidos','Saias','Blusas','Malha','Tecido plano','Ajustes e reformas'];
const MAQUINAS = ['Reta industrial','Overlock','Interlock','Galoneira','Colarete','Colarete refiladeira','Elastiqueira','Duas agulhas','Ombro a ombro','Cortar viés','Caseadeira','Botoneira','Travete','Zig-zag industrial','Doméstica','Máquina de corte'];
const MODELAGEM_TIPOS = ['Manual','Industrial','Sob medida','Interpretação de moldes','Ampliação/redução de moldes','Digital'];
const NIVEIS = ['Básico','Intermediário','Avançado','Especialista'];
const FUNCOES = ['Costureira de produção','Costureira','Pilotista','Modelista','Encarregada','Auxiliar de costura','Outra'];
const FORMAS_TRABALHO = ['CLT','Diária','Empreitada','Por produção / por peça','Freelancer','Facção em casa','Meio período','Período integral','Indiferente'];
const HORARIOS = ['Manhã','Tarde','Noite','Horário comercial','Meio período','Integral','Flexível'];
const STATUS_LIST = ['Novo cadastro','Em análise','Pré-selecionada','Entrevista agendada','Teste de costura','Aprovada','Contratada','Banco de talentos','Não selecionada'];

function emptyForm(){
  return {
    personal:{ nome:'', nascimento:'', telefone:'', email:'' },
    endereco:{ cep:'', rua:'', numero:'', complemento:'', bairro:'', cidade:'', uf:'' },
    foto:'',
    perfil:'', modelagemSabe:'', modelagemTipos:[], modelagemOutro:'',
    pecas:{}, pecasOutro:'',
    maquinas:{}, maquinasOutro:'',
    tempoFaixa:'', tempoAnos:'',
    empregos:[], referencias:[],
    formaTrabalho:[],
    trabalhandoAtualmente:'', disponivelImediato:'', dataDisponivel:'',
    horarios:[],
    pretensaoValor:'', pretensaoTipo:'', pretensaoDiaria:'', pretensaoLivre:'',
    prodMetas:'', prodPorPeca:'', prodQuantidade:'', prodEspecialidade:'',
    faccaoInteresse:'', faccaoMaquinasProprias:'', faccaoQuais:[], faccaoEspaco:'', faccaoVeiculo:'',
    transporteMeio:'', transporteVeiculo:'',
    outrasInfo:'',
    consentDados:false, consentContato:false
  };
}

// ---------- global state ----------
let state = {
  view:'home', // home, form, success, admin-login, admin
  step:1,
  form: emptyForm(),
  lastCode:'',
  admin:false,
  adminList:[],
  adminView:'dashboard', // dashboard, favoritos
  filters:{ q:'', perfil:'', peca:'', maquina:'', exp:'', uf:'', modelagem:'', disp:'', modalidade:'' },
  detailCode:null,
  smartQuery:'',
  smartResults:null,
  smartLoading:false,
  toast:''
};

function setState(patch){ state = {...state, ...patch}; render(); }
function showToast(msg){ state.toast=msg; render(); const toast=state.toast;setTimeout(()=>{if(state.toast===toast){state.toast='';APP.querySelector('[data-toast]')?.remove();}},4500); }

// Firebase: nenhum currículo é gravado em memória/localStorage como se fosse enviado.
let draft=null;
let backendPromise;
async function backend(){
  if(!adminConfigured()){
    throw new Error('Sistema em configuração. O painel está indisponível.');
  }
  if(!backendPromise) backendPromise=import('./firebase-backend.js').then(m=>m.connect(window.BDC_CONFIG.firebase)).catch(e=>{backendPromise=null; throw e;});
  return backendPromise;
}
async function saveDraft(){ draft={form:structuredClone(state.form),step:state.step}; }
async function loadDraft(){ return draft; }
async function clearDraft(){ draft=null; }
async function loadAllCandidates(){return (await backend()).list();}
async function changeCandidate(c,patch){
  try{
    const saved=await (await backend()).update(c,patch);
    state.adminList=state.adminList.map(x=>x.code===c.code?{...x,...saved}:x);
    render();
  }catch(e){ showToast('Alteração não salva. Confira a conexão e sua permissão.'); }
}
function adminConfigured(){return !!(window.BDC_CONFIG?.firebase?.apiKey && window.BDC_CONFIG?.firebase?.projectId);}
function configured(){return !!(adminConfigured() && window.BDC_CONFIG?.privacy?.controller && window.BDC_CONFIG?.privacy?.contact && window.BDC_CONFIG?.privacy?.retention);}
function privacyNotice(){
  const p=window.BDC_CONFIG?.privacy||{};
  return `<details class="notice"><summary>Privacidade e uso dos dados</summary>
  <p>Responsável: ${esc(p.controller||'A configurar')}. Os dados serão utilizados para recrutamento e contato sobre oportunidades, com acesso limitado a recrutadores autorizados. A foto é opcional. Não informe documentos ou dados de saúde. Prazo de retenção: ${esc(p.retention||'A definir antes da publicação')}. Para pedir acesso, correção, eliminação ou retirar autorização, utilize ${esc(p.contact||'o canal que será informado antes da publicação')}. O serviço usa Firebase para armazenar o currículo. O CEP pode ser consultado no ViaCEP.</p></details>`;
}
// ---------- render root ----------
function render(){
  let html = '';
  if(state.view==='home') html = viewHome();
  else if(state.view==='form') html = viewForm();
  else if(state.view==='success') html = viewSuccess();
  else if(state.view==='admin-login') html = viewAdminLogin();
  else if(state.view==='admin') html = viewAdmin();
  APP.innerHTML = html + (state.toast ? `<div data-toast role="status" style="position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--indigo);color:#fff;padding:10px 20px;border-radius:4px;font-size:13px;z-index:99;">${esc(state.toast)}</div>` : '');
  APP.querySelectorAll('.chip[data-radio],.chip[data-multi],.chip[data-emp-maq]').forEach(el=>{el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('aria-pressed',el.classList.contains('on'));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});});
  APP.querySelectorAll('input:not([type]),textarea').forEach(el=>{if(!el.hasAttribute('maxlength'))el.maxLength=el.tagName==='TEXTAREA'?500:120;});
  bindEvents();
}

// ================= HOME =================
function viewHome(){
  return `
  <div class="container" style="max-width:640px; padding-top:70px; text-align:center;">
    <div class="fh">Linha &amp; Talento · Recrutamento têxtil</div>
    <h1 style="font-size:38px; line-height:1.1;">Banco de Costureiras</h1>
    <p style="margin-top:14px; color:var(--muted); font-size:16px;">Cadastre sua experiência profissional e faça parte do nosso banco de talentos.</p>
    <div style="margin-top:34px; display:flex; flex-direction:column; gap:12px; align-items:center;">
      <button class="btn btn-primary" style="width:100%; max-width:340px; padding:15px;" id="btn-start">Cadastrar meu currículo</button>
      <button class="link-btn" id="btn-update">Já possui cadastro? Solicitar atualização</button>
    </div>
    ${!configured()?'<p class="notice">Versão de validação: o sistema ainda não recebe currículos reais.</p>':''}
    ${privacyNotice()}
    <hr class="stitch">
    <button class="link-btn" id="btn-admin" style="color:var(--muted);">Área Administrativa</button>
  </div>`;
}

// ================= FORM (multi-step) =================
const STEP_TITLES = ['Dados pessoais','Endereço','Perfil profissional','Experiência','Máquinas','Empregos anteriores','Disponibilidade e pretensão','Foto e informações adicionais','Revisão e envio'];

function viewForm(){
  const s = state.step;
  const segs = STEP_TITLES.map((t,i)=>{
    const n = i+1;
    const cls = n<s ? 'done' : (n===s ? 'now' : '');
    return `<div class="seg ${cls}"></div>`;
  }).join('');
  return `
  <div class="container">
    <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px;">
      <div class="fh">Etapa ${s} de 9</div>
      <button class="link-btn" id="btn-exit" style="color:var(--muted);">Sair</button>
    </div>
    <h2 style="margin-bottom:16px;">${STEP_TITLES[s-1]}</h2>
    <div class="steps-track">${segs}</div>
    <div class="card">${renderStep(s)}</div>
    <div style="display:flex; justify-content:space-between; margin-top:18px;">
      ${s>1 ? `<button class="btn btn-outline" id="btn-prev">Voltar</button>` : `<span></span>`}
      ${s<9 ? `<button class="btn btn-primary" id="btn-next">Continuar</button>` : `<button class="btn btn-gold" id="btn-submit">Cadastrar meu currículo</button>`}
    </div>
  </div>`;
}

function renderStep(s){
  const f = state.form;
  if(s===1) return step1(f);
  if(s===2) return step2(f);
  if(s===3) return step3(f);
  if(s===4) return step4(f);
  if(s===5) return step5(f);
  if(s===6) return step6(f);
  if(s===7) return step7(f);
  if(s===8) return step8(f);
  if(s===9) return step9(f);
  return '';
}

function step1(f){
  const age = calcAge(f.personal.nascimento);
  return `
  <label class="field"><span class="lbl req">Nome completo</span><input maxlength="120" autocomplete="name" data-bind="personal.nome" value="${esc(f.personal.nome)}"></label>
  <div class="row">
    <label class="field"><span class="lbl">Data de nascimento (opcional)</span><input type="date" data-bind="personal.nascimento" value="${esc(f.personal.nascimento)}"></label>
    <label class="field"><span class="lbl">Idade</span><input id="age-display" value="${age}" disabled></label>
  </div>
  <label class="field"><span class="lbl req">Telefone / WhatsApp</span><input type="tel" autocomplete="tel" data-bind="personal.telefone" data-mask="phone" value="${esc(f.personal.telefone)}" placeholder="(27) 99999-9999"></label>
  <label class="field"><span class="lbl">E-mail (opcional)</span><input type="email" maxlength="160" autocomplete="email" data-bind="personal.email" value="${esc(f.personal.email)}"></label>
  <p class="notice">Solicitamos apenas informações pertinentes ao processo seletivo. Não inclua documentos, dados de saúde ou informações de familiares.</p>
  `;
}

function step2(f){
  const e = f.endereco;
  return `
  <label class="field"><span class="lbl req">CEP</span><input data-bind="endereco.cep" data-mask="cep" value="${esc(e.cep)}" placeholder="00000-000" id="cep-input"></label>
  <label class="field"><span class="lbl req">Rua / Avenida</span><input data-bind="endereco.rua" value="${esc(e.rua)}"></label>
  <div class="row">
    <label class="field"><span class="lbl req">Número</span><input data-bind="endereco.numero" value="${esc(e.numero)}"></label>
    <label class="field"><span class="lbl">Complemento</span><input data-bind="endereco.complemento" value="${esc(e.complemento)}"></label>
  </div>
  <label class="field"><span class="lbl req">Bairro</span><input data-bind="endereco.bairro" value="${esc(e.bairro)}"></label>
  <div class="row">
    <label class="field"><span class="lbl req">Cidade</span><input data-bind="endereco.cidade" value="${esc(e.cidade)}"></label>
    <label class="field"><span class="lbl req">Estado / UF</span><input data-bind="endereco.uf" maxlength="2" value="${esc(e.uf)}" style="text-transform:uppercase;"></label>
  </div>
  <p style="font-size:12px; color:var(--muted);">Dica: se o CEP for encontrado automaticamente, os campos acima serão preenchidos — confira antes de continuar.</p>
  `;
}

function step3(f){
  return `
  <div class="fh">Qual é o seu perfil como costureira?</div>
  <div class="chip-wrap" style="margin-bottom:18px;">
    ${[['producao','Costureira de produção'],['sobmedida','Costureira sob medida'],['ambos','Tenho experiência nos dois perfis']].map(([v,l])=>
      `<div class="chip ${f.perfil===v?'on':''}" data-radio="perfil" data-val="${v}">${l}</div>`).join('')}
  </div>
  <p style="font-size:13px; color:var(--muted); margin-bottom:20px;">
    <b>Produção:</b> produção em quantidade, facção, linha de produção, trabalho por peça.<br>
    <b>Sob medida:</b> peças personalizadas, ajustes, reformas, confecção individual.
  </p>
  <hr class="stitch">
  <div class="fh">Possui experiência com modelagem?</div>
  <div class="chip-wrap" style="margin-bottom:14px;">
    <div class="chip ${f.modelagemSabe==='Sim'?'on':''}" data-radio="modelagemSabe" data-val="Sim">Sim</div>
    <div class="chip ${f.modelagemSabe==='Não'?'on':''}" data-radio="modelagemSabe" data-val="Não">Não</div>
  </div>
  ${f.modelagemSabe==='Sim' ? `
    <div class="fh">Qual tipo de modelagem você conhece?</div>
    <div class="chip-wrap" style="margin-bottom:12px;">
      ${MODELAGEM_TIPOS.map(t=>`<div class="chip ${f.modelagemTipos.includes(t)?'on':''}" data-multi="modelagemTipos" data-val="${t}">${t}</div>`).join('')}
      <div class="chip ${f.modelagemTipos.includes('Outro')?'on':''}" data-multi="modelagemTipos" data-val="Outro">Outro</div>
    </div>
    ${f.modelagemTipos.includes('Outro') ? `<label class="field"><span class="lbl">Informe outros conhecimentos de modelagem</span><input data-bind="modelagemOutro" value="${esc(f.modelagemOutro)}"></label>` : ''}
  ` : ''}
  `;
}

function levelPicker(groupKey, name, currentObj){
  const sel = currentObj[name];
  return `<select class="level-select" data-level="${groupKey}" data-name="${name}">
    <option value="">Nível...</option>
    ${NIVEIS.map(n=>`<option ${sel===n?'selected':''}>${n}</option>`).join('')}
  </select>`;
}

function step4(f){
  return `
  <div class="fh">Com quais tipos de peças você possui experiência?</div>
  <div class="fillist">
    ${PECAS.map(p=>`
      <div class="checkline">
        <input type="checkbox" data-check="pecas" data-val="${p}" id="pe-${p.replace(/\W/g,'')}" ${f.pecas[p]!==undefined?'checked':''}>
        <label for="pe-${p.replace(/\W/g,'')}" style="flex:1;">${p}</label>
        ${f.pecas[p]!==undefined ? levelPicker('pecas', p, f.pecas) : ''}
      </div>`).join('')}
    <div class="checkline">
      <input type="checkbox" data-check="pecasOutroFlag" id="pe-outro" ${f._pecasOutroFlag?'checked':''}>
      <label for="pe-outro">Outros</label>
    </div>
    ${f._pecasOutroFlag ? `<label class="field"><span class="lbl">Informe outras peças que sabe confeccionar</span><input data-bind="pecasOutro" value="${esc(f.pecasOutro)}"></label>` : ''}
  </div>
  <hr class="stitch">
  <div class="fh">Há quanto tempo você trabalha com costura?</div>
  <select data-bind="tempoFaixa" style="margin-bottom:12px;">
    <option value="">Selecione</option>
    ${['Menos de 1 ano','1 a 2 anos','3 a 5 anos','6 a 10 anos','11 a 20 anos','Mais de 20 anos'].map(o=>`<option ${f.tempoFaixa===o?'selected':''}>${o}</option>`).join('')}
  </select>
  <label class="field"><span class="lbl">Anos de experiência (aproximado)</span><input type="number" min="0" data-bind="tempoAnos" value="${esc(f.tempoAnos)}"></label>
  `;
}

function step5(f){
  return `
  <div class="fh">Quais máquinas de costura você sabe operar?</div>
  <div class="fillist">
    ${MAQUINAS.map(m=>`
      <div class="checkline">
        <input type="checkbox" data-check="maquinas" data-val="${m}" id="mq-${m.replace(/\W/g,'')}" ${f.maquinas[m]!==undefined?'checked':''}>
        <label for="mq-${m.replace(/\W/g,'')}" style="flex:1;">${m}</label>
        ${f.maquinas[m]!==undefined ? levelPicker('maquinas', m, f.maquinas) : ''}
      </div>`).join('')}
    <div class="checkline">
      <input type="checkbox" data-check="maquinasOutroFlag" id="mq-outro" ${f._maquinasOutroFlag?'checked':''}>
      <label for="mq-outro">Outros</label>
    </div>
    ${f._maquinasOutroFlag ? `<label class="field"><span class="lbl">Informe outras máquinas que sabe operar</span><input data-bind="maquinasOutro" value="${esc(f.maquinasOutro)}"></label>` : ''}
  </div>
  `;
}

function empregoBlock(emp, i){
  return `
  <div class="card" style="margin-bottom:14px;">
    <div style="display:flex; justify-content:space-between;"><div class="fh">Experiência ${i+1}</div><button class="btn btn-ghost btn-sm" data-rm-emprego="${i}">Remover</button></div>
    <label class="field"><span class="lbl">Nome da empresa / confecção</span><input data-emp="${i}" data-empf="empresa" value="${esc(emp.empresa)}"></label>
    <div class="row">
      <label class="field"><span class="lbl">Nome do responsável</span><input data-emp="${i}" data-empf="responsavel" value="${esc(emp.responsavel)}"></label>
      <label class="field"><span class="lbl">Telefone do responsável</span><input data-emp="${i}" data-empf="telefone" data-mask="phone" value="${esc(emp.telefone)}"></label>
    </div>
    <div class="row">
      <label class="field"><span class="lbl">Cidade</span><input data-emp="${i}" data-empf="cidade" value="${esc(emp.cidade)}"></label>
      <label class="field"><span class="lbl">Função exercida</span>
        <select data-emp="${i}" data-empf="funcao">
          <option value="">Selecione</option>
          ${FUNCOES.map(o=>`<option ${emp.funcao===o?'selected':''}>${o}</option>`).join('')}
        </select></label>
    </div>
    <div class="row">
      <label class="field"><span class="lbl">Data de entrada</span><input type="date" data-emp="${i}" data-empf="dataEntrada" value="${esc(emp.dataEntrada)}"></label>
      <label class="field"><span class="lbl">Data de saída</span><input type="date" data-emp="${i}" data-empf="dataSaida" value="${esc(emp.dataSaida)}" ${emp.atual?'disabled':''}></label>
    </div>
    <div class="checkline" style="margin-bottom:10px;">
      <input type="checkbox" data-emp="${i}" data-empf="atual" data-empcheck="1" ${emp.atual?'checked':''} id="atual-${i}">
      <label for="atual-${i}">Trabalho atualmente neste local</label>
    </div>
    <label class="field"><span class="lbl">Quais atividades realizava?</span><textarea rows="2" data-emp="${i}" data-empf="atividades">${esc(emp.atividades)}</textarea></label>
    <label class="field"><span class="lbl">Quais máquinas utilizava?</span>
      <div class="chip-wrap">
        ${MAQUINAS.map(m=>`<div class="chip ${emp.maquinasUsadas.includes(m)?'on':''}" data-emp-maq="${i}" data-val="${m}">${m}</div>`).join('')}
      </div>
    </label>
  </div>`;
}

function step6(f){
  return `
  <div class="fh">Onde você já trabalhou?</div>
  ${f.empregos.map((e,i)=>empregoBlock(e,i)).join('')}
  <button class="btn btn-outline btn-sm" id="btn-add-emprego">+ Adicionar experiência</button>
  <hr class="stitch">
  <div class="fh">Referências (opcional)</div><p style="font-size:12px;color:var(--muted)">Inclua contatos de outras pessoas somente com autorização delas.</p>
  ${f.referencias.map((r,i)=>`
    <div class="card" style="margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between;"><span></span><button class="btn btn-ghost btn-sm" data-rm-ref="${i}">Remover</button></div>
      <div class="row">
        <label class="field"><span class="lbl">Nome da pessoa</span><input data-ref="${i}" data-reff="nome" value="${esc(r.nome)}"></label>
        <label class="field"><span class="lbl">Empresa</span><input data-ref="${i}" data-reff="empresa" value="${esc(r.empresa)}"></label>
      </div>
      <div class="row">
        <label class="field"><span class="lbl">Cargo / relação profissional</span><input data-ref="${i}" data-reff="cargo" value="${esc(r.cargo)}"></label>
        <label class="field"><span class="lbl">Telefone / WhatsApp</span><input data-ref="${i}" data-reff="telefone" data-mask="phone" value="${esc(r.telefone)}"></label>
      </div>
    </div>`).join('')}
  <button class="btn btn-outline btn-sm" id="btn-add-ref">+ Adicionar referência</button>
  `;
}

function step7(f){
  const mostraProducao = f.perfil==='producao' || f.perfil==='ambos';
  return `
  <div class="fh">Como prefere trabalhar?</div>
  <div class="chip-wrap" style="margin-bottom:18px;">
    ${FORMAS_TRABALHO.map(o=>`<div class="chip ${f.formaTrabalho.includes(o)?'on':''}" data-multi="formaTrabalho" data-val="${o}">${o}</div>`).join('')}
  </div>
  <div class="row">
    <label class="field"><span class="lbl">Está trabalhando atualmente?</span>
      <select data-bind="trabalhandoAtualmente"><option value="">Selecione</option><option ${f.trabalhandoAtualmente==='Sim'?'selected':''}>Sim</option><option ${f.trabalhandoAtualmente==='Não'?'selected':''}>Não</option></select></label>
    <label class="field"><span class="lbl">Disponibilidade imediata?</span>
      <select data-bind="disponivelImediato"><option value="">Selecione</option><option ${f.disponivelImediato==='Sim'?'selected':''}>Sim</option><option ${f.disponivelImediato==='Não'?'selected':''}>Não</option></select></label>
  </div>
  ${f.disponivelImediato==='Não' ? `<label class="field"><span class="lbl">A partir de quando estará disponível?</span><input type="date" data-bind="dataDisponivel" value="${esc(f.dataDisponivel)}"></label>` : ''}
  <div class="fh">Horário disponível</div>
  <div class="chip-wrap" style="margin-bottom:18px;">
    ${HORARIOS.map(o=>`<div class="chip ${f.horarios.includes(o)?'on':''}" data-multi="horarios" data-val="${o}">${o}</div>`).join('')}
  </div>
  <hr class="stitch">
  <div class="fh">Pretensão salarial</div>
  <label class="field"><span class="lbl">Pretensão salarial mensal (R$)</span><input type="number" min="0" data-bind="pretensaoValor" value="${esc(f.pretensaoValor)}"></label>
  <label class="field"><span class="lbl">Minha preferência é receber</span>
    <select data-bind="pretensaoTipo">
      <option value="">Selecione</option>
      ${['Salário mensal','Diária','Por produção','Por peça','Empreitada','A combinar'].map(o=>`<option ${f.pretensaoTipo===o?'selected':''}>${o}</option>`).join('')}
    </select></label>
  ${f.pretensaoTipo==='Diária' ? `<label class="field"><span class="lbl">Valor pretendido da diária (R$)</span><input type="number" data-bind="pretensaoDiaria" value="${esc(f.pretensaoDiaria)}"></label>` : ''}
  ${(f.pretensaoTipo==='Por produção'||f.pretensaoTipo==='Por peça') ? `<label class="field"><span class="lbl">Expectativa / forma de pagamento desejada</span><textarea rows="2" data-bind="pretensaoLivre">${esc(f.pretensaoLivre)}</textarea></label>` : ''}
  ${mostraProducao ? `
  <hr class="stitch">
  <div class="fh">Produção</div>
  <div class="row">
    <label class="field"><span class="lbl">Já trabalhou com metas de produção?</span>
      <select data-bind="prodMetas"><option value="">Selecione</option><option ${f.prodMetas==='Sim'?'selected':''}>Sim</option><option ${f.prodMetas==='Não'?'selected':''}>Não</option></select></label>
    <label class="field"><span class="lbl">Acostumada a receber por peça produzida?</span>
      <select data-bind="prodPorPeca"><option value="">Selecione</option><option ${f.prodPorPeca==='Sim'?'selected':''}>Sim</option><option ${f.prodPorPeca==='Não'?'selected':''}>Não</option></select></label>
  </div>
  <label class="field"><span class="lbl">Facilidade em produzir grandes quantidades da mesma peça?</span>
    <select data-bind="prodQuantidade"><option value="">Selecione</option><option ${f.prodQuantidade==='Sim'?'selected':''}>Sim</option><option ${f.prodQuantidade==='Não'?'selected':''}>Não</option></select></label>
  <label class="field"><span class="lbl">Principal especialidade de produção</span><input data-bind="prodEspecialidade" value="${esc(f.prodEspecialidade)}"></label>
  ` : ''}
  <hr class="stitch">
  <div class="fh">Facção / trabalho em casa</div>
  <label class="field"><span class="lbl">Tem interesse em trabalhar com facção em casa?</span>
    <select data-bind="faccaoInteresse">
      <option value="">Selecione</option>
      <option ${f.faccaoInteresse==='Sim'?'selected':''}>Sim</option>
      <option ${f.faccaoInteresse==='Não'?'selected':''}>Não</option>
      <option ${f.faccaoInteresse==='Talvez'?'selected':''}>Talvez</option>
    </select></label>
  ${f.faccaoInteresse==='Sim' ? `
    <label class="field"><span class="lbl">Possui máquinas próprias?</span>
      <select data-bind="faccaoMaquinasProprias"><option value="">Selecione</option><option ${f.faccaoMaquinasProprias==='Sim'?'selected':''}>Sim</option><option ${f.faccaoMaquinasProprias==='Não'?'selected':''}>Não</option></select></label>
    ${f.faccaoMaquinasProprias==='Sim' ? `<label class="field"><span class="lbl">Quais máquinas possui?</span><div class="chip-wrap">${MAQUINAS.map(m=>`<div class="chip ${f.faccaoQuais.includes(m)?'on':''}" data-multi="faccaoQuais" data-val="${m}">${m}</div>`).join('')}</div></label>` : ''}
    <div class="row">
      <label class="field"><span class="lbl">Possui espaço próprio para trabalhar?</span>
        <select data-bind="faccaoEspaco"><option value="">Selecione</option><option ${f.faccaoEspaco==='Sim'?'selected':''}>Sim</option><option ${f.faccaoEspaco==='Não'?'selected':''}>Não</option></select></label>
      <label class="field"><span class="lbl">Veículo/facilidade p/ buscar e entregar produção?</span>
        <select data-bind="faccaoVeiculo"><option value="">Selecione</option><option ${f.faccaoVeiculo==='Sim'?'selected':''}>Sim</option><option ${f.faccaoVeiculo==='Não'?'selected':''}>Não</option></select></label>
    </div>
  ` : ''}
  <hr class="stitch">
  <div class="fh">Transporte</div>
  <div class="row">
    <label class="field"><span class="lbl">Como normalmente se desloca para o trabalho?</span>
      <select data-bind="transporteMeio">
        <option value="">Selecione</option>
        ${['Ônibus','Carro','Moto','Bicicleta','A pé','Aplicativo','Outro'].map(o=>`<option ${f.transporteMeio===o?'selected':''}>${o}</option>`).join('')}
      </select></label>
    <label class="field"><span class="lbl">Possui veículo próprio?</span>
      <select data-bind="transporteVeiculo">
        <option value="">Selecione</option>
        ${['Não','Moto','Carro','Outro'].map(o=>`<option ${f.transporteVeiculo===o?'selected':''}>${o}</option>`).join('')}
      </select></label>
  </div>
  `;
}

function step8(f){
  return `
  <div class="fh">Sua foto</div>
  <p style="font-size:13px; color:var(--muted); margin-bottom:12px;">Se desejar, tire uma selfie para identificação do seu currículo (opcional).</p>
  <div style="display:flex; align-items:center; gap:16px; margin-bottom:20px;">
    <div class="photo-box">${f.foto ? `<img src="${safePhoto(f.foto)}">` : '📷'}</div>
    <div>
      <input type="file" accept="image/*" capture="user" id="photo-input" style="max-width:220px;">
      <p style="font-size:11.5px; color:var(--muted); margin-top:6px;">No celular, abre a câmera. No computador, escolha um arquivo.</p>
    </div>
  </div>
  <hr class="stitch">
  <div class="fh">Outras informações</div>
  <label class="field"><span class="lbl">Conte um pouco mais sobre sua experiência, habilidades ou qualquer informação importante</span>
    <textarea rows="4" maxlength="2000" data-bind="outrasInfo">${esc(f.outrasInfo)}</textarea></label>
  <hr class="stitch">
  <div class="fh">Consentimento e privacidade</div>
  ${privacyNotice()}
  <div class="checkline" style="margin-bottom:10px; align-items:flex-start;">
    <input type="checkbox" id="consent-dados" data-consent="consentDados" ${f.consentDados?'checked':''} style="margin-top:3px;">
    <label for="consent-dados">Autorizo o armazenamento dos dados informados neste currículo e seu uso para processos de seleção e contratação, conforme a legislação aplicável de proteção de dados.</label>
  </div>
  <div class="checkline" style="align-items:flex-start;">
    <input type="checkbox" id="consent-contato" data-consent="consentContato" ${f.consentContato?'checked':''} style="margin-top:3px;">
    <label for="consent-contato">Autorizo contato por telefone e WhatsApp sobre oportunidades de trabalho.</label>
  </div>
  `;
}

function step9(f){
  const pecasSel = Object.entries(f.pecas).map(([k,v])=>`${k}${v?` — ${v}`:''}`);
  const maqSel = Object.entries(f.maquinas).map(([k,v])=>`${k}${v?` — ${v}`:''}`);
  return `
  <div class="fh">Revise seu currículo antes de enviar</div>
  <div style="display:flex; gap:16px; align-items:center; margin-bottom:16px;">
    <div class="photo-box" style="width:80px;height:80px;">${f.foto?`<img src="${safePhoto(f.foto)}">`:'📷'}</div>
    <div><h3>${esc(f.personal.nome)||'(sem nome)'}</h3><p style="color:var(--muted); font-size:13px;">${esc(f.personal.telefone)} · ${esc(f.endereco.cidade)}/${esc(f.endereco.uf)}</p></div>
  </div>
  <p style="font-size:13px;"><b>Perfil:</b> ${f.perfil==='producao'?'Costureira de produção':f.perfil==='sobmedida'?'Costureira sob medida':f.perfil==='ambos'?'Produção + sob medida':'—'}</p>
  <p style="font-size:13px; margin-top:6px;"><b>Peças:</b> ${esc(pecasSel.join(', ')||'—')}</p>
  <p style="font-size:13px; margin-top:6px;"><b>Máquinas:</b> ${esc(maqSel.join(', ')||'—')}</p>
  <p style="font-size:13px; margin-top:6px;"><b>Tempo de experiência:</b> ${esc(f.tempoFaixa||'—')}</p>
  <p style="font-size:13px; margin-top:6px;"><b>Pretensão:</b> ${f.pretensaoValor?fmtMoney(f.pretensaoValor):'—'} (${esc(f.pretensaoTipo||'—')})</p>
  <p style="font-size:12px; color:var(--muted); margin-top:14px;">Ao clicar em "Cadastrar meu currículo" seus dados serão salvos no Banco de Costureiras.</p>
  `;
}

// ---------- validation per step ----------
function validateStep(s,f){
  const errs=[];
  if(s===1){
    if(f.personal.nome.trim().length<3) errs.push('Informe o nome completo.');
    if(!/^\d{10,11}$/.test(f.personal.telefone.replace(/\D/g,''))) errs.push('Informe um telefone válido com DDD.');
    if(f.personal.nascimento && (calcAge(f.personal.nascimento)==='' || calcAge(f.personal.nascimento)<0)) errs.push('Informe uma data de nascimento válida.');
    if(f.personal.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.personal.email)) errs.push('Informe um e-mail válido.');
  }
  if(s===2){
    if(!/^\d{5}-\d{3}$/.test(f.endereco.cep)) errs.push('Informe um CEP válido.');
    for(const k of ['rua','numero','bairro','cidade','uf']) if(!f.endereco[k].trim()) errs.push('Preencha todos os campos obrigatórios de endereço.');
    if(!'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(f.endereco.uf.toUpperCase())) errs.push('Informe a UF com duas letras.');
  }
  if(s===3 && !['producao','sobmedida','ambos'].includes(f.perfil)) errs.push('Selecione seu perfil profissional.');
  if(s===7){
    for(const k of ['pretensaoValor','pretensaoDiaria','tempoAnos']) if(f[k] && (!Number.isFinite(Number(f[k])) || Number(f[k])<0 || Number(f[k])>1000000)) errs.push('Verifique valores e tempo de experiência.');
  }
  if(s===8 && !f.consentDados) errs.push('É necessário autorizar o armazenamento dos dados para continuar.');
  return [...new Set(errs)];
}

// ================= SUCCESS =================
function viewSuccess(){
  return `
  <div class="container" style="max-width:520px; text-align:center; padding-top:90px;">
    <div style="font-size:40px;">✅</div>
    <h2 style="margin-top:14px;">Currículo cadastrado com sucesso</h2>
    <p style="margin-top:10px; color:var(--muted);">Obrigado por realizar seu cadastro. Seus dados agora fazem parte do nosso Banco de Costureiras e poderão ser consultados em futuros processos seletivos.</p>
    <div class="card" style="margin-top:22px; display:inline-block; padding:14px 26px;">
      <div class="fh">Código do currículo</div>
      <div style="font-family:'Fraunces',serif; font-size:22px; font-weight:600;">${esc(state.lastCode)}</div>
    </div>
    <div style="margin-top:26px;">
      <button class="btn btn-primary" id="btn-back-home">Voltar ao início</button>
    </div>
  </div>`;
}

// ================= ADMIN LOGIN =================
function viewAdminLogin(){
  return `
  <div class="container" style="max-width:400px; padding-top:90px;">
    <div class="fh">Banco de Costureiras</div>
    <h2 style="margin-bottom:20px;">Área administrativa</h2>
    <div class="card">
      <label class="field"><span class="lbl req">E-mail</span><input id="admin-email" type="email" autocomplete="username" value=""></label>
      <label class="field"><span class="lbl req">Senha</span><input id="admin-pass" type="password" autocomplete="current-password" value=""></label>
      <p id="admin-error" style="color:var(--red); font-size:12.5px; display:none; margin-bottom:10px;">E-mail ou senha inválidos.</p>
      <button class="btn btn-primary" id="btn-admin-login" style="width:100%;">Entrar</button>
    </div>
    <p class="notice">Acesso exclusivo a administradores autorizados.</p>
    <button class="link-btn" id="btn-back-home2" style="margin-top:10px;">← Voltar</button>
  </div>`;
}

// ================= ADMIN DASHBOARD =================
function computeKPIs(list){
  const now = new Date();
  const days = n => list.filter(c=> (now - new Date(c.createdAt))/86400000 <= n).length;
  return {
    total: list.length,
    producao: list.filter(c=>c.perfil==='producao').length,
    sobmedida: list.filter(c=>c.perfil==='sobmedida').length,
    ambos: list.filter(c=>c.perfil==='ambos').length,
    modelagem: list.filter(c=>c.modelagemSabe==='Sim').length,
    imediata: list.filter(c=>c.disponivelImediato==='Sim').length,
    faccao: list.filter(c=>c.faccaoInteresse==='Sim').length,
    d7: days(7), d30: days(30)
  };
}

function experienceYears(c){const n=Number(c.tempoAnos);return c.tempoAnos!==""&&Number.isFinite(n)?n:({"Menos de 1 ano":0,"1 a 2 anos":1,"3 a 5 anos":3,"6 a 10 anos":6,"11 a 20 anos":11,"Mais de 20 anos":21}[c.tempoFaixa]??0);}
function applyFilters(list){
  const fl = state.filters;
  return list.filter(c=>{
    if(fl.q){
      const q = fl.q.toLowerCase();
      const empresas = (c.empregos||[]).map(e=>e.empresa).join(' ');
      const hay = [c.code, c.personal.nome, c.personal.telefone, c.endereco.cidade, c.endereco.bairro, Object.keys(c.pecas||{}).join(' '), Object.keys(c.maquinas||{}).join(' '), empresas].join(' ').toLowerCase();
      if(!hay.includes(q)) return false;
    }
    if(fl.perfil && c.perfil!==fl.perfil) return false;
    if(fl.peca && !(c.pecas && c.pecas[fl.peca]!==undefined)) return false;
    if(fl.maquina && !(c.maquinas && c.maquinas[fl.maquina]!==undefined)) return false;
    if(fl.uf && (c.endereco.uf||'').toUpperCase()!==fl.uf.toUpperCase()) return false;
    if(fl.modelagem && c.modelagemSabe!==fl.modelagem) return false;
    if(fl.disp==='Imediata' && c.disponivelImediato!=='Sim') return false;
    if(fl.disp==='Trabalhando' && c.trabalhandoAtualmente!=='Sim') return false;
    if(fl.modalidade && !(c.formaTrabalho||[]).includes(fl.modalidade)) return false;
    if(fl.exp){
      const anos = experienceYears(c);
      if(fl.exp==='<1' && !(anos<1)) return false;
      if(fl.exp==='1-2' && !(anos>=1&&anos<=2)) return false;
      if(fl.exp==='3-5' && !(anos>=3&&anos<=5)) return false;
      if(fl.exp==='6-10' && !(anos>=6&&anos<=10)) return false;
      if(fl.exp==='10+' && !(anos>10)) return false;
    }
    return true;
  });
}

function perfilLabel(p){ return p==='producao'?'Produção':p==='sobmedida'?'Sob medida':p==='ambos'?'Produção + sob medida':'—'; }

function viewAdmin(){
  const all = state.adminList;
  const filtered = applyFilters(all);
  const kpi = computeKPIs(all);
  const favs = all.filter(c=>c.favorito);
  const rows = state.adminView==='favoritos' ? favs : filtered;

  return `
  <div class="topbar">
    <div><span class="fh" style="margin:0;">Banco de Costureiras</span><h3 style="font-size:17px;">Painel administrativo</h3></div>
    <div style="display:flex; gap:10px;">
      <button class="btn btn-ghost btn-sm" id="btn-view-fav">⭐ Favoritas (${favs.length})</button>
      <button class="btn btn-ghost btn-sm" id="btn-view-dash">Painel</button>
      <button class="btn btn-outline btn-sm" id="btn-admin-logout">Sair</button>
    </div>
  </div>
  <div class="container wide">
    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:10px; margin-bottom:22px;">
      ${[['Total de currículos',kpi.total],['Produção',kpi.producao],['Sob medida',kpi.sobmedida],['Produção + sob medida',kpi.ambos],['Sabem modelagem',kpi.modelagem],['Disponíveis já',kpi.imediata],['Interessadas em facção',kpi.faccao],['Últimos 7 dias',kpi.d7],['Últimos 30 dias',kpi.d30]]
        .map(([l,n])=>`<div class="kpi"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('')}
    </div>

    <div class="card" style="margin-bottom:20px;">
      <div class="fh">Busca por compatibilidade</div><p style="font-size:12px;color:var(--muted);margin-bottom:10px">Sugestão por critérios profissionais identificados no texto. Não é uma decisão automática de contratação.</p>
      <div class="row" style="align-items:flex-start;">
        <textarea rows="2" id="smart-input" placeholder="Ex: preciso de uma costureira de produção que saiba reta, overlock e colarete, tenha experiência com scrubs e more em Cariacica.">${esc(state.smartQuery)}</textarea>
        <button class="btn btn-gold" id="btn-smart-search" style="flex:0 0 auto; align-self:flex-start;" ${state.smartLoading?'disabled':''}>${state.smartLoading?'Buscando...':'Buscar'}</button>
      </div>
      ${state.smartResults ? renderSmartResults(state.smartResults, all) : ''}
    </div>

    <div class="card" style="margin-bottom:20px;">
      <div class="row" style="margin-bottom:4px;">
        <input id="f-q" placeholder="Buscar por nome, telefone, cidade, máquina, peça, empresa ou código..." value="${esc(state.filters.q)}">
      </div>
      <div class="row" style="margin-top:10px;">
        <select id="f-perfil"><option value="">Perfil (todos)</option><option value="producao" ${state.filters.perfil==='producao'?'selected':''}>Produção</option><option value="sobmedida" ${state.filters.perfil==='sobmedida'?'selected':''}>Sob medida</option><option value="ambos" ${state.filters.perfil==='ambos'?'selected':''}>Ambos</option></select>
        <select id="f-peca"><option value="">Tipo de peça (todos)</option>${PECAS.map(p=>`<option ${state.filters.peca===p?'selected':''}>${p}</option>`).join('')}</select>
        <select id="f-maquina"><option value="">Máquina (todas)</option>${MAQUINAS.map(m=>`<option ${state.filters.maquina===m?'selected':''}>${m}</option>`).join('')}</select>
        <select id="f-exp"><option value="">Experiência (todas)</option>
          <option value="<1" ${state.filters.exp==='<1'?'selected':''}>Menos de 1 ano</option>
          <option value="1-2" ${state.filters.exp==='1-2'?'selected':''}>1–2 anos</option>
          <option value="3-5" ${state.filters.exp==='3-5'?'selected':''}>3–5 anos</option>
          <option value="6-10" ${state.filters.exp==='6-10'?'selected':''}>6–10 anos</option>
          <option value="10+" ${state.filters.exp==='10+'?'selected':''}>Mais de 10 anos</option>
        </select>
      </div>
      <div class="row" style="margin-top:10px;">
        <input id="f-uf" placeholder="UF" maxlength="2" value="${esc(state.filters.uf)}">
        <select id="f-modelagem"><option value="">Modelagem (todas)</option><option value="Sim" ${state.filters.modelagem==='Sim'?'selected':''}>Sabe modelagem</option><option value="Não" ${state.filters.modelagem==='Não'?'selected':''}>Não sabe</option></select>
        <select id="f-disp"><option value="">Disponibilidade (todas)</option><option value="Imediata" ${state.filters.disp==='Imediata'?'selected':''}>Imediata</option><option value="Trabalhando" ${state.filters.disp==='Trabalhando'?'selected':''}>Trabalhando</option></select>
        <select id="f-modalidade"><option value="">Modalidade (todas)</option>${FORMAS_TRABALHO.map(m=>`<option ${state.filters.modalidade===m?'selected':''}>${m}</option>`).join('')}</select>
      </div>
      <div style="margin-top:10px; display:flex; gap:10px;">
        <button class="btn btn-outline btn-sm" id="btn-clear-filters">Limpar filtros</button>
        <button class="btn btn-outline btn-sm" id="btn-export-csv">Exportar CSV (${rows.length})</button>
      </div>
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
        <h3 style="font-size:15px;">${state.adminView==='favoritos'?'Candidatas favoritas':'Currículos'} (${rows.length})</h3>
      </div>
      ${rows.length===0 ? `<div class="empty">Nenhum currículo encontrado.</div>` : `
      <div style="overflow-x:auto;">
      <table>
        <thead><tr><th></th><th>Código</th><th>Nome</th><th>Idade</th><th>Cidade</th><th>Perfil</th><th>Exp.</th><th>Pretensão</th><th>Disp.</th><th>Status</th><th>Cadastro</th><th></th></tr></thead>
        <tbody>
          ${rows.map(c=>`
            <tr>
              <td><img class="avatar" src="${safePhoto(c.foto)}" onerror="this.style.visibility='hidden'"></td>
              <td>${esc(c.code)}</td>
              <td>${esc(c.personal.nome)}</td>
              <td>${calcAge(c.personal.nascimento)}</td>
              <td>${esc(c.endereco.cidade)}/${esc(c.endereco.uf)}</td>
              <td>${perfilLabel(c.perfil)}</td>
              <td>${esc(c.tempoFaixa||'—')}</td>
              <td>${c.pretensaoValor?fmtMoney(c.pretensaoValor):'—'}</td>
              <td>${c.disponivelImediato==='Sim'?'<span class="badge green">Imediata</span>':'—'}</td>
              <td><select class="status-select" data-status-code="${esc(c.code)}" style="font-size:12px; padding:4px 6px;">${STATUS_LIST.map(s=>`<option ${c.status===s?'selected':''}>${s}</option>`).join('')}</select></td>
              <td>${fmtDate(c.createdAt)}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-ghost btn-sm" data-view="${esc(c.code)}" title="Visualizar">👁</button>
                <button class="btn btn-ghost btn-sm" data-fav="${esc(c.code)}" title="Favoritar">${c.favorito?'★':'☆'}</button>
                <button class="btn btn-ghost btn-sm" data-wa="${esc(c.code)}" title="WhatsApp">💬</button>
                <button class="btn btn-ghost btn-sm" data-del="${esc(c.code)}" title="Excluir">🗑</button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
      </div>`}
    </div>
  </div>
  ${state.detailCode ? renderDetailModal(all.find(c=>c.code===state.detailCode)) : ''}
  `;
}

function renderSmartResults(results, all){
  if(results.error) return `<p style="color:var(--red); font-size:13px; margin-top:10px;">${esc(results.error)}</p>`;
  if(!results.ranking || results.ranking.length===0) return `<p style="font-size:13px; color:var(--muted); margin-top:10px;">Nenhuma candidata correspondente encontrada.</p>`;
  return `
  <div style="margin-top:14px;">
    <div class="fh">Melhores candidatas</div>
    ${results.ranking.map(r=>`
      <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--line);">
        <div><b>${esc(r.nome)}</b> <span style="color:var(--muted); font-size:12px;">(${esc(r.code)})</span><div style="font-size:12px; color:var(--muted);">${esc(r.criterios)}</div></div>
        <div class="badge">${esc(r.pct)}%</div>
      </div>`).join('')}
  </div>`;
}

function renderDetailModal(c){
  if(!c) return '';
  const pecasSel = Object.entries(c.pecas||{}).map(([k,v])=>`${k}${v?` (${v})`:''}`).join(', ')||'—';
  const maqSel = Object.entries(c.maquinas||{}).map(([k,v])=>`${k}${v?` (${v})`:''}`).join(', ')||'—';
  return `
  <div class="modal-bg" id="modal-bg">
    <div class="modal">
      <div id="bdc-print">
        <div style="display:flex; gap:16px; align-items:center;">
          <div class="photo-box" style="width:90px;height:90px;">${c.foto?`<img src="${safePhoto(c.foto)}">`:'📷'}</div>
          <div>
            <h2>${esc(c.personal.nome)}</h2>
            <p style="color:var(--muted); font-size:13px;">${esc(c.code)} · ${calcAge(c.personal.nascimento)} anos · ${esc(c.endereco.cidade)}/${esc(c.endereco.uf)}</p>
            <div class="badge" style="margin-top:6px;">${perfilLabel(c.perfil)}</div>
          </div>
        </div>
        <hr class="stitch">
        <p style="font-size:13px;"><b>Telefone:</b> ${esc(c.personal.telefone)} &nbsp; <b>E-mail:</b> ${esc(c.personal.email)||'—'}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Endereço:</b> ${esc(c.endereco.rua)}, ${esc(c.endereco.numero)} — ${esc(c.endereco.bairro)}, ${esc(c.endereco.cidade)}/${esc(c.endereco.uf)}</p>
        <p style="font-size:13px; margin-top:10px;"><b>Tempo de experiência:</b> ${esc(c.tempoFaixa||'—')} ${c.tempoAnos?`(~${esc(c.tempoAnos)} anos)`:''}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Peças:</b> ${esc(pecasSel)}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Máquinas:</b> ${esc(maqSel)}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Modelagem:</b> ${esc(c.modelagemSabe==='Sim' ? (c.modelagemTipos||[]).join(', ') : 'Não')}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Forma de trabalho desejada:</b> ${esc((c.formaTrabalho||[]).join(', ')||'—')}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Disponibilidade:</b> ${c.disponivelImediato==='Sim'?'Imediata':('a partir de '+fmtDate(c.dataDisponivel))}</p>
        <p style="font-size:13px; margin-top:6px;"><b>Pretensão salarial:</b> ${c.pretensaoValor?fmtMoney(c.pretensaoValor):'—'} (${esc(c.pretensaoTipo||'—')})</p>
        ${(c.empregos||[]).length ? `<div style="margin-top:10px;"><b style="font-size:13px;">Experiências anteriores:</b>${c.empregos.map(e=>`<div style="font-size:12.5px; margin-top:4px; color:var(--muted);">${esc(e.empresa)} — ${esc(e.funcao)} (${fmtDate(e.dataEntrada)} a ${e.atual?'atual':fmtDate(e.dataSaida)})</div>`).join('')}</div>` : ''}
        ${(c.referencias||[]).length ? `<div style="margin-top:10px;"><b style="font-size:13px;">Referências:</b>${c.referencias.map(r=>`<div style="font-size:12.5px; margin-top:4px; color:var(--muted);">${esc(r.nome)} — ${esc(r.empresa)} (${esc(r.telefone)})</div>`).join('')}</div>` : ''}
        ${c.outrasInfo ? `<p style="font-size:13px; margin-top:10px;"><b>Outras informações:</b> ${esc(c.outrasInfo)}</p>` : ''}
        <p style="font-size:11px; color:var(--muted); margin-top:14px;">Currículo cadastrado em: ${fmtDate(c.createdAt)} · Última atualização: ${fmtDate(c.updatedAt)}</p>
      </div>
      <hr class="stitch">
      <div class="fh">Avaliação do teste de costura</div>
      <div class="row">${Object.entries({qualidade:'Qualidade',velocidade:'Velocidade',acabamento:'Acabamento',organizacao:'Organização',maquinas:'Conhecimento das máquinas',produtividade:'Produtividade'}).map(([k,l])=>`<label class="field"><span class="lbl">${l}</span><select data-rating="${k}"><option value="">Não avaliada</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${c.avaliacao?.[k]===n?'selected':''}>${n}/5</option>`).join('')}</select></label>`).join('')}</div>
      <button class="btn btn-outline btn-sm" id="btn-save-rating" data-code="${esc(c.code)}">Salvar avaliação</button>
      <hr class="stitch">
      <div class="fh">Anotações do recrutador (não visível à candidata)</div>
      <div style="margin-bottom:10px;">
        ${(c.anotacoes||[]).map(a=>`<div style="font-size:12.5px; padding:6px 0; border-bottom:1px solid var(--line);">${esc(a.texto)} <span style="color:var(--muted);">— ${esc(a.admin)}, ${fmtDate(a.data)}</span></div>`).join('') || '<p style="font-size:12.5px; color:var(--muted);">Nenhuma anotação ainda.</p>'}
      </div>
      <div class="row">
        <input id="nota-input" maxlength="500" placeholder="Adicionar anotação...">
        <button class="btn btn-outline btn-sm" id="btn-add-nota" data-code="${esc(c.code)}" style="flex:0 0 auto;">Adicionar</button>
      </div>
      <div style="display:flex; gap:8px; margin-top:18px; flex-wrap:wrap;">
        <button class="btn btn-outline btn-sm" id="btn-print">🖨 Imprimir / PDF</button>
        <button class="btn btn-outline btn-sm" data-wa="${esc(c.code)}">💬 WhatsApp</button>
        <button class="btn btn-ghost btn-sm" id="btn-close-modal">Fechar</button>
      </div>
    </div>
  </div>`;
}

// ---------- AI-powered smart search ----------
async function runSmartSearch(query){
  state.smartLoading = true; render();
  try{
    const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const q=norm(query), has=t=>q.includes(norm(t));
    const aliases={'Reta industrial':['reta'],'Overlock':['overloque'],'Galoneira':['galoneira'],'Colarete':['colarete'],'Scrubs / pijamas cirúrgicos':['scrub','pijama cirurgico'],'Uniformes':['uniforme'],'Jalecos':['jaleco']};
    const match=t=>has(t)||(aliases[t]||[]).some(has);
    const cities=[...new Set(state.adminList.map(c=>c.endereco.cidade).filter(Boolean))].sort((a,b)=>b.length-a.length);
    const bairros=[...new Set(state.adminList.map(c=>c.endereco.bairro).filter(Boolean))].sort((a,b)=>b.length-a.length);
    const anos=q.match(/(?:pelo menos|minimo(?: de)?|mais de|com)?\s*(\d+)\s+anos?/);
    const crit={perfil:has('sob medida')&&has('producao')?'ambos':has('sob medida')?'sobmedida':has('producao')?'producao':null,maquinas:MAQUINAS.filter(match),pecas:PECAS.filter(match),cidade:cities.find(has),bairro:bairros.find(has),experienciaMinimaAnos:anos?Number(anos[1]):null,modelagem:has('modelagem')&&!has('sem modelagem'),disponibilidadeImediata:has('imediata')||has('disponivel agora'),modalidade:FORMAS_TRABALHO.find(has)};
    if(!Object.values(crit).some(v=>Array.isArray(v)?v.length:v)){state.smartResults={error:'Nenhum critério reconhecido. Use máquinas, peças, cidade, experiência ou os filtros manuais.'};state.smartLoading=false;render();return;}
    const scored = state.adminList.map(c=>{
      let score = 0, max = 0, reasons = [];
      if(crit.perfil){ max+=25; if(c.perfil===crit.perfil || c.perfil==='ambos'){ score+=25; reasons.push('perfil compatível'); } }
      if(crit.maquinas && crit.maquinas.length){ max+=30; const have = crit.maquinas.filter(m=>c.maquinas && c.maquinas[m]!==undefined); score += 30*(have.length/crit.maquinas.length); if(have.length) reasons.push('máquinas: '+have.join(', ')); }
      if(crit.pecas && crit.pecas.length){ max+=20; const have = crit.pecas.filter(p=>c.pecas && c.pecas[p]!==undefined); score += 20*(have.length/crit.pecas.length); if(have.length) reasons.push('peças: '+have.join(', ')); }
      if(crit.cidade){ max+=15; if((c.endereco.cidade||'').toLowerCase().includes(crit.cidade.toLowerCase())){ score+=15; reasons.push('cidade: '+c.endereco.cidade); } }
      if(crit.bairro){ max+=5; if((c.endereco.bairro||'').toLowerCase().includes(crit.bairro.toLowerCase())){ score+=5; reasons.push('bairro: '+c.endereco.bairro); } }
      if(crit.experienciaMinimaAnos){ max+=15; const anos=experienceYears(c); if(anos>=crit.experienciaMinimaAnos){ score+=15; reasons.push(anos+' anos de exp.'); } }
      if(crit.modelagem){ max+=10; if(c.modelagemSabe==='Sim'){ score+=10; reasons.push('sabe modelagem'); } }
      if(crit.disponibilidadeImediata){ max+=10; if(c.disponivelImediato==='Sim'){ score+=10; reasons.push('disponibilidade imediata'); } }
      if(crit.modalidade){ max+=10; if((c.formaTrabalho||[]).includes(crit.modalidade)){ score+=10; reasons.push('modalidade: '+crit.modalidade); } }
      const pct = max>0 ? Math.round((score/max)*100) : 0;
      return { code:c.code, nome:c.personal.nome, pct, criterios: reasons.join(' · ')||'sem critérios específicos' };
    }).filter(r=>r.pct>0).sort((a,b)=>b.pct-a.pct).slice(0,10);
    state.smartResults = { ranking: scored };
  }catch(e){
    state.smartResults = { error: 'Não foi possível concluir a busca inteligente agora. Tente novamente ou use os filtros manuais abaixo.' };
  }
  state.smartLoading = false; render();
}

// ---------- CSV export ----------
function csvCell(v){let t=String(v??'');if(/^[\s]*[=+@-]|^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function exportCSV(rows){
  const headers = ['Código','Nome','Idade','Telefone','Cidade','UF','Perfil','Experiência','Máquinas','Peças','Pretensão','Disponibilidade','Status','Cadastro'];
  const lines = [headers.join(';')];
  rows.forEach(c=>{
    lines.push([
      c.code, c.personal.nome, calcAge(c.personal.nascimento), c.personal.telefone,
      c.endereco.cidade, c.endereco.uf, perfilLabel(c.perfil), c.tempoFaixa,
      Object.keys(c.maquinas||{}).join(', '), Object.keys(c.pecas||{}).join(', '),
      c.pretensaoValor||'', c.disponivelImediato==='Sim'?'Imediata':'—', c.status, fmtDate(c.createdAt)
    ] .map(v=>csvCell(v)).join(';'));
  });
  const blob = new Blob(['\ufeff'+lines.join('\n')], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'banco-de-costureiras.csv'; document.body.appendChild(a); a.click(); a.remove();
}

// ================= EVENT BINDING =================
function bindEvents(){
  // HOME
  const s = id => document.getElementById(id);
  if(s('btn-start')) s('btn-start').onclick = async ()=>{
    const draft = await loadDraft();
    if(draft && confirm('Encontramos um cadastro em andamento. Deseja continuar de onde parou?')){
      setState({view:'form', form:{...emptyForm(), ...draft.form}, step: draft.step});
    } else { setState({view:'form', form: emptyForm(), step:1}); }
  };
  if(s('btn-update')) s('btn-update').onclick = ()=>{ showToast('Solicite a atualização pelo contato da política de privacidade, informando seu código.'); };
  if(s('btn-admin')) s('btn-admin').onclick = ()=> setState({view:'admin-login'});
  if(s('btn-back-home')) s('btn-back-home').onclick = ()=> setState({view:'home'});
  if(s('btn-back-home2')) s('btn-back-home2').onclick = ()=> setState({view:'home'});
  if(s('btn-exit')) s('btn-exit').onclick = async ()=>{ await saveDraft(); setState({view:'home',form:emptyForm(),step:1}); };

  // FORM generic bindings
  document.querySelectorAll('[data-bind]').forEach(elm=>{
    elm.addEventListener('input', (e)=>{
      let path = elm.getAttribute('data-bind').split('.');
      let val = elm.value;
      const mask = elm.getAttribute('data-mask');
      if(mask==='phone') val = maskPhone(val);
      if(mask==='cpf') val = maskCPF(val);
      if(mask==='cep') val = maskCEP(val);
      let obj = state.form;
      for(let i=0;i<path.length-1;i++) obj = obj[path[i]];
      obj[path[path.length-1]] = val;
      if(mask){ elm.value = val; }
      if(path.join('.')==='personal.nascimento' && s('age-display')) s('age-display').value=calcAge(val);
      if(path.join('.')==='endereco.uf') { obj[path[path.length-1]]=val.toUpperCase(); elm.value=val.toUpperCase(); }
      if(path.join('.')==='endereco.cep' && val.replace(/\D/g,'').length===8) fetchCEP(val);
    });
  });
  document.querySelectorAll('[data-radio]').forEach(elm=>{
    elm.addEventListener('click', ()=>{
      const key = elm.getAttribute('data-radio'); const val = elm.getAttribute('data-val');
      state.form[key] = state.form[key]===val ? '' : val;
      render();
    });
  });
  document.querySelectorAll('[data-multi]').forEach(elm=>{
    elm.addEventListener('click', ()=>{
      const key = elm.getAttribute('data-multi'); const val = elm.getAttribute('data-val');
      const arr = state.form[key];
      const i = arr.indexOf(val);
      if(i>-1) arr.splice(i,1); else arr.push(val);
      render();
    });
  });
  document.querySelectorAll('[data-check]').forEach(elm=>{
    elm.addEventListener('change', ()=>{
      const key = elm.getAttribute('data-check');
      if(key==='pecasOutroFlag' || key==='maquinasOutroFlag'){
        state.form['_'+key] = elm.checked; render(); return;
      }
      const val = elm.getAttribute('data-val');
      const obj = state.form[key];
      if(elm.checked) obj[val] = ''; else delete obj[val];
      render();
    });
  });
  document.querySelectorAll('[data-level]').forEach(elm=>{
    elm.addEventListener('change', ()=>{
      const group = elm.getAttribute('data-level'); const name = elm.getAttribute('data-name');
      state.form[group][name] = elm.value;
    });
  });
  if(s('btn-add-emprego')) s('btn-add-emprego').onclick = ()=>{ if(state.form.empregos.length>=3){showToast('Limite de 3 experiências.');return;} state.form.empregos.push({empresa:'',responsavel:'',telefone:'',cidade:'',funcao:'',dataEntrada:'',dataSaida:'',atual:false,atividades:'',maquinasUsadas:[]}); render(); };
  document.querySelectorAll('[data-rm-emprego]').forEach(b=> b.onclick = ()=>{ state.form.empregos.splice(+b.getAttribute('data-rm-emprego'),1); render(); });
  document.querySelectorAll('[data-emp]').forEach(elm=>{
    const i = +elm.getAttribute('data-emp'); const f = elm.getAttribute('data-empf');
    if(elm.hasAttribute('data-empcheck')){
      elm.addEventListener('change', ()=>{ state.form.empregos[i][f] = elm.checked; render(); });
    } else {
      elm.addEventListener('input', ()=>{ let v = elm.value; if(f==='telefone') v = maskPhone(v); state.form.empregos[i][f]=v; });
    }
  });
  document.querySelectorAll('[data-emp-maq]').forEach(elm=>{
    elm.addEventListener('click', ()=>{
      const i = +elm.getAttribute('data-emp-maq'); const val = elm.getAttribute('data-val');
      const arr = state.form.empregos[i].maquinasUsadas; const idx = arr.indexOf(val);
      if(idx>-1) arr.splice(idx,1); else arr.push(val); render();
    });
  });
  if(s('btn-add-ref')) s('btn-add-ref').onclick = ()=>{ if(state.form.referencias.length>=2){showToast('Limite de 2 referências.');return;} state.form.referencias.push({nome:'',empresa:'',cargo:'',telefone:''}); render(); };
  document.querySelectorAll('[data-rm-ref]').forEach(b=> b.onclick = ()=>{ state.form.referencias.splice(+b.getAttribute('data-rm-ref'),1); render(); });
  document.querySelectorAll('[data-ref]').forEach(elm=>{
    const i = +elm.getAttribute('data-ref'); const f = elm.getAttribute('data-reff');
    elm.addEventListener('input', ()=>{ let v = elm.value; if(f==='telefone') v = maskPhone(v); state.form.referencias[i][f]=v; });
  });
  document.querySelectorAll('[data-consent]').forEach(elm=>{
    elm.addEventListener('change', ()=>{ state.form[elm.getAttribute('data-consent')] = elm.checked; });
  });
  if(s('photo-input')) s('photo-input').addEventListener('change', async (e)=>{
    const file = e.target.files[0]; if(!file) return;
    if(file.size>10*1024*1024 || !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)){showToast('Escolha uma imagem válida de até 10 MB.');return;}
    const reader = new FileReader();
    reader.onload = async ()=>{ try{state.form.foto=await downscaleImage(reader.result,480);render();}catch(e){showToast('Não foi possível carregar essa imagem.');} };
    reader.readAsDataURL(file);
  });

  if(s('btn-prev')) s('btn-prev').onclick = ()=>{ setState({step: state.step-1}); saveDraft(); };
  if(s('btn-next')) s('btn-next').onclick = ()=>{
    const errs = validateStep(state.step, state.form);
    if(errs.length){ showToast(errs[0]); return; }
    setState({step: state.step+1});
    saveDraft(); window.scrollTo(0,0);
  };
  if(s('btn-submit')) s('btn-submit').onclick = async ()=>{
    const errs = Array.from({length:9},(_,i)=>validateStep(i+1,state.form)).flat();
    if(errs.length){showToast(errs[0]);return;}
    const btn=s('btn-submit'); if(btn.disabled)return;
    btn.disabled=true; btn.textContent='Enviando...';
    try{
      if(!configured()) throw new Error('O envio de currículos está temporariamente indisponível até a conclusão da configuração de privacidade.');
      const data=structuredClone(state.form);
      delete data._pecasOutroFlag; delete data._maquinasOutroFlag;
      const code=await (await backend()).submit(data);
      await clearDraft();
      state.lastCode=code;
      setState({view:'success',form:emptyForm(),step:1});
      window.scrollTo(0,0);
    } catch(e){showToast(configured()?'Não foi possível confirmar o envio. Confira sua conexão e tente novamente.':e.message);}
    finally{if(s('btn-submit')){s('btn-submit').disabled=false;s('btn-submit').textContent='Cadastrar meu currículo';}}
  };

  // ADMIN LOGIN
  if(s('btn-admin-login')) s('btn-admin-login').onclick = async ()=>{
    const btn = s('btn-admin-login'); btn.disabled = true; btn.textContent = 'Entrando...';
    try{
      const email=s('admin-email').value.trim(), pass=s('admin-pass').value;
      await (await backend()).login(email,pass);
      const list=await loadAllCandidates();
      setState({view:'admin',admin:true,adminList:list,adminView:'dashboard'});
      return;
    } catch(e){
      if(adminConfigured()){try{await (await backend()).logout();}catch{}}
      s('admin-error').textContent = adminConfigured()?'Acesso negado ou indisponível. Confira suas credenciais e autorização.':e.message;
      s('admin-error').style.display='block';
    } finally {
      if(s('btn-admin-login')){ btn.disabled=false; btn.textContent='Entrar'; }
    }
  };

  // ADMIN DASHBOARD
  if(s('btn-admin-logout')) s('btn-admin-logout').onclick = async ()=>{try{await (await backend()).logout();}finally{setState({view:'home',admin:false,adminList:[],detailCode:null,smartResults:null,smartQuery:'',filters:{q:'',perfil:'',peca:'',maquina:'',exp:'',uf:'',modelagem:'',disp:'',modalidade:''}});}};
  if(s('btn-view-fav')) s('btn-view-fav').onclick = ()=> setState({adminView:'favoritos'});
  if(s('btn-view-dash')) s('btn-view-dash').onclick = ()=> setState({adminView:'dashboard'});
  ['f-q','f-perfil','f-peca','f-maquina','f-exp','f-uf','f-modelagem','f-disp','f-modalidade'].forEach(id=>{
    if(s(id)){
      const evt = (id==='f-q'||id==='f-uf') ? 'input' : 'change';
      s(id).addEventListener(evt, ()=>{
        const key = id.replace('f-','');
        const map = {q:'q',perfil:'perfil',peca:'peca',maquina:'maquina',exp:'exp',uf:'uf',modelagem:'modelagem',disp:'disp',modalidade:'modalidade'};
        state.filters[map[key]] = s(id).value;
        const pos=s(id).selectionStart; render(); if(evt==='input'&&s(id)){s(id).focus();try{s(id).setSelectionRange(pos,pos);}catch{}}
      });
    }
  });
  if(s('btn-clear-filters')) s('btn-clear-filters').onclick = ()=>{ state.filters = {q:'',perfil:'',peca:'',maquina:'',exp:'',uf:'',modelagem:'',disp:'',modalidade:''}; render(); };
  if(s('btn-export-csv')) s('btn-export-csv').onclick = ()=>{ exportCSV(applyFilters(state.adminList).filter(c=>state.adminView!=='favoritos'||c.favorito)); };
  if(s('btn-smart-search')) s('btn-smart-search').onclick = ()=>{
    const q = s('smart-input').value.trim(); if(!q) return;
    state.smartQuery = q; runSmartSearch(q);
  };
  document.querySelectorAll('[data-view]').forEach(b=> b.onclick = ()=> setState({detailCode: b.getAttribute('data-view')}));
  document.querySelectorAll('[data-fav]').forEach(b=> b.onclick = async ()=>{
    const code = b.getAttribute('data-fav');
    const c = state.adminList.find(x=>x.code===code); await changeCandidate(c,{favorito:!c.favorito});
  });
  document.querySelectorAll('[data-wa]').forEach(b=> b.onclick = ()=>{
    const code = b.getAttribute('data-wa');
    const c = state.adminList.find(x=>x.code===code);
    if(!c.consentContato){showToast('A candidata não autorizou contato pelo WhatsApp.');return;}
    const digits = (c.personal.telefone||'').replace(/\D/g,'');
    window.open(`https://wa.me/55${digits}?text=${encodeURIComponent('Olá '+c.personal.nome+'! Vimos seu currículo no Banco de Costureiras.')}`, '_blank','noopener,noreferrer');
  });
  document.querySelectorAll('[data-del]').forEach(b=> b.onclick = async ()=>{
    const code = b.getAttribute('data-del');
    if(!confirm('Excluir este currículo permanentemente?')) return;
    try{await (await backend()).remove(state.adminList.find(c=>c.code===code));state.adminList=state.adminList.filter(c=>c.code!==code);state.detailCode=null;render();}catch(e){showToast('Não foi possível excluir.');}
  });
  document.querySelectorAll('.status-select').forEach(sel=>{
    sel.addEventListener('change', async ()=>{
      const code = sel.getAttribute('data-status-code');
      const c = state.adminList.find(x=>x.code===code); await changeCandidate(c,{status:sel.value});
    });
  });
  if(s('modal-bg')) s('modal-bg').addEventListener('click', (e)=>{ if(e.target.id==='modal-bg') setState({detailCode:null}); });
  if(s('btn-close-modal')) s('btn-close-modal').onclick = ()=> setState({detailCode:null});
  if(s('btn-print')) s('btn-print').onclick = ()=> window.print();
  if(s('btn-save-rating')) s('btn-save-rating').onclick=async()=>{
    const c=state.adminList.find(x=>x.code===s('btn-save-rating').dataset.code);
    const avaliacao={};document.querySelectorAll('[data-rating]').forEach(x=>{if(x.value)avaliacao[x.dataset.rating]=Number(x.value);});
    await changeCandidate(c,{avaliacao});
  };
  if(s('btn-add-nota')) s('btn-add-nota').onclick = async ()=>{
    const code = s('btn-add-nota').getAttribute('data-code');
    const texto = s('nota-input').value.trim(); if(!texto) return;
    const c = state.adminList.find(x=>x.code===code);
    if(texto.length>500){showToast('Limite de 500 caracteres por anotação.');return;}
    await changeCandidate(c,{anotacoes:[...(c.anotacoes||[]),{texto,admin:(await backend()).email(),data:todayISO()}].slice(-5)});
  };
}

async function fetchCEP(cep){
  try{
    const digits = cep.replace(/\D/g,'');
    const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    const d = await resp.json();
    if(!d.erro && state.view==='form' && state.form.endereco.cep.replace(/\D/g,'')===digits){
      state.form.endereco.rua = d.logradouro || state.form.endereco.rua;
      state.form.endereco.bairro = d.bairro || state.form.endereco.bairro;
      state.form.endereco.cidade = d.localidade || state.form.endereco.cidade;
      state.form.endereco.uf = d.uf || state.form.endereco.uf;
      render();
    }
  }catch(e){ /* silent fail, user fills manually */ }
}

// ---------- init ----------
render();
})();
