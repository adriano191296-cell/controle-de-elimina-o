// Nomes dos meses usados em filtros, formulários, tabela e gráficos.
const MESES = ['', 'Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MESES_ABREV = ['', 'Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

// Chave única do localStorage para salvar a base no navegador do usuário.
const STORAGE_KEY = 'sifep_eliminacao_plantas';

// Causas padronizadas exibidas no formulário, filtros, tabela e gráficos.
const CAUSAS_VALIDAS = [
  'Anel vermelho',
  'Rhynchophorus palmarum',
  'Raio',
  'Marchitez',
  'Deficiência de boro (DB)',
  'Atrofia',
  'Dano mecânico',
  'Deficiência hídrica'
];

// Mapa para corrigir grafias antigas ou sem acento que já estejam salvas/importadas.
const CAUSAS_NORMALIZADAS = {
  'anel vermelho':'Anel vermelho',
  'rhynchophorus palmarum':'Rhynchophorus palmarum',
  'raio':'Raio',
  'machitez':'Marchitez',
  'marchitez':'Marchitez',
  'deficiencia de boro(db)':'Deficiência de boro (DB)',
  'deficiencia de boro (db)':'Deficiência de boro (DB)',
  'deficiência de boro (db)':'Deficiência de boro (DB)',
  'atrofia':'Atrofia',
  'dano mecanico':'Dano mecânico',
  'dano mecânico':'Dano mecânico',
  'deficiencia hidrica':'Deficiência hídrica',
  'deficiência hídrica':'Deficiência hídrica'
};

// Base principal: carrega dados salvos ou usa exemplos iniciais para a primeira execução.
let dados = (JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || [
  {id: crypto.randomUUID(), ano:2025, mes:1, fazenda:'São José', bloco:'B-01', parcela:'P-08', quantidade:118, causa:'Anel vermelho', observacao:'Monitoramento mensal'},
  {id: crypto.randomUUID(), ano:2025, mes:2, fazenda:'São José', bloco:'B-03', parcela:'P-14', quantidade:146, causa:'Rhynchophorus palmarum', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:3, fazenda:'Copares', bloco:'B-02', parcela:'P-05', quantidade:260, causa:'Raio', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:4, fazenda:'Beira', bloco:'B-04', parcela:'P-01', quantidade:97, causa:'Marchitez', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:5, fazenda:'Vacaria', bloco:'B-10', parcela:'P-11', quantidade:164, causa:'Deficiência de boro (DB)', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:6, fazenda:'Pioera', bloco:'B-09', parcela:'P-19', quantidade:121, causa:'Atrofia', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:7, fazenda:'Boa Fama', bloco:'B-07', parcela:'P-03', quantidade:109, causa:'Dano mecânico', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:8, fazenda:'Plantio Alto', bloco:'B-06', parcela:'P-09', quantidade:88, causa:'Deficiência hídrica', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:9, fazenda:'São José', bloco:'B-11', parcela:'P-16', quantidade:153, causa:'Anel vermelho', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:10, fazenda:'Vacaria', bloco:'B-08', parcela:'P-12', quantidade:177, causa:'Rhynchophorus palmarum', observacao:''},
  {id: crypto.randomUUID(), ano:2025, mes:11, fazenda:'Pioera', bloco:'B-09', parcela:'P-20', quantidade:194, causa:'Deficiência de boro (DB)', observacao:'Mês crítico'},
  {id: crypto.randomUUID(), ano:2025, mes:12, fazenda:'Copares', bloco:'B-05', parcela:'P-07', quantidade:240, causa:'Raio', observacao:''},
]).map(normalizarRegistro);

// Guarda instâncias dos gráficos para destruir e redesenhar quando filtros mudarem.
let charts = {};

// Atalho pequeno para buscar elementos por id.
const $ = id => document.getElementById(id);

// Inicialização da aplicação depois que o HTML estiver carregado.
document.addEventListener('DOMContentLoaded', () => {
  $('dataAtual').textContent = new Date().toLocaleDateString('pt-BR');
  preencherMeses();
  bindEventos();
  atualizarFiltros();
  renderizar();
});

// Conecta botões, formulário, filtros e clique fora do modal às funções corretas.
function bindEventos(){
  $('btnAbrirCadastro').onclick = () => abrirModal();
  $('btnFechar').onclick = fecharModal;
  $('btnCancelar').onclick = fecharModal;
  $('btnLimpar').onclick = limparFiltros;
  $('formRegistro').onsubmit = salvarRegistro;
  $('btnExportarCSV').onclick = exportarCSV;
  $('btnExportarExcel').onclick = exportarExcel;
  $('btnImportar').onclick = () => $('arquivoExcel').click();
  $('arquivoExcel').onchange = importarExcel;
  $('btnLimparDados').onclick = limparBase;
  ['fAno','fMes','fFazenda','fCausa','fBusca'].forEach(id => $(id).addEventListener('input', renderizar));
  $('modal').addEventListener('click', e => { if(e.target === $('modal')) fecharModal(); });
}

// Preenche os selects de mês no filtro e no formulário.
function preencherMeses(){
  for(let i=1;i<=12;i++){
    $('fMes').innerHTML += `<option value="${i}">${MESES[i]}</option>`;
    $('mes').innerHTML += `<option value="${i}">${MESES[i]}</option>`;
  }
}

// Persiste a base atual no navegador.
function salvarLocal(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
}

// Corrige a grafia da causa de um registro sem alterar os demais campos.
function normalizarRegistro(reg){
  const {responsavel, ...registroSemResponsavel} = reg;
  return {...registroSemResponsavel, causa: normalizarCausa(reg.causa)};
}

// Padroniza acentos, maiúsculas e a grafia oficial das causas.
function normalizarCausa(causa){
  const chave = String(causa || '').trim().toLowerCase();
  return CAUSAS_NORMALIZADAS[chave] || causa || CAUSAS_VALIDAS[0];
}

// Classificação operacional baseada na quantidade eliminada.
function nivel(q){
  return q >= 180 ? 'Crítico' : q >= 140 ? 'Alto' : q >= 90 ? 'Médio' : 'Baixo';
}

// Converte o nível para uma classe CSS sem acento.
function nivelClass(q){
  return nivel(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
}

// Atualiza as opções de ano, fazenda e causa com base na base atual.
function atualizarFiltros(){
  preencherSelect('fAno', [...new Set(dados.map(d=>d.ano))].sort((a,b)=>a-b), 'Todos');
  preencherSelect('fFazenda', [...new Set(dados.map(d=>d.fazenda))].sort(), 'Todas');
  preencherSelect('fCausa', [...new Set(dados.map(d=>d.causa))].sort(), 'Todas');
}

// Recria um select mantendo a opção selecionada quando ela ainda existe.
function preencherSelect(id, valores, rotuloTodos){
  const atual = $(id).value;
  $(id).innerHTML = `<option value="todos">${rotuloTodos}</option>` + valores.map(v=>`<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`).join('');
  if([...$(id).options].some(o=>o.value == atual)) $(id).value = atual;
}

// Retorna somente os registros que obedecem aos filtros da tela.
function dadosFiltrados(){
  const ano = $('fAno').value, mes = $('fMes').value, fazenda = $('fFazenda').value, causa = $('fCausa').value;
  const busca = $('fBusca').value.trim().toLowerCase();

  return dados.filter(d =>
    (ano === 'todos' || d.ano == ano) &&
    (mes === 'todos' || d.mes == mes) &&
    (fazenda === 'todos' || d.fazenda === fazenda) &&
    (causa === 'todos' || d.causa === causa) &&
    (!busca || `${d.fazenda} ${d.bloco} ${d.parcela} ${d.causa} ${d.observacao}`.toLowerCase().includes(busca))
  ).sort((a,b)=> a.ano!==b.ano ? a.ano-b.ano : a.mes-b.mes);
}

// Fluxo central de atualização da tela.
function renderizar(){
  const lista = dadosFiltrados();
  renderKPIs(lista);
  renderTabela(lista);
  renderGraficos(lista);
}

// Calcula e exibe os indicadores superiores.
function renderKPIs(lista){
  const total = lista.reduce((s,d)=>s+d.quantidade,0);
  const meses = new Set(lista.map(d=>`${d.ano}-${d.mes}`)).size || 1;

  $('kTotal').textContent = total.toLocaleString('pt-BR');
  $('kMedia').textContent = (total/meses).toFixed(1).replace('.',',');
  $('kRegistros').textContent = lista.length;
  $('kCausa').textContent = topAgrupado(lista, 'causa')?.nome || '-';
  $('kFazenda').textContent = topAgrupado(lista, 'fazenda')?.nome || '-';
}

// Soma quantidades por um campo e retorna o maior grupo.
function topAgrupado(lista, campo){
  const map = {};
  lista.forEach(d=> map[d[campo]] = (map[d[campo]]||0) + d.quantidade);
  return Object.entries(map).map(([nome,total])=>({nome,total})).sort((a,b)=>b.total-a.total)[0];
}

// Monta a tabela de registros, escapando textos para evitar HTML vindo dos dados.
function renderTabela(lista){
  const tbody = $('tbody');

  if(!lista.length){
    tbody.innerHTML = '<tr><td colspan="8" class="empty">Nenhum registro encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = [...lista].reverse().map(d=>`
    <tr>
      <td>${MESES_ABREV[d.mes]}/${d.ano}</td>
      <td>${escapeHTML(d.fazenda)}</td>
      <td>${escapeHTML(d.bloco)}</td>
      <td>${escapeHTML(d.parcela)}</td>
      <td><strong>${d.quantidade}</strong></td>
      <td>${escapeHTML(d.causa)}</td>
      <td><span class="badge ${nivelClass(d.quantidade)}">${nivel(d.quantidade)}</span></td>
      <td><button class="btn btn-ghost" onclick="editar('${d.id}')">Editar</button> <button class="btn btn-danger" onclick="excluir('${d.id}')">Excluir</button></td>
    </tr>`).join('');
}

// Desenha todos os gráficos a partir da lista filtrada.
function renderGraficos(lista){
  Object.values(charts).forEach(c=>c.destroy());
  charts = {};

  const gridColor = 'rgba(255,255,255,.06)';
  const tickColor = '#d1d5db';
  const baseOptions = {
    responsive:true,
    plugins:{legend:{labels:{color:tickColor}}},
    scales:{
      x:{ticks:{color:tickColor},grid:{color:gridColor}},
      y:{ticks:{color:tickColor},grid:{color:gridColor},beginAtZero:true}
    }
  };

  const mensal = agruparMensal(lista);
  charts.mensal = new Chart($('chartMensal'), {
    type:'line',
    data:{labels:mensal.labels, datasets:[{label:'Plantas eliminadas',data:mensal.values,borderColor:'#e02020',backgroundColor:'rgba(224,32,32,.08)',fill:true,tension:.32,pointRadius:3}]},
    options:baseOptions
  });

  const causas = agrupar(lista,'causa',8);
  charts.causas = new Chart($('chartCausas'), {
    type:'doughnut',
    data:{labels:causas.labels,datasets:[{data:causas.values,backgroundColor:['#e02020','#c8a84b','#64748b','#75d67c','#f97316','#a855f7','#38bdf8','#f43f5e'],borderColor:'#161b22',borderWidth:3}]},
    options:{responsive:true, plugins:{legend:{position:'bottom',labels:{color:tickColor}}}}
  });

  const fazendas = agrupar(lista,'fazenda',10);
  charts.fazendas = new Chart($('chartFazendas'), {
    type:'bar',
    data:{labels:fazendas.labels,datasets:[{label:'Total',data:fazendas.values,backgroundColor:'rgba(224,32,32,.8)',borderRadius:8}]},
    options:baseOptions
  });

  const parcelas = agrupar(lista,'parcela',8);
  charts.parcelas = new Chart($('chartParcelas'), {
    type:'bar',
    data:{labels:parcelas.labels,datasets:[{label:'Total',data:parcelas.values,backgroundColor:'rgba(200,168,75,.82)',borderRadius:8}]},
    options:{...baseOptions, indexAxis:'y'}
  });
}

// Agrupa e ordena os maiores valores de um campo para alimentar gráficos.
function agrupar(lista,campo,limite){
  const map = {};
  lista.forEach(d=> map[d[campo]]=(map[d[campo]]||0)+d.quantidade);
  const arr = Object.entries(map).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,limite);

  return {labels:arr.map(x=>x.label), values:arr.map(x=>x.value)};
}

// Agrupa quantidades por ano/mês para montar a série temporal.
function agruparMensal(lista){
  const map = {};
  lista.forEach(d=>{
    const k=`${d.ano}-${String(d.mes).padStart(2,'0')}`;
    map[k]=(map[k]||0)+d.quantidade;
  });

  const keys = Object.keys(map).sort();
  return {labels:keys.map(k=>`${MESES_ABREV[+k.split('-')[1]]}/${k.split('-')[0]}`), values:keys.map(k=>map[k])};
}

// Abre o modal vazio para novo registro ou preenchido para edição.
function abrirModal(d=null){
  $('formRegistro').reset();
  $('editId').value = '';
  $('modalTitulo').textContent = 'Novo registro';
  $('ano').value = new Date().getFullYear();
  $('mes').value = new Date().getMonth()+1;

  if(d){
    $('modalTitulo').textContent='Editar registro';
    $('editId').value=d.id;
    ['ano','mes','fazenda','bloco','parcela','quantidade','causa','observacao'].forEach(k=>$(k).value=d[k] ?? '');
  }

  $('modal').classList.add('open');
}

// Fecha o modal sem alterar dados.
function fecharModal(){
  $('modal').classList.remove('open');
}

// Cria ou atualiza um registro a partir dos campos do formulário.
function salvarRegistro(e){
  e.preventDefault();

  const reg = {
    id:$('editId').value || crypto.randomUUID(),
    ano:+$('ano').value,
    mes:+$('mes').value,
    fazenda:$('fazenda').value.trim(),
    bloco:$('bloco').value.trim(),
    parcela:$('parcela').value.trim(),
    quantidade:+$('quantidade').value,
    causa:normalizarCausa($('causa').value),
    observacao:$('observacao').value.trim()
  };

  if(!reg.fazenda || !reg.bloco || !reg.parcela || !Number.isFinite(reg.quantidade)){
    toast('Preencha todos os campos obrigatórios.', true);
    return;
  }

  const idx = dados.findIndex(d=>d.id===reg.id);
  if(idx>=0) dados[idx]=reg;
  else dados.push(reg);

  salvarLocal();
  atualizarFiltros();
  renderizar();
  fecharModal();
  toast('Registro salvo com sucesso!');
}

// Funções expostas no window porque os botões da tabela chamam onclick inline.
window.editar = id => abrirModal(dados.find(d=>d.id===id));
window.excluir = id => {
  if(confirm('Deseja excluir este registro?')){
    dados = dados.filter(d=>d.id!==id);
    salvarLocal();
    atualizarFiltros();
    renderizar();
    toast('Registro excluído.');
  }
};

// Volta todos os filtros para o padrão.
function limparFiltros(){
  ['fAno','fMes','fFazenda','fCausa'].forEach(id=>$(id).value='todos');
  $('fBusca').value='';
  renderizar();
}

// Remove todos os registros da base atual sem sair nem recarregar a página.
function limparBase(){
  if(confirm('Isso apagará todos os registros salvos neste navegador. Continuar?')){
    dados = [];
    localStorage.removeItem(STORAGE_KEY);
    atualizarFiltros();
    limparFiltros();
    toast('Base apagada com sucesso.');
  }
}

// Exporta os registros filtrados em CSV compatível com Excel.
function exportarCSV(){
  const lista = dadosFiltrados();
  const linhas = [['Ano','Mes','Fazenda','Bloco','Parcela','Quantidade','Causa','Observacao']];

  lista.forEach(d=>{
    linhas.push([d.ano,MESES[d.mes],d.fazenda,d.bloco,d.parcela,d.quantidade,d.causa,d.observacao]);
  });

  const csv = linhas.map(linha=>linha.map(escaparCSV).join(',')).join('\n');
  baixarArquivo('sifep_registros.csv', '\ufeff'+csv, 'text/csv;charset=utf-8');
}

// Exporta os registros filtrados em uma planilha XLSX.
function exportarExcel(){
  const lista = dadosFiltrados().map(d=>({
    Ano:d.ano,
    Mes:MESES[d.mes],
    Fazenda:d.fazenda,
    Bloco:d.bloco,
    Parcela:d.parcela,
    Quantidade:d.quantidade,
    Causa:d.causa,
    Observacao:d.observacao
  }));

  const ws = XLSX.utils.json_to_sheet(lista);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Registros');
  XLSX.writeFile(wb, 'sifep_registros.xlsx');
}

// Cria um link temporário para baixar conteúdo gerado no navegador.
function baixarArquivo(nome, conteudo, tipo){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));
  a.download=nome;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Importa a primeira aba de um arquivo Excel/CSV e substitui a base atual.
function importarExcel(event){
  const file = event.target.files[0];
  if(!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    const wb = XLSX.read(new Uint8Array(e.target.result), {type:'array'});
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const linhas = XLSX.utils.sheet_to_json(sheet);
    const importados = linhas.map(l=> normalizarLinha(l)).filter(Boolean);

    if(!importados.length){
      toast('Nenhum dado válido encontrado na planilha.', true);
      return;
    }

    dados = importados.map(normalizarRegistro);
    salvarLocal();
    atualizarFiltros();
    limparFiltros();
    toast('Planilha importada com sucesso!');
  };

  reader.readAsArrayBuffer(file);
  event.target.value='';
}

// Converte uma linha importada para o formato interno esperado pela aplicação.
function normalizarLinha(l){
  const get = (...names) => names.map(n=>l[n]).find(v=>v!==undefined && v!==null && v!=='');
  const mesRaw = get('Mes','Mês','mes','mês');
  const mes = converterMes(mesRaw);
  const reg = {
    id: crypto.randomUUID(),
    ano:+get('Ano','ano'),
    mes,
    fazenda:String(get('Fazenda','fazenda')||'Não informado'),
    bloco:String(get('Bloco','bloco')||'Não informado'),
    parcela:String(get('Parcela','parcela')||'Não informado'),
    quantidade:+get('Quantidade','Plantas','plantas','Eliminadas','Valor','valor'),
    causa:normalizarCausa(String(get('Causa','causa','Motivo','motivo')||'Não informado')),
    observacao:String(get('Observacao','Observação','observacao','observação')||'')
  };

  return Number.isInteger(reg.ano) && reg.mes>=1 && reg.mes<=12 && Number.isFinite(reg.quantidade) ? reg : null;
}

// Aceita mês em número, nome completo ou abreviação.
function converterMes(v){
  if(Number.isFinite(+v)) return +v;

  const s=String(v||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const map = {
    janeiro:1,jan:1,
    fevereiro:2,fev:2,
    marco:3,mar:3,
    abril:4,abr:4,
    maio:5,mai:5,
    junho:6,jun:6,
    julho:7,jul:7,
    agosto:8,ago:8,
    setembro:9,set:9,
    outubro:10,out:10,
    novembro:11,nov:11,
    dezembro:12,dez:12
  };

  return map[s] || 0;
}

// Escapa valores para inserir em HTML sem interpretar tags.
function escapeHTML(valor){
  return String(valor ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[char]));
}

// Escapa valores CSV que tenham vírgula, aspas ou quebra de linha.
function escaparCSV(valor){
  const texto = String(valor ?? '');
  return /[",\n\r]/.test(texto) ? `"${texto.replace(/"/g,'""')}"` : texto;
}

// Exibe mensagem temporária de sucesso ou erro.
function toast(msg, erro=false){
  const t=$('toast');
  t.textContent=msg;
  t.style.background=erro?'#7f1d1d':'#111827';
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2500);
}
