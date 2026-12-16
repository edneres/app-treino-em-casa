// Teste de áudio da fase 0: bipes, contagem, voz, vibração e tela ligada.
'use strict';

const $ = (id) => document.getElementById(id);

const ajustes = {
  get volume() { return Number($('volume').value); },
  get tom() { return Number($('tom').value); },
  get onda() { return $('onda').value; },
  get metodo() { return $('metodo').value; },
};

// ---------- Som: Web Audio ----------

let contexto = null;
let compressor = null;

function prepararAudio() {
  if (!contexto) {
    contexto = new (window.AudioContext || window.webkitAudioContext)();
    // O compressor deixa o bipe mais "cheio" sem distorcer.
    compressor = contexto.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.ratio.value = 6;
    compressor.connect(contexto.destination);
  }
  if (contexto.state === 'suspended') contexto.resume();
}

function bipeWebAudio(duracao, tom) {
  prepararAudio();
  const agora = contexto.currentTime;
  const osc = contexto.createOscillator();
  const ganho = contexto.createGain();
  osc.type = ajustes.onda;
  osc.frequency.value = tom;
  // Subida e descida rápidas evitam estalos.
  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(ajustes.volume, agora + 0.01);
  ganho.gain.setValueAtTime(ajustes.volume, agora + duracao - 0.03);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);
  osc.connect(ganho).connect(compressor);
  osc.start(agora);
  osc.stop(agora + duracao + 0.02);
}

// ---------- Som: arquivo de áudio gerado (elemento <audio>) ----------

const cacheArquivos = new Map();

function amostra(onda, fase) {
  const x = fase % 1;
  if (onda === 'square') return x < 0.5 ? 1 : -1;
  if (onda === 'sawtooth') return 2 * x - 1;
  return Math.sin(2 * Math.PI * x);
}

function gerarWav(duracao, tom, onda) {
  const taxa = 44100;
  const total = Math.floor(taxa * duracao);
  const buffer = new ArrayBuffer(44 + total * 2);
  const v = new DataView(buffer);
  const texto = (pos, s) => { for (let i = 0; i < s.length; i++) v.setUint8(pos + i, s.charCodeAt(i)); };
  texto(0, 'RIFF'); v.setUint32(4, 36 + total * 2, true); texto(8, 'WAVE');
  texto(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, taxa, true); v.setUint32(28, taxa * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  texto(36, 'data'); v.setUint32(40, total * 2, true);
  const rampa = Math.floor(taxa * 0.01);
  for (let i = 0; i < total; i++) {
    let env = 1;
    if (i < rampa) env = i / rampa;
    else if (i > total - rampa) env = (total - i) / rampa;
    const s = amostra(onda, (i * tom) / taxa) * env * 0.9;
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function bipeElemento(duracao, tom) {
  const chave = `${duracao}-${tom}-${ajustes.onda}`;
  if (!cacheArquivos.has(chave)) cacheArquivos.set(chave, gerarWav(duracao, tom, ajustes.onda));
  const audio = new Audio(cacheArquivos.get(chave));
  audio.volume = ajustes.volume;
  audio.play().catch((erro) => console.warn('Não tocou:', erro));
}

function bipe(duracao = 0.18, tom = ajustes.tom) {
  if (ajustes.metodo === 'elemento') bipeElemento(duracao, tom);
  else bipeWebAudio(duracao, tom);
}

// Contagem 3, 2, 1 com um bipe final mais longo e mais agudo.
function contagem() {
  bipe(0.15);
  setTimeout(() => bipe(0.15), 1000);
  setTimeout(() => bipe(0.15), 2000);
  setTimeout(() => bipe(0.5, ajustes.tom * 1.33), 3000);
}

// ---------- Voz ----------

let vozes = [];

function carregarVozes() {
  if (!('speechSynthesis' in window)) {
    $('voz').innerHTML = '<option>Voz não disponível neste navegador</option>';
    return;
  }
  const todas = speechSynthesis.getVoices();
  const pt = todas.filter((v) => v.lang.toLowerCase().startsWith('pt'));
  vozes = pt.length ? pt : todas;
  $('voz').innerHTML = vozes
    .map((v, i) => `<option value="${i}">${v.name} (${v.lang})</option>`)
    .join('') || '<option>Voz padrão do celular</option>';
  const br = vozes.findIndex((v) => v.lang.toLowerCase() === 'pt-br');
  if (br >= 0) $('voz').value = String(br);
}

function falar(frase) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(frase);
  fala.lang = 'pt-BR';
  const escolhida = vozes[Number($('voz').value)];
  if (escolhida) fala.voice = escolhida;
  fala.volume = 1;
  fala.rate = 1.05;
  speechSynthesis.speak(fala);
}

// ---------- Vibração ----------

function vibrar(padrao = [200, 100, 200]) {
  if ('vibrate' in navigator) navigator.vibrate(padrao);
}

// ---------- Tela ligada (Wake Lock) ----------

let travaTela = null;

async function manterTelaLigada() {
  if (!('wakeLock' in navigator)) {
    $('tela-status').textContent = 'Este navegador não consegue manter a tela ligada.';
    return;
  }
  try {
    travaTela = await navigator.wakeLock.request('screen');
    $('tela-status').textContent = 'Tela ligada enquanto o treino simulado roda.';
    travaTela.addEventListener('release', () => {
      if (rodando) $('tela-status').textContent = 'A tela foi liberada (você saiu do app?).';
    });
  } catch (erro) {
    $('tela-status').textContent = `Não consegui manter a tela ligada: ${erro.message}`;
  }
}

function liberarTela() {
  if (travaTela) travaTela.release();
  travaTela = null;
  $('tela-status').textContent = '';
}

// Ao voltar para o app, o navegador solta a trava: pedimos de novo.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && rodando) manterTelaLigada();
});

// ---------- Treino simulado ----------

const ESFORCO = 20;
const DESCANSO = 10;
const exercicios = ['Agachamento até a cadeira', 'Prancha frontal', 'Afundo para trás', 'Dead bug', 'Polichinelo'];

let rodando = false;
let intervalo = null;
let inicioTotal = 0;
let inicioFase = 0;
let faseAtual = 'esforco';
let ciclos = 0;
let ultimoSegundo = null;

function nomeAtual() { return exercicios[ciclos % exercicios.length]; }
function nomeProximo() { return exercicios[(ciclos + 1) % exercicios.length]; }

function mostrar() {
  const duracao = faseAtual === 'esforco' ? ESFORCO : DESCANSO;
  const passou = Math.floor((Date.now() - inicioFase) / 1000);
  const resta = Math.max(0, duracao - passou);
  const total = Math.floor((Date.now() - inicioTotal) / 1000);

  $('relogio').textContent = String(resta).padStart(2, '0');
  $('fase').textContent = faseAtual === 'esforco' ? `Esforço: ${nomeAtual()}` : 'Descanso';
  $('proximo').textContent = faseAtual === 'descanso' ? `Próximo: ${nomeProximo()}` : '';
  $('decorrido').textContent = `Tempo total: ${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} · Ciclos: ${ciclos}`;
  $('painel').className = 'painel ' + (resta <= 3 && resta > 0 ? 'alerta' : faseAtual);
  return resta;
}

function passo() {
  const resta = mostrar();
  if (resta === ultimoSegundo) return;
  ultimoSegundo = resta;

  if (resta === 3 || resta === 2 || resta === 1) bipe(0.15);

  if (resta === 0) {
    bipe(0.5, ajustes.tom * 1.33);
    vibrar();
    if (faseAtual === 'esforco') {
      faseAtual = 'descanso';
      setTimeout(() => falar(`Descanso. Próximo: ${nomeProximo()}`), 600);
    } else {
      faseAtual = 'esforco';
      ciclos += 1;
      setTimeout(() => falar(`Vai! ${nomeAtual()}`), 600);
    }
    inicioFase = Date.now();
    ultimoSegundo = null;
  }
}

function iniciar() {
  prepararAudio();
  rodando = true;
  faseAtual = 'esforco';
  ciclos = 0;
  inicioTotal = Date.now();
  inicioFase = Date.now();
  ultimoSegundo = null;
  falar(`Vai! ${nomeAtual()}`);
  manterTelaLigada();
  intervalo = setInterval(passo, 200);
  $('iniciar').disabled = true;
  $('parar').disabled = false;
}

function parar() {
  rodando = false;
  clearInterval(intervalo);
  liberarTela();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('fase').textContent = 'Parado';
  $('proximo').textContent = '';
  $('painel').className = 'painel';
  $('iniciar').disabled = false;
  $('parar').disabled = true;
}

// ---------- Resultado ----------

async function copiarResultado() {
  const marcados = [...document.querySelectorAll('#resultado input:checked')].map((c) => `- ${c.value}`);
  const linhas = [
    'Resultado do teste de áudio',
    `Celular/navegador: ${navigator.userAgent}`,
    `Ajustes: tom ${ajustes.tom} Hz, onda ${ajustes.onda}, método ${ajustes.metodo}, volume ${Math.round(ajustes.volume * 100)}%`,
    `Vibração disponível: ${'vibrate' in navigator ? 'sim' : 'não'} · Tela ligada disponível: ${'wakeLock' in navigator ? 'sim' : 'não'}`,
    '',
    ...(marcados.length ? marcados : ['- (nada marcado)']),
    '',
    `Observações: ${$('observacoes').value || '(nenhuma)'}`,
  ];
  const texto = linhas.join('\n');
  try {
    await navigator.clipboard.writeText(texto);
    $('copiado').textContent = 'Copiado. É só colar na conversa.';
  } catch {
    $('observacoes').value = texto;
    $('copiado').textContent = 'Não consegui copiar sozinho: o texto foi para o campo de observações, copie de lá.';
  }
}

// ---------- Ligações ----------

$('volume').addEventListener('input', () => {
  $('volume-valor').textContent = `${Math.round(ajustes.volume * 100)}%`;
});

document.querySelectorAll('[data-acao]').forEach((botao) => {
  botao.addEventListener('click', () => {
    prepararAudio();
    const acao = botao.dataset.acao;
    if (acao === 'bipe') bipe();
    if (acao === 'contagem') contagem();
    if (acao === 'voz') falar('Próximo: prancha');
    if (acao === 'vibrar') vibrar();
    if (acao === 'tudo') { contagem(); vibrar([200, 100, 200, 100, 400]); setTimeout(() => falar('Próximo: prancha'), 3800); }
  });
});

$('iniciar').addEventListener('click', iniciar);
$('parar').addEventListener('click', parar);
$('copiar').addEventListener('click', copiarResultado);

carregarVozes();
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = carregarVozes;
