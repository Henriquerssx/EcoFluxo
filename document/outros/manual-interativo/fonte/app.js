/* Manual interativo do EcoFluxo.
 *
 * A cena 3D monta o dispositivo conforme a rolagem: cada seção da página tem uma faixa da linha
 * do tempo (data-t0 a data-t1) e cada peça tem a janela em que desce até o lugar dela. As placas
 * de circuito impresso vêm dos arquivos KiCad (lidos pelo gerar_manual.py); o ESP32, os
 * sensores e o medidor são modelos simplificados. O texto vem do manual-de-instrucoes.md.
 * Este arquivo é a fonte: o gerar_manual.py junta tudo em manual-interativo.html.
 */
(function () {
  'use strict';

  const T3 = window.THREE;
  const D = window.ECOFLUXO;
  const M = D.manual;
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ============================================================== texto da página

  const $ = (s, raiz) => (raiz || document).querySelector(s);

  function el(tag, atributos, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(atributos || {})) {
      if (v == null || v === false) continue;
      if (k === 'html') e.innerHTML = v;
      else if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos) if (f != null) e.append(f);
    return e;
  }

  function texto(html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent;
  }

  const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // Linhas da Tabela 3 mostradas em cada passo (pelo começo da primeira coluna ou pelo componente).
  const CONECTORES_DO_PASSO = {
    1: ['J1 e J2 da placa-base'],
    2: ['J3 da placa-base', 'J4 da placa-base'],
    3: ['J5 da placa-base', 'J2 da placa de interface'],
    4: ['J6 da placa-base', 'U1 do módulo de energia', 'J2 do módulo de energia'],
    5: ['J8 da placa-base', 'U1, U2 e U3 do módulo de ambiente'],
    6: ['J10 da placa-base', 'J2 do módulo de água'],
    7: ['J9 da placa-base'],
    8: ['J7 da placa-base', 'TUF-2000M'],
  };

  function linhasTabela3(n) {
    const chaves = CONECTORES_DO_PASSO[n] || [];
    return M.tabela3.linhas.filter((l) => {
      const c0 = texto(l[0]);
      const c1 = texto(l[1]);
      return chaves.some((k) => c0.startsWith(k) || (c0.trim() === '—' && c1.includes(k)));
    });
  }

  function montarCuidados() {
    const lista = $('#lista-cuidados');
    for (const c of M.cuidados) lista.append(el('li', { html: c }));
  }

  // Foto ampliada na própria página (o arquivo único não tem a foto como arquivo separado).
  function ampliarFoto(f) {
    let caixa = $('#foto-ampliada');
    if (!caixa) {
      caixa = el('dialog', { id: 'foto-ampliada', class: 'ampliada' },
        el('img', { alt: '' }),
        el('p', {}),
        el('button', { type: 'button', class: 'fechar' }, 'Fechar'));
      caixa.addEventListener('click', () => caixa.close());
      document.body.append(caixa);
    }
    $('img', caixa).src = f.src;
    $('img', caixa).alt = texto(f.legenda);
    $('p', caixa).innerHTML = f.legenda;
    caixa.showModal();
  }

  function montarPassos() {
    const destino = $('#passos');
    const trilho = $('#trilho');
    for (const p of M.passos) {
      const cartao = el('article', { class: 'cartao' });
      cartao.append(el('header', { class: 'passo-cab' },
        el('span', { class: 'passo-num', 'aria-hidden': 'true' }, String(p.n)),
        el('h2', { html: '<span class="sr">Passo ' + p.n + ': </span>' + p.titulo })));
      let fotoPosta = false;
      const foto = p.foto && el('figure', { class: 'foto' },
        el('button', { type: 'button', class: 'foto-abrir', 'aria-label': 'Ampliar a foto: ' + texto(p.foto.legenda) },
          el('img', { src: p.foto.src, alt: texto(p.foto.legenda), decoding: 'async' })),
        el('figcaption', { html: 'Foto da placa real. ' + p.foto.legenda }));
      if (foto) foto.querySelector('button').addEventListener('click', () => ampliarFoto(p.foto));
      for (const b of p.blocos) {
        if (b.tipo === 'confira' && foto && !fotoPosta) { cartao.append(foto); fotoPosta = true; }
        if (b.tipo === 'ol') {
          const ol = el('ol', { class: 'itens' });
          for (const i of b.itens) ol.append(el('li', { html: i }));
          cartao.append(ol);
        } else if (b.tipo === 'p') {
          cartao.append(el('p', { html: b.texto }));
        } else if (b.tipo === 'confira') {
          cartao.append(el('div', { class: 'confira' }, el('h3', {}, 'Confira antes de seguir'), el('p', { html: b.texto })));
        } else if (b.tipo === 'aviso') {
          cartao.append(el('div', { class: 'aviso', role: 'note' }, el('h3', { html: b.titulo }), el('p', { html: b.texto })));
        } else {
          cartao.append(el('p', { class: 'nota', html: b.texto }));
        }
      }
      if (foto && !fotoPosta) cartao.append(foto);
      const linhas = linhasTabela3(p.n);
      if (linhas.length) {
        const dl = el('dl');
        for (const l of linhas) {
          const nome = texto(l[0]).trim() === '—' ? l[1] : l[0];
          dl.append(el('dt', { html: nome }),
            el('dd', { html: (texto(l[0]).trim() === '—' ? '' : l[1] + '. ') + '<b>Pinos:</b> ' + l[2] + ' ' + l[3] }));
        }
        cartao.append(el('details', { class: 'pinos' }, el('summary', {}, 'Pinos de cada conector deste passo (Tabela 3)'), dl));
      }
      destino.append(el('section', { id: 'passo-' + p.n, class: 'secao passo', 'data-t0': p.n, 'data-t1': p.n + 1 },
        el('div', { class: 'coluna' }, cartao)));
      trilho.append(el('li', {}, el('a', { href: '#passo-' + p.n, 'aria-label': 'Passo ' + p.n + ': ' + texto(p.titulo) }, String(p.n))));
    }
  }

  // ----- display (Tabela 6)

  const telas = [];
  let telaAtual = 0;

  function codigos(html) {
    return [...html.matchAll(/<code>(.*?)<\/code>/g)].map((m) => texto(m[1]));
  }

  function montarTelas() {
    const numeradas = [];
    const alternativas = [];
    for (const l of M.tabela6.linhas) {
      const nome = texto(l[0]).trim();
      const cods = codigos(l[2]);
      const tela = { nome, sensor: l[1], aparece: l[2], teste: l[3], linhas: cods.slice(-2) };
      (/^\d+$/.test(nome) ? numeradas : alternativas).push(tela);
    }
    telas.push(...numeradas, ...alternativas);
    $('#tela-seguinte').addEventListener('click', () => trocarTela(1));
    $('#tela-anterior').addEventListener('click', () => trocarTela(-1));
    $('#nota-tabela6').innerHTML = 'Valores de exemplo da Tabela 6 do manual (Seção 3.6). As telas “Alternativa” só aparecem nas montagens com o <code>YF-S201</code>.';
    mostrarTela();
  }

  function trocarTela(passo) {
    telaAtual = (telaAtual + passo + telas.length) % telas.length;
    mostrarTela();
    apertarBotao3D();
  }

  const lcd16 = (s) => (s || '').slice(0, 16);

  function mostrarTela() {
    const t = telas[telaAtual];
    const visor = $('#visor');
    const [l1, l2] = t.linhas;
    visor.children[0].textContent = lcd16(l1);
    visor.children[1].textContent = lcd16(l2);
    visor.setAttribute('aria-label', 'Display: ' + (l1 || '') + ' / ' + (l2 || ''));
    const cab = M.tabela6.cab;
    const nomeTela = /^\d+$/.test(t.nome) ? t.nome + ' de ' + telas.filter((x) => /^\d+$/.test(x.nome)).length : t.nome;
    const ficha = $('#ficha-tela');
    ficha.replaceChildren(
      el('div', {}, el('dt', {}, cab[0]), el('dd', {}, nomeTela)),
      el('div', {}, el('dt', {}, cab[1]), el('dd', { html: t.sensor })),
      el('div', {}, el('dt', {}, cab[3]), el('dd', { html: t.teste })));
  }

  // ----- LEDs (Tabela 7)

  const CORES_LED = ['azul', 'verde', 'amarelo', 'vermelho', 'branco'];
  const HEX_LED = { azul: '#3D7BFF', verde: '#2BD46A', amarelo: '#FFD23A', vermelho: '#FF3B3B', branco: '#F4F7FF' };
  // Meio período de cada LED piscando, em ms (src/firmware/prototipo-fisico/sketch/saidas.cpp).
  const PISCA_MS = { vermelho: 200, amarelo: 500, azul: 500, branco: 1000, verde: 500 };
  const combinacoes = [];
  let combinacaoAtual = 0;

  function lerCombinacao(html) {
    const t = normalizar(texto(html));
    const fases = t.split('alternando com').map((f) => {
      const cores = {};
      const re = /(verde|amarelo|azul|vermelho|branco)( fixo)?( piscando)?/g;
      let m;
      while ((m = re.exec(f))) cores[m[1]] = m[3] ? 'pisca' : 'fixo';
      // No perfil padrão (PERFIL_DEV) o branco pisca sempre, junto com qualquer combinação.
      if (!cores.branco) cores.branco = 'pisca';
      return cores;
    });
    return { fases, avisoSd: t.includes('cartao sd: erro') };
  }

  function miniLeds(fase) {
    const box = el('span', { class: 'mini-leds', 'aria-hidden': 'true' });
    for (const c of CORES_LED) {
      const i = el('i', { class: fase[c] ? 'on' + (fase[c] === 'pisca' ? ' pisca p' + PISCA_MS[c] : '') : '' });
      i.style.setProperty('--c', HEX_LED[c]);
      box.append(i);
    }
    return box;
  }

  function montarCombinacoes() {
    const grupo = $('#combinacoes');
    M.tabela7.linhas.forEach((l, i) => {
      const c = lerCombinacao(l[0]);
      combinacoes.push({ ...c, linha: l });
      const b = el('button', { type: 'button', class: 'combinacao', 'aria-pressed': i === 0 ? 'true' : 'false' },
        miniLeds(c.fases[0]), el('span', { html: l[0] }));
      b.addEventListener('click', () => escolherCombinacao(i));
      grupo.append(b);
    });
    $('#nota-tabela7').innerHTML = 'Tabela 7 do manual (Seção 3.6). Quando há mais de um problema ao mesmo tempo, as combinações se alternam a cada 2 segundos.';
    escolherCombinacao(0);
  }

  function escolherCombinacao(i) {
    combinacaoAtual = i;
    document.querySelectorAll('.combinacao').forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
    const l = combinacoes[i].linha;
    const cab = M.tabela7.cab;
    $('#resposta-led').replaceChildren(
      el('h3', { html: l[0] }),
      el('dl', {}, el('dt', {}, cab[1]), el('dd', { html: l[1] }), el('dt', {}, cab[2]), el('dd', { html: l[2] })));
  }

  // ----- problemas (Seção 7)

  const RESUMO_SECAO = { '7.1': 'Energia e display', '7.2': 'Wi-Fi e conexão', '7.3': 'Sensores e cartão', '7.4': 'Painel e acesso' };
  const problemas = [];
  let filtroSecao = null;

  function montarProblemas() {
    const lista = $('#lista-problemas');
    const filtros = $('#filtros');
    const todos = el('button', { type: 'button', class: 'filtro', 'aria-pressed': 'true' }, 'Todos');
    todos.addEventListener('click', () => filtrar(null));
    filtros.append(todos);
    for (const s of M.problemas) {
      const f = el('button', { type: 'button', class: 'filtro', 'aria-pressed': 'false', 'data-secao': s.secao, title: texto(s.titulo) },
        RESUMO_SECAO[s.secao] || texto(s.titulo));
      f.addEventListener('click', () => filtrar(s.secao));
      filtros.append(f);
      for (const l of s.linhas) {
        const item = el('details', { class: 'problema' },
          el('summary', { html: l[0].replace(/^<strong>(.*)<\/strong>$/, '$1') + '<small>Seção ' + s.secao + ': ' + s.titulo + '</small>' }),
          el('dl', {}, el('dt', {}, s.cab[1]), el('dd', { html: l[1] }), el('dt', {}, s.cab[2]), el('dd', { html: l[2] })));
        lista.append(item);
        problemas.push({ item, secao: s.secao, busca: normalizar(texto(l.join(' '))) });
      }
    }
    lista.append(el('p', { class: 'vazio', id: 'vazio', hidden: true },
      'Nenhum sintoma com essas palavras. Tente a cor do LED, o nome do sensor ou a mensagem que aparece no display.'));
    $('#busca').addEventListener('input', aplicarFiltro);
    aplicarFiltro();
  }

  function filtrar(secao) {
    filtroSecao = secao;
    document.querySelectorAll('.filtro').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.secao || null) === secao ? 'true' : 'false'));
    aplicarFiltro();
  }

  function aplicarFiltro() {
    const termos = normalizar($('#busca').value).split(/\s+/).filter(Boolean);
    let n = 0;
    for (const p of problemas) {
      const ok = (!filtroSecao || p.secao === filtroSecao) && termos.every((t) => p.busca.includes(t));
      p.item.hidden = !ok;
      if (ok) n++;
    }
    $('#vazio').hidden = n > 0;
    $('#contagem').textContent = n === 1 ? '1 sintoma' : n + ' sintomas';
  }

  function montarRodape() {
    const d = M.documento || {};
    $('#fonte-manual').innerHTML = 'Texto do <a href="' + M.url + '">Manual de instruções do EcoFluxo</a>' +
      (d.versao ? ', versão ' + d.versao + ' de ' + d.data : '') + '.';
  }

  montarCuidados();
  montarPassos();
  montarTelas();
  montarCombinacoes();
  montarProblemas();
  montarRodape();

  // ============================================================== linha do tempo da rolagem

  const secoes = [...document.querySelectorAll('[data-t0]')];
  let marcos = [];

  function medir() {
    const vh = window.innerHeight;
    const y = window.scrollY;
    marcos = secoes.map((s, i) => ({
      inicio: i === 0 ? 0 : s.getBoundingClientRect().top + y - vh * 0.55,
      t0: +s.dataset.t0,
      t1: +s.dataset.t1,
    }));
    const fim = document.documentElement.scrollHeight - vh;
    marcos.forEach((m, i) => { m.fim = i + 1 < marcos.length ? marcos[i + 1].inicio : Math.max(fim, m.inicio + 1); });
  }

  function tempoDaRolagem() {
    const y = window.scrollY;
    if (!marcos.length) return 0;
    if (y <= 0) return 0;
    for (const m of marcos) {
      if (y < m.fim) return m.t0 + (m.t1 - m.t0) * Math.min(1, Math.max(0, (y - m.inicio) / (m.fim - m.inicio)));
    }
    return marcos[marcos.length - 1].t1;
  }

  const linksTrilho = [...document.querySelectorAll('#trilho a')];
  const barra = $('.progresso span');
  const trilhoNav = $('.trilho');
  let passoMarcado = -1;

  function atualizarNavegacao(T) {
    const passo = T >= 1 && T < 10 ? Math.floor(T) : -1;
    if (passo !== passoMarcado) {
      passoMarcado = passo;
      linksTrilho.forEach((a, i) => {
        if (i + 1 === passo) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
        a.classList.toggle('feito', i + 1 < T);
      });
    }
    trilhoNav.classList.toggle('ativo', T >= 0.9 && T < 10.2);
    barra.style.transform = 'scaleX(' + Math.min(1, T / 10).toFixed(3) + ')';
    document.documentElement.classList.toggle('cena-recuada', T >= 12.05);
  }

  // ============================================================== cena 3D

  const canvas = $('#cena');
  let renderer;
  try {
    renderer = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    renderer = null;
  }

  if (!renderer) {
    document.documentElement.classList.add('sem-3d');
    canvas.remove();
    document.body.append(el('p', { class: 'cartao sem-3d-aviso' },
      'Este navegador não abriu a montagem em 3D. O passo a passo continua igual, com as fotos das placas.'));
    medir();
    const semCena = () => atualizarNavegacao(tempoDaRolagem());
    window.addEventListener('scroll', semCena, { passive: true });
    window.addEventListener('resize', () => { medir(); semCena(); });
    semCena();
    return;
  }

  const V3 = T3.Vector3;
  const celular = window.matchMedia('(max-width: 960px)').matches;
  // Resolução até 1,5x a da tela; se o computador não der conta, cai sozinha (ver quadro()).
  let razao = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(razao);
  renderer.outputColorSpace = T3.SRGBColorSpace;
  renderer.toneMapping = T3.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T3.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // a sombra só é refeita quando alguma peça se mexe

  const cena = new T3.Scene();
  const camera = new T3.PerspectiveCamera(30, 1, 5, 6000);
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  // Estúdio simples para os reflexos do metal (caixa escura com três painéis de luz).
  (function ambiente() {
    const sala = new T3.Scene();
    sala.add(new T3.Mesh(new T3.BoxGeometry(10, 10, 10), new T3.MeshBasicMaterial({ color: 0x0c3a46, side: T3.BackSide })));
    const painel = (cor, forca, pos, esc) => {
      const m = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: new T3.Color(cor).multiplyScalar(forca), side: T3.DoubleSide }));
      m.position.set(...pos);
      m.scale.set(...esc);
      m.lookAt(0, 0, 0);
      sala.add(m);
    };
    painel(0xffffff, 2.6, [0, 4.9, 0], [6, 6, 1]);
    painel(0xbff0ea, 1.4, [-4.9, 1.6, 1], [3, 4, 1]);
    painel(0xffe4c8, 1.2, [4.9, 1.2, -1], [3, 3, 1]);
    const pm = new T3.PMREMGenerator(renderer);
    cena.environment = pm.fromScene(sala, 0.03).texture;
    pm.dispose();
  })();

  const luz = new T3.DirectionalLight(0xfff4e8, 2.1);
  luz.position.set(160, 420, 260);
  luz.target.position.set(10, 0, -20);
  luz.castShadow = true;
  luz.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  Object.assign(luz.shadow.camera, { left: -330, right: 330, top: 260, bottom: -260, near: 50, far: 1100 });
  luz.shadow.bias = -0.0004;
  luz.shadow.normalBias = 0.6;
  cena.add(luz, luz.target);
  cena.add(new T3.HemisphereLight(0xd4f1ef, 0x072f3a, 0.55));

  const chao = new T3.Mesh(new T3.PlaneGeometry(3000, 3000), new T3.ShadowMaterial({ color: 0x021a21, opacity: 0.38 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  cena.add(chao);

  // ----- materiais e peças básicas

  const MAT = {
    plastico: new T3.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.55 }),
    plasticoFosco: new T3.MeshStandardMaterial({ color: 0x141517, roughness: 0.8 }),
    ouro: new T3.MeshStandardMaterial({ color: 0xd9b45c, metalness: 1, roughness: 0.28 }),
    metal: new T3.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 1, roughness: 0.22 }),
    estanho: new T3.MeshStandardMaterial({ color: 0xd2d4d6, metalness: 1, roughness: 0.32 }),
    latao: new T3.MeshStandardMaterial({ color: 0xc49a46, metalness: 1, roughness: 0.35 }),
    fenoliteBorda: new T3.MeshStandardMaterial({ color: 0xa66f3b, roughness: 0.85 }),
    perna: new T3.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 }),
  };

  const cacheMat = {};
  function cor(hex, extra) {
    const chave = hex + JSON.stringify(extra || {});
    if (!cacheMat[chave]) cacheMat[chave] = new T3.MeshStandardMaterial({ color: hex, roughness: 0.6, ...extra });
    return cacheMat[chave];
  }

  function malha(geo, mat, x, y, z) {
    const m = new T3.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  const caixa = (w, h, d, mat, x, y, z) => malha(new T3.BoxGeometry(w, h, d), mat, x, y, z);
  const cilindro = (r, h, mat, x, y, z, seg) => malha(new T3.CylinderGeometry(r, r, h, seg || 24), mat, x, y, z);

  function textura(w, h, desenhar) {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    desenhar(c.getContext('2d'), c.width, c.height);
    const t = new T3.CanvasTexture(c);
    t.colorSpace = T3.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  }

  // Placa de módulo comprado pronto (cor sólida, com textos de serigrafia).
  function placaPronta(w, d, corPlaca, desenhar, espessura) {
    const e = espessura || 1.6;
    const px = Math.min(16, 1400 / Math.max(w, d));
    const topo = textura(w * px, d * px, (g, W, H) => {
      g.fillStyle = corPlaca;
      g.fillRect(0, 0, W, H);
      const grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(255,255,255,.07)');
      grad.addColorStop(1, 'rgba(0,0,0,.12)');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.save();
      g.scale(px, px);
      g.translate(w / 2, d / 2);
      if (desenhar) desenhar(g);
      g.restore();
    });
    const lado = cor(corPlaca, { roughness: 0.7 });
    const m = malha(new T3.BoxGeometry(w, e, d), [lado, lado, new T3.MeshStandardMaterial({ map: topo, roughness: 0.6 }), lado, lado, lado]);
    m.position.y = e / 2;
    return m;
  }

  function serigrafia(g, txt, x, y, tam, alinhamento, corTexto) {
    g.fillStyle = corTexto || 'rgba(245,245,240,.92)';
    g.font = '600 ' + tam + 'px "Instrument Sans", system-ui, sans-serif';
    g.textAlign = alinhamento || 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, x, y);
  }

  // Barra de pinos macho (pinos para cima a partir de y=0), na direção +z.
  function barraMacho(n, opcoes) {
    const o = opcoes || {};
    const g = new T3.Group();
    const comp = n * 2.54;
    g.add(caixa(2.54, 2.5, comp, MAT.plastico, 0, 1.25, (n - 1) * 1.27));
    const geo = new T3.BoxGeometry(0.64, o.altura || 11.5, 0.64);
    for (let i = 0; i < n; i++) g.add(malha(geo, MAT.ouro, 0, (o.altura || 11.5) / 2 - (o.abaixo || 3), i * 2.54));
    return g;
  }

  // Textura do topo de um soquete fêmea (um furo por pino, repetida n vezes).
  const cacheSoquete = {};
  function materialTopoSoquete(n) {
    if (!cacheSoquete[n]) {
      const t = textura(64, 64, (g) => {
        g.fillStyle = '#202225';
        g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#050506';
        g.fillRect(20, 20, 24, 24);
        g.strokeStyle = 'rgba(255,255,255,.06)';
        g.strokeRect(1, 1, 62, 62);
      });
      t.wrapS = T3.RepeatWrapping;
      t.repeat.set(n, 1);
      cacheSoquete[n] = new T3.MeshStandardMaterial({ map: t, roughness: 0.55 });
    }
    return cacheSoquete[n];
  }

  // ----- placas de circuito impresso (KiCad)

  const ESP = 1.6; // espessura da placa
  const SOQ = 8.5; // altura dos soquetes fêmea
  const PE = 3; // altura dos espaçadores sob as placas
  const PX = 12; // pixels por milímetro nas texturas das placas

  const CORES_LED_PCB = { azul: 0x3d7bff, verde: 0x2bd46a, amarelo: 0xffd23a, vermelho: 0xff3b3b, branco: 0xf4f7ff };
  const leds = {};
  let botaoTela = null;

  const FAIXAS = ['#141414', '#6b3a1e', '#c4161c', '#e8650f', '#f2c200', '#1d8a3a', '#1f4fbf', '#7b3fb8', '#8a8a8a', '#f0f0f0'];
  function faixasResistor(valor) {
    const v = valor.toLowerCase();
    const m = v.match(/^(\d+)k(\d*)$/);
    const ohms = m ? parseFloat(m[1] + '.' + (m[2] || '0')) * 1000 : parseFloat(v);
    const exp = Math.floor(Math.log10(ohms)) - 1;
    const sig = Math.round(ohms / Math.pow(10, exp));
    return [Math.floor(sig / 10), sig % 10, exp];
  }

  const cacheResistor = {};
  function materialResistor(valor) {
    if (!cacheResistor[valor]) {
      const [a, b, mult] = faixasResistor(valor);
      const t = textura(16, 128, (g) => {
        g.fillStyle = '#d9c095';
        g.fillRect(0, 0, 16, 128);
        [[a, 22], [b, 40], [mult, 58]].forEach(([d, y]) => { g.fillStyle = FAIXAS[d]; g.fillRect(0, y, 16, 11); });
        g.fillStyle = '#c9a227';
        g.fillRect(0, 96, 16, 10);
      });
      cacheResistor[valor] = new T3.MeshStandardMaterial({ map: t, roughness: 0.55 });
    }
    return cacheResistor[valor];
  }

  function placaKicad(chave) {
    const d = D.placas[chave];
    const [x0, y0, x1, y1] = d.contorno;
    const W = x1 - x0;
    const H = y1 - y0;
    const grupo = new T3.Group();
    grupo.name = chave;
    grupo.userData.pinos = {};
    grupo.userData.pads = {};
    const loc = (kx, ky, y) => new V3(kx - x0 - W / 2, y || 0, ky - y0 - H / 2);

    // Face de cima: fenolite com os furos.
    const topo = textura(W * PX, H * PX, (g, Wp, Hp) => {
      const grad = g.createLinearGradient(0, 0, Wp, Hp);
      grad.addColorStop(0, '#D39A5C');
      grad.addColorStop(0.55, '#C4884B');
      grad.addColorStop(1, '#B77B41');
      g.fillStyle = grad;
      g.fillRect(0, 0, Wp, Hp);
      // fibras do papel prensado
      for (let i = 0; i < W * H * 0.9; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(120,70,30,.05)' : 'rgba(255,230,190,.05)';
        g.fillRect(Math.random() * Wp, Math.random() * Hp, 2 + Math.random() * 10, 1);
      }
      g.scale(PX, PX);
      g.translate(-x0, -y0);
      for (const c of d.componentes) for (const p of c.pads) {
        if (!p.furo) continue;
        g.fillStyle = 'rgba(90,52,22,.55)';
        g.beginPath(); g.arc(p.x, p.y, p.furo / 2 + 0.25, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2a1708';
        g.beginPath(); g.arc(p.x, p.y, p.furo / 2, 0, Math.PI * 2); g.fill();
      }
    });

    // Face de baixo: cobre fresado (canal de isolação em volta de cada trilha e ilha) e solda.
    const fundo = textura(W * PX, H * PX, (g, Wp, Hp) => {
      const grad = g.createLinearGradient(0, 0, Wp, Hp);
      grad.addColorStop(0, '#C98A5C');
      grad.addColorStop(1, '#B87850');
      g.fillStyle = grad;
      g.fillRect(0, 0, Wp, Hp);
      g.translate(0, Hp);
      g.scale(PX, -PX);
      g.translate(-x0, -y0);
      const forma = (p, folga) => {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(-p.rot * Math.PI / 180);
        const w = p.w + folga * 2;
        const h = p.h + folga * 2;
        g.beginPath();
        if (p.forma === 'circle') g.arc(0, 0, w / 2, 0, Math.PI * 2);
        else if (p.forma === 'oval') { const r = Math.min(w, h) / 2; g.roundRect(-w / 2, -h / 2, w, h, r); }
        else if (p.forma === 'roundrect') g.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.25);
        else g.rect(-w / 2, -h / 2, w, h);
        g.fill();
        g.restore();
      };
      const trilhas = d.trilhas.filter((t) => t.camada === 'B.Cu');
      g.lineCap = 'round';
      g.strokeStyle = g.fillStyle = '#8f5a2d';
      for (const t of trilhas) { g.lineWidth = t.w + 0.8; g.beginPath(); g.moveTo(...t.a); g.lineTo(...t.b); g.stroke(); }
      for (const c of d.componentes) for (const p of c.pads) forma(p, 0.4);
      g.strokeStyle = '#E3BF93';
      for (const t of trilhas) { g.lineWidth = t.w; g.beginPath(); g.moveTo(...t.a); g.lineTo(...t.b); g.stroke(); }
      for (const c of d.componentes) for (const p of c.pads) {
        g.fillStyle = '#D9DBDB';
        forma(p, 0);
        if (p.furo) {
          g.fillStyle = '#A9ABAD';
          g.beginPath(); g.arc(p.x, p.y, p.furo / 2.4, 0, Math.PI * 2); g.fill();
        }
      }
    });

    const borda = MAT.fenoliteBorda;
    const placa = malha(new T3.BoxGeometry(W, ESP, H), [borda, borda,
      new T3.MeshStandardMaterial({ map: topo, roughness: 0.72 }),
      new T3.MeshStandardMaterial({ map: fundo, roughness: 0.38, metalness: 0.45 }),
      borda, borda]);
    placa.position.y = ESP / 2;
    grupo.add(placa);

    // espaçadores nos cantos
    const geoPe = new T3.CylinderGeometry(1.6, 1.6, PE, 6);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      grupo.add(malha(geoPe, MAT.latao, sx * (W / 2 - 3.2), -PE / 2, sz * (H / 2 - 3.2)));
    }

    for (const c of d.componentes) {
      grupo.userData.pads[c.ref] = c.pads.map((p) => loc(p.x, p.y, 0));
      componente(grupo, c, loc);
    }
    grupo.userData.W = W;
    grupo.userData.H = H;
    return grupo;
  }

  function fileira(pads, loc) {
    const a = loc(pads[0].x, pads[0].y);
    const b = loc(pads[pads.length - 1].x, pads[pads.length - 1].y);
    return { a, b, meio: a.clone().add(b).multiplyScalar(0.5), ang: Math.atan2(b.z - a.z, b.x - a.x) };
  }

  function componente(grupo, c, loc) {
    const p = c.pads;
    const pg = c.pegada;
    const n = p.length;
    if (pg.startsWith('PinSocket_1x')) {
      const f = fileira(p, loc);
      const m = malha(new T3.BoxGeometry(n * 2.54, SOQ, 2.54),
        [MAT.plastico, MAT.plastico, materialTopoSoquete(n), MAT.plastico, MAT.plastico, MAT.plastico]);
      m.position.set(f.meio.x, ESP + SOQ / 2, f.meio.z);
      m.rotation.y = -f.ang;
      grupo.add(m);
      grupo.userData.pinos[c.ref] = p.map((q) => ({ p: loc(q.x, q.y, ESP + SOQ), d: new V3(0, 1, 0) }));
    } else if (pg.startsWith('PinHeader_1x')) {
      const f = fileira(p, loc);
      const b = barraMacho(n);
      b.position.set(f.a.x, ESP, f.a.z);
      b.rotation.y = -f.ang + Math.PI / 2;
      grupo.add(b);
      grupo.userData.pinos[c.ref] = p.map((q) => ({ p: loc(q.x, q.y, ESP + 2.5), d: new V3(0, 1, 0) }));
    } else if (pg === 'Jumper_fio') {
      const a = loc(p[0].x, p[0].y, ESP);
      const b = loc(p[1].x, p[1].y, ESP);
      const curva = new T3.CatmullRomCurve3([a, a.clone().setY(ESP + 2.2), a.clone().lerp(b, 0.5).setY(ESP + 3), b.clone().setY(ESP + 2.2), b]);
      grupo.add(malha(new T3.TubeGeometry(curva, 24, 0.55, 8), cor(0xc8322b, { roughness: 0.45 })));
    } else if (pg.startsWith('R_Axial')) {
      const f = fileira(p, loc);
      const L = f.a.distanceTo(f.b);
      const r = new T3.Group();
      r.position.copy(f.meio);
      r.rotation.y = -f.ang;
      const h = ESP + 1.5;
      const corpo = malha(new T3.CapsuleGeometry(1.25, 4.2, 6, 16), materialResistor(c.valor), 0, h, 0);
      corpo.rotation.z = Math.PI / 2;
      r.add(corpo);
      const geoV = new T3.CylinderGeometry(0.28, 0.28, h - ESP + 0.4, 8);
      const geoH = new T3.CylinderGeometry(0.28, 0.28, L / 2 - 3, 8);
      for (const s of [-1, 1]) {
        r.add(malha(geoV, MAT.perna, s * L / 2, ESP + (h - ESP) / 2, 0));
        const hz = malha(geoH, MAT.perna, s * (L / 2 + 3) / 2, h, 0);
        hz.rotation.z = Math.PI / 2;
        r.add(hz);
      }
      grupo.add(r);
    } else if (pg.startsWith('LED_D5')) {
      const f = fileira(p, loc);
      const nome = (c.valor.match(/azul|verde|amarelo|vermelho|branco/) || ['branco'])[0];
      const hex = CORES_LED_PCB[nome];
      const mat = new T3.MeshStandardMaterial({ color: hex, roughness: 0.15, transparent: true, opacity: 0.88, emissive: hex, emissiveIntensity: 0 });
      const g = new T3.Group();
      g.position.set(f.meio.x, ESP, f.meio.z);
      g.add(malha(new T3.CylinderGeometry(2.9, 2.9, 1, 24), mat, 0, 1.5, 0));
      g.add(malha(new T3.CylinderGeometry(2.5, 2.5, 5, 24), mat, 0, 4.5, 0));
      g.add(malha(new T3.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 7, 0));
      const brilho = new T3.Sprite(new T3.SpriteMaterial({ map: texturaBrilho(), color: hex, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      brilho.position.set(0, 6, 0);
      brilho.scale.set(16, 16, 1);
      g.add(brilho);
      grupo.add(g);
      leds[nome] = { mat, brilho, aceso: -1 };
    } else if (pg.startsWith('SW_PUSH')) {
      const cx = p.reduce((s, q) => s + q.x, 0) / n;
      const cy = p.reduce((s, q) => s + q.y, 0) / n;
      const c0 = loc(cx, cy);
      const g = new T3.Group();
      g.position.set(c0.x, ESP, c0.z);
      g.add(caixa(6, 3.4, 6, MAT.plasticoFosco, 0, 1.7, 0));
      g.add(caixa(6.2, 0.3, 6.2, MAT.metal, 0, 3.45, 0));
      const tampa = cilindro(1.75, 1.6, cor(0x26282b, { roughness: 0.5 }), 0, 4.3, 0);
      g.add(tampa);
      grupo.add(g);
      botaoTela = { tampa, grupo: g, base: 4.3, apertado: 0 };
    } else if (pg.startsWith('C_Disc')) {
      const f = fileira(p, loc);
      const g = new T3.Group();
      g.position.set(f.meio.x, ESP, f.meio.z);
      g.rotation.y = -f.ang;
      const disco = cilindro(2.6, 1.8, cor(0xd9823b, { roughness: 0.5 }), 0, 4.6, 0);
      disco.rotation.x = Math.PI / 2;
      g.add(disco);
      const geo = new T3.CylinderGeometry(0.25, 0.25, 3, 8);
      g.add(malha(geo, MAT.perna, -2.5, 1.5, 0), malha(geo, MAT.perna, 2.5, 1.5, 0));
      grupo.add(g);
    } else if (pg.startsWith('CP_Radial')) {
      const f = fileira(p, loc);
      const g = new T3.Group();
      g.position.set(f.meio.x, ESP + 0.4, f.meio.z);
      g.add(cilindro(2.5, 11, cor(0x1e2a48, { roughness: 0.4 }), 0, 5.5, 0));
      g.add(cilindro(2.3, 0.2, MAT.metal, 0, 11.05, 0));
      const faixa = cilindro(2.52, 11, cor(0x9fb0c8, { roughness: 0.4 }), 0, 5.5, 0, 24);
      faixa.geometry = new T3.CylinderGeometry(2.52, 2.52, 11, 24, 1, true, 0, 0.9);
      g.add(faixa);
      grupo.add(g);
    } else if (pg.startsWith('TerminalBlock')) {
      const f = fileira(p, loc);
      const comp = n * 5.08;
      const g = new T3.Group();
      g.position.set(f.meio.x, ESP, f.meio.z);
      g.rotation.y = -f.ang;
      g.add(caixa(comp, 10, 8, cor(0x2f8f5b, { roughness: 0.55 }), 0, 5, 0));
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 5.08;
        const parafuso = cilindro(1.7, 0.8, MAT.metal, x, 10.2, -1);
        g.add(parafuso);
        g.add(caixa(2.4, 0.4, 0.5, MAT.plasticoFosco, x, 10.65, -1));
        g.add(caixa(3, 3, 0.4, MAT.plasticoFosco, x, 4, 4.05));
      }
      grupo.add(g);
      // entradas dos fios no lado +z do borne
      grupo.userData.pinos[c.ref] = p.map((q) => ({ p: loc(q.x, q.y, ESP + 4).add(new V3(0, 0, 4.2)), d: new V3(0, 0, 1), semCapa: true }));
    } else if (pg.startsWith('SolderWire')) {
      grupo.userData.pinos[c.ref] = p.map((q) => ({ p: loc(q.x, q.y, ESP + 0.4), d: new V3(0, 1, 0), semCapa: true }));
    }
  }

  let brilhoTex = null;
  function texturaBrilho() {
    if (!brilhoTex) {
      brilhoTex = textura(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, 'rgba(255,255,255,1)');
        r.addColorStop(0.25, 'rgba(255,255,255,.55)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
      });
    }
    return brilhoTex;
  }

  // ----- display LCD 16x2 (matriz de pontos 5x8)

  function criarLcd(largura, altura, corFundo, corPonto) {
    const W = 1140;
    const H = Math.round(W * altura / largura);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const tex = new T3.CanvasTexture(c);
    tex.colorSpace = T3.SRGBColorSpace;
    tex.anisotropy = ANISO;
    let ultimo = null;
    // 16 colunas x 2 linhas; cada caractere tem 5 x 8 pontos e um ponto de folga
    const passo = Math.min((W - 60) / 95, (H - 30) / 17);
    const ox = (W - passo * 95) / 2;
    const oy = (H - passo * 17) / 2;
    function escrever(l1, l2, aceso) {
      const chave = l1 + '|' + l2 + '|' + aceso;
      if (chave === ultimo) return;
      ultimo = chave;
      const fundo = aceso ? corFundo : '#0e1a2c';
      g.fillStyle = fundo;
      g.fillRect(0, 0, W, H);
      // pontos apagados
      g.fillStyle = aceso ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.025)';
      for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) for (let lin = 0; lin < 8; lin++) for (let col = 0; col < 5; col++) {
        g.fillRect(ox + (k * 6 + col) * passo, oy + (r * 9 + lin) * passo, passo * 0.84, passo * 0.84);
      }
      if (aceso) {
        const linhas = [(l1 || '').padEnd(16).slice(0, 16), (l2 || '').padEnd(16).slice(0, 16)];
        g.fillStyle = corPonto;
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        for (let r = 0; r < 2; r++) {
          for (let k = 0; k < 16; k++) {
            const ch = linhas[r][k];
            if (ch === ' ') continue;
            const x = ox + (k * 6 + 2.5) * passo;
            const base = oy + (r * 9 + 7) * passo;
            g.save();
            g.translate(x, base);
            g.scale(0.78, 1);
            g.font = '700 ' + (passo * 9.4).toFixed(1) + 'px Menlo, Consolas, "DejaVu Sans Mono", monospace';
            g.fillText(ch, 0, 0);
            g.restore();
          }
        }
        // a folga entre os pontos recorta as letras na trama 5 x 8
        g.fillStyle = fundo;
        const folga = passo * 0.16;
        for (let i = 0; i <= 95; i++) g.fillRect(ox + i * passo - folga, 0, folga, H);
        for (let j = 0; j <= 17; j++) g.fillRect(0, oy + j * passo - folga, W, folga);
        for (let k = 0; k < 16; k++) g.fillRect(ox + (k * 6 + 5) * passo - folga, 0, passo, H);
        g.fillRect(0, oy + 8 * passo - folga, W, passo);
        g.fillRect(0, 0, W, oy - folga);
        g.fillRect(0, oy + 17 * passo - folga, W, H);
        g.fillRect(0, 0, ox - folga, H);
        g.fillRect(ox + 95 * passo - folga, 0, W, H);
      }
      tex.needsUpdate = true;
    }
    return { tex, escrever };
  }

  // ============================================================== módulos prontos

  function esp32() {
    const g = new T3.Group();
    const W = 27.9;
    const L = 54.4;
    const esq = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'D2', 'D3', 'CMD', '5V'];
    const dir = ['GND', '23', '22', 'TX', 'RX', '21', 'GND', '19', '18', '5', '17', '16', '4', '0', '2', '15', 'D1', 'D0', 'CLK'];
    g.add(placaPronta(W, L, '#16191c', (c) => {
      for (let i = 0; i < 19; i++) {
        const z = -22.86 + i * 2.54;
        c.fillStyle = '#c9a64a';
        c.beginPath(); c.arc(-12.7, z, 0.85, 0, 7); c.arc(12.7, z, 0.85, 0, 7); c.fill();
        c.fillStyle = '#111';
        c.beginPath(); c.arc(-12.7, z, 0.45, 0, 7); c.fill();
        c.beginPath(); c.arc(12.7, z, 0.45, 0, 7); c.fill();
        serigrafia(c, esq[i], -10.9, z, 1.05, 'left');
        serigrafia(c, dir[i], 10.9, z, 1.05, 'right');
      }
      serigrafia(c, 'ESP32-DevKitC', 0, 17.5, 1.6);
      c.strokeStyle = 'rgba(245,245,240,.8)';
      c.lineWidth = 0.15;
      c.strokeRect(-9.6, -27.2, 19.2, 26.4);
    }));
    // módulo ESP-WROOM-32: antena e blindagem metálica
    const modulo = placaPronta(18, 25.5, '#1f2c3a', (c) => {
      c.strokeStyle = '#d8b25a';
      c.lineWidth = 0.35;
      c.beginPath();
      c.moveTo(-7, -10.5);
      for (let i = 0; i < 7; i++) { c.lineTo(-7 + i * 2, -11.8); c.lineTo(-6 + i * 2, -11.8); c.lineTo(-6 + i * 2, -9.2); c.lineTo(-5 + i * 2, -9.2); }
      c.stroke();
    }, 0.8);
    modulo.position.set(0, ESP + 0.4, -L / 2 + 12.75);
    g.add(modulo);
    const blindagem = textura(400, 440, (c, Wp, Hp) => {
      const gr = c.createLinearGradient(0, 0, Wp, Hp);
      gr.addColorStop(0, '#e6e9ec');
      gr.addColorStop(1, '#aab0b6');
      c.fillStyle = gr;
      c.fillRect(0, 0, Wp, Hp);
      c.fillStyle = '#3b4148';
      c.font = '700 40px "Instrument Sans", sans-serif';
      c.textAlign = 'center';
      c.fillText('ESP32-WROOM-32', Wp / 2, Hp * 0.42);
      c.font = '500 26px "Instrument Sans", sans-serif';
      c.fillText('Wi-Fi + BLE', Wp / 2, Hp * 0.56);
    });
    const lata = malha(new T3.BoxGeometry(16, 2.4, 17.6), [MAT.metal, MAT.metal, new T3.MeshStandardMaterial({ map: blindagem, metalness: 0.9, roughness: 0.3 }), MAT.metal, MAT.metal, MAT.metal]);
    lata.position.set(0, ESP + 0.8 + 1.2, -L / 2 + 6.4 + 8.8 + 0.5);
    g.add(lata);
    g.add(caixa(7.6, 2.8, 5.6, MAT.metal, 0, ESP + 1.4, L / 2 - 2.2));
    for (const s of [-1, 1]) {
      g.add(caixa(4, 1.6, 3, MAT.metal, s * 8.6, ESP + 0.8, L / 2 - 4));
      g.add(caixa(1.8, 0.9, 1.4, MAT.plasticoFosco, s * 8.6, ESP + 2, L / 2 - 4));
    }
    g.add(caixa(5, 1, 5, MAT.plasticoFosco, 0, ESP + 0.5, 12));
    g.add(caixa(6.5, 1.6, 3.5, MAT.plasticoFosco, -6, ESP + 0.8, 6));
    // pinos por baixo, que entram nos soquetes J1 e J2
    for (const s of [-1, 1]) {
      const b = barraMacho(19, { altura: 8.5, abaixo: 0 });
      b.rotation.x = Math.PI;
      b.position.set(s * 12.7, 0, 22.86);
      g.add(b);
    }
    return g;
  }

  function leitorSd() {
    // em pé sobre o J3; pinos ao longo de z, placa no plano yz
    const g = new T3.Group();
    const corpo = caixa(1.6, 42, 24, cor(0x1c2833, { roughness: 0.6 }), 0, 2.5 + 21, 0);
    g.add(corpo);
    g.add(caixa(2.54, 2.5, 6 * 2.54, MAT.plastico, 0, 1.25, 0));
    const rot = textura(480, 840, (c, W, H) => {
      c.fillStyle = '#1c2833';
      c.fillRect(0, 0, W, H);
      const nomes = ['CS', 'SCK', 'MOSI', 'MISO', 'VCC', 'GND'];
      c.fillStyle = '#eef2f5';
      c.font = '700 30px "Instrument Sans", sans-serif';
      c.textAlign = 'center';
      nomes.forEach((nm, i) => {
        const x = W / 2 - 2.5 * 50.8 + i * 50.8;
        c.save(); c.translate(x, H - 60); c.rotate(-Math.PI / 2); c.fillText(nm, 0, 10); c.restore();
      });
      c.font = '600 34px "Instrument Sans", sans-serif';
      c.fillText('Micro SD', W / 2, 120);
    });
    const face = new T3.Mesh(new T3.PlaneGeometry(24, 42), new T3.MeshStandardMaterial({ map: rot, roughness: 0.6 }));
    face.position.set(0.81, 23.5, 0);
    face.rotation.y = Math.PI / 2;
    g.add(face);
    g.add(caixa(2.4, 15, 14, MAT.metal, 2, 31, 0));
    const cartao = caixa(0.9, 15, 11, cor(0x22304a, { roughness: 0.5 }), 3.6, 33, 0);
    g.add(cartao);
    g.userData.cartao = cartao;
    return g;
  }

  function buzzer() {
    const g = new T3.Group();
    const topo = textura(256, 256, (c) => {
      c.fillStyle = '#151515';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#050505';
      c.beginPath(); c.arc(128, 128, 22, 0, 7); c.fill();
      c.fillStyle = '#e8e8e8';
      c.font = '700 70px "Instrument Sans", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('+', 128, 198);
    });
    const corpo = malha(new T3.CylinderGeometry(6, 6, 9.5, 40), [cor(0x161616, { roughness: 0.45 }), new T3.MeshStandardMaterial({ map: topo, roughness: 0.5 }), MAT.plasticoFosco], 0, 4.75 + 1, 0);
    g.add(corpo);
    return g;
  }

  function lcd1602() {
    const g = new T3.Group();
    // adaptador I2C por baixo
    g.add(caixa(42, 1.6, 19, cor(0x1f4f9c, { roughness: 0.6 }), -14, 1.5, 0));
    g.add(caixa(16 * 2.54, 8, 2.54, MAT.plastico, -6, 4, -14));
    const pcb = placaPronta(80, 36, '#1c6b3c', (c) => {
      for (let i = 0; i < 4; i++) { c.fillStyle = '#c9a64a'; c.beginPath(); c.arc(-37.5, -16 + i * 32 / 3 * 0 + (i < 2 ? 0 : 32), 1.3, 0, 7); c.fill(); }
      for (let i = 0; i < 16; i++) { c.fillStyle = '#c9a64a'; c.beginPath(); c.arc(-26 + i * 2.54, -15.5, 0.8, 0, 7); c.fill(); }
    });
    pcb.position.y = 8;
    g.add(pcb);
    g.add(caixa(71.2, 7, 24.2, cor(0x1a1c1f, { roughness: 0.4, metalness: 0.4 }), 0, 9.6 + 3.5, 0));
    const tela = criarLcd(64.5, 14.5, '#2552d8', '#eef4ff');
    const vidro = new T3.Mesh(new T3.PlaneGeometry(64.5, 14.5), new T3.MeshStandardMaterial({ map: tela.tex, emissiveMap: tela.tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.25 }));
    vidro.rotation.x = -Math.PI / 2;
    vidro.position.set(0, 16.62, 0);
    g.add(vidro);
    // trimpot de contraste (azul) e pinos do adaptador saindo pela esquerda
    g.add(caixa(6.5, 4.5, 6.5, cor(0x2a62d6, { roughness: 0.4 }), -28, 3, 5));
    const pinos = [];
    const nomes = ['GND', 'VCC', 'SDA', 'SCL'];
    g.add(caixa(2.5, 2.54, 4 * 2.54, MAT.plastico, -41.5, 5, 0));
    for (let i = 0; i < 4; i++) {
      const z = -3.81 + i * 2.54;
      const pino = caixa(9, 0.64, 0.64, MAT.ouro, -45, 5, z);
      g.add(pino);
      pinos.push({ p: new V3(-46.5, 5, z), d: new V3(-1, 0, 0), nome: nomes[i] });
    }
    g.userData.pinos = { I2C: pinos };
    g.userData.tela = tela;
    g.userData.vidro = vidro;
    return g;
  }

  function moduloComPinos(w, d, corPlaca, nomes, opcoes) {
    // placa pronta com uma barra de pinos macho (pinos para cima) ao longo de z, na borda x = xPinos
    const o = opcoes || {};
    const g = new T3.Group();
    const xP = o.xPinos != null ? o.xPinos : -w / 2 + 1.8;
    const n = nomes.length;
    const z0 = -(n - 1) * 1.27;
    g.add(placaPronta(w, d, corPlaca, (c) => {
      for (let i = 0; i < n; i++) {
        c.fillStyle = '#c9a64a';
        c.beginPath(); c.arc(xP, z0 + i * 2.54, 0.9, 0, 7); c.fill();
        serigrafia(c, nomes[i], xP + (o.ladoTexto || 1) * 2.2, z0 + i * 2.54, 1.15, o.ladoTexto === -1 ? 'right' : 'left');
      }
      if (o.desenhar) o.desenhar(c);
    }));
    const b = barraMacho(n, { altura: 8.5, abaixo: 0 });
    b.position.set(xP, ESP, z0);
    g.add(b);
    g.userData.pinos = { H: nomes.map((nm, i) => ({ p: new V3(xP, ESP + 2.5, z0 + i * 2.54), d: new V3(0, 1, 0), nome: nm })) };
    return g;
  }

  function sensorEncaixe(w, d, corPlaca, nomes, chip) {
    // sensor encaixado no soquete: pinos para baixo, origem no pino 1, pinos ao longo de +z
    const g = new T3.Group();
    const n = nomes.length;
    const comp = (n - 1) * 2.54;
    const corpo = placaPronta(w, d, corPlaca, (c) => {
      for (let i = 0; i < n; i++) {
        const z = -comp / 2 + i * 2.54;
        c.fillStyle = '#c9a64a';
        c.beginPath(); c.arc(-w / 2 + 1.6, z, 0.85, 0, 7); c.fill();
        serigrafia(c, nomes[i], -w / 2 + 3.2, z, 1.05, 'left');
      }
    });
    corpo.position.set(w / 2 - 1.6, 2.5 + ESP / 2 + 0, comp / 2);
    corpo.position.y = 2.5 + ESP / 2;
    g.add(corpo);
    g.add(caixa(2.54, 2.5, n * 2.54, MAT.plastico, 0, 1.25, comp / 2));
    if (chip) g.add(chip(w / 2 - 1.6, 2.5 + ESP, comp / 2));
    return g;
  }

  function zmpt() {
    const g = moduloComPinos(49, 19.5, '#1f5fae', ['VCC', 'OUT', 'GND', 'GND'], { xPinos: 22.3, ladoTexto: -1 });
    const transf = textura(300, 300, (c) => {
      c.fillStyle = '#20314f';
      c.fillRect(0, 0, 300, 300);
      c.fillStyle = '#e7edf5';
      c.font = '700 44px "Instrument Sans", sans-serif';
      c.textAlign = 'center';
      c.fillText('ZMPT101B', 150, 160);
    });
    const t = malha(new T3.BoxGeometry(19, 16, 19), [cor(0x20314f), cor(0x20314f), new T3.MeshStandardMaterial({ map: transf, roughness: 0.5 }), cor(0x20314f), cor(0x20314f), cor(0x20314f)], -4, ESP + 8, 0);
    g.add(t);
    g.add(caixa(6.5, 5, 6.5, cor(0x2a62d6, { roughness: 0.4 }), 11, ESP + 2.5, -3));
    // borne do primário (127 V)
    g.add(caixa(8, 10, 10, cor(0x2b6fc4, { roughness: 0.5 }), -19.5, ESP + 5, 0));
    for (const z of [-2.5, 2.5]) g.add(cilindro(1.6, 0.8, MAT.metal, -19.5, ESP + 10.2, z));
    g.userData.borne = new V3(-23.5, ESP + 5, 0);
    return g;
  }

  function jackP2() {
    const g = new T3.Group();
    const corpo = cilindro(4, 14, MAT.plasticoFosco, 0, 5, 0);
    corpo.rotation.z = Math.PI / 2;
    g.add(corpo);
    const porca = cilindro(4.4, 2, MAT.metal, -7.5, 5, 0);
    porca.rotation.z = Math.PI / 2;
    g.add(porca);
    // plugue do SCT encaixado
    const plugue = cilindro(3.2, 13, cor(0x222426, { roughness: 0.4 }), -15, 5, 0);
    plugue.rotation.z = Math.PI / 2;
    g.add(plugue);
    g.userData.traseira = [new V3(7, 5.8, -1.2), new V3(7, 4.2, 1.2)];
    g.userData.saidaPlugue = new V3(-21.5, 5, 0);
    return g;
  }

  function sct013() {
    const g = new T3.Group();
    const s = new T3.Shape();
    s.moveTo(-15, -20); s.lineTo(15, -20); s.quadraticCurveTo(22, -20, 22, -10); s.lineTo(22, 12);
    s.quadraticCurveTo(22, 22, 12, 22); s.lineTo(-12, 22); s.quadraticCurveTo(-22, 22, -22, 12); s.lineTo(-22, -10);
    s.quadraticCurveTo(-22, -20, -15, -20);
    const furo = new T3.Path();
    furo.absarc(0, 4, 7, 0, Math.PI * 2, true);
    s.holes.push(furo);
    const geo = new T3.ExtrudeGeometry(s, { depth: 16, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 3, curveSegments: 32 });
    geo.rotateX(-Math.PI / 2);
    const corpo = malha(geo, cor(0x1b1c1e, { roughness: 0.55 }), 0, 0.5, 0);
    g.add(corpo);
    g.add(caixa(1, 18, 30, cor(0x2b2d30), 0.5, 9, 4));
    g.userData.saidaCabo = new V3(0, 8, 21);
    return g;
  }

  function yfs201() {
    const g = new T3.Group();
    const preto = cor(0x161718, { roughness: 0.5 });
    const cano = cilindro(10, 62, preto, 0, 11, 0);
    cano.rotation.z = Math.PI / 2;
    g.add(cano);
    for (const s of [-1, 1]) {
      const rosca = cilindro(10.6, 10, cor(0x202224, { roughness: 0.7 }), s * 26, 11, 0, 32);
      rosca.rotation.z = Math.PI / 2;
      g.add(rosca);
    }
    const seta = textura(256, 256, (c) => {
      c.fillStyle = '#18191a';
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = '#eeeeee';
      c.lineWidth = 14;
      c.beginPath(); c.moveTo(128, 206); c.lineTo(128, 56); c.stroke();
      c.fillStyle = '#eeeeee';
      c.beginPath(); c.moveTo(128, 42); c.lineTo(104, 76); c.lineTo(152, 76); c.fill();
    });
    g.add(malha(new T3.CylinderGeometry(17, 17, 12, 40), [preto, new T3.MeshStandardMaterial({ map: seta, roughness: 0.5 }), preto], 0, 26, 0));
    g.add(caixa(8, 6, 6, preto, 0, 22, -16));
    g.userData.saidaFios = new V3(0, 23, -19);
    return g;
  }

  function placaSensora() {
    const g = new T3.Group();
    g.add(placaPronta(54, 40, '#b3262b', (c) => {
      c.strokeStyle = '#d3d6d9';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-24, -17); c.lineTo(-24, 17);
      c.moveTo(22, -17); c.lineTo(22, 17);
      for (let i = 0; i < 9; i++) {
        const z = -16 + i * 4;
        if (i % 2) { c.moveTo(-24, z); c.lineTo(18, z); } else { c.moveTo(22, z); c.lineTo(-20, z); }
      }
      c.stroke();
    }));
    const b = barraMacho(2, { altura: 8.5, abaixo: 0 });
    b.position.set(25.5, ESP, -1.27);
    g.add(b);
    g.userData.pinos = { H: [0, 1].map((i) => ({ p: new V3(25.5, ESP + 2.5, -1.27 + i * 2.54), d: new V3(0, 1, 0) })) };
    return g;
  }

  function comparador() {
    const g = moduloComPinos(32, 14, '#1f5fae', ['−', '+', 'S'], { xPinos: 14.3, ladoTexto: -1, desenhar: (c) => serigrafia(c, 'LM393', -2, 4.5, 1.3) });
    g.add(caixa(5, 1.6, 4, MAT.plasticoFosco, -2, ESP + 0.8, 0));
    g.add(caixa(6, 4.5, 6, cor(0x2a62d6, { roughness: 0.4 }), 6, ESP + 2.25, -2));
    const b = barraMacho(2, { altura: 8.5, abaixo: 0 });
    b.position.set(-14.3, ESP, -1.27);
    g.add(b);
    g.userData.pinos.P = [0, 1].map((i) => ({ p: new V3(-14.3, ESP + 2.5, -1.27 + i * 2.54), d: new V3(0, 1, 0) }));
    return g;
  }

  function xyk485() {
    const g = moduloComPinos(40, 20, '#14588a', ['VCC', 'TXD', 'RXD', 'GND'], { xPinos: -18.2, desenhar: (c) => { serigrafia(c, 'XY-K485', 0, 7, 1.5); serigrafia(c, 'A+', 15, -7.5, 1.3); serigrafia(c, 'B-', 15, 7.5, 1.3); } });
    g.add(caixa(5, 1.6, 4, MAT.plasticoFosco, 2, ESP + 0.8, -2));
    g.add(caixa(8, 9, 10.16, cor(0x2f8f5b, { roughness: 0.55 }), 15, ESP + 4.5, 0));
    for (const z of [-2.54, 2.54]) g.add(cilindro(1.6, 0.8, MAT.metal, 14, ESP + 9.2, z));
    g.userData.pinos.T = [-2.54, 2.54].map((z) => ({ p: new V3(19.1, ESP + 3.5, z), d: new V3(1, 0, 0), semCapa: true }));
    return g;
  }

  function tuf2000() {
    const g = new T3.Group();
    const tela = criarLcd(46, 16, '#3a8f7a', '#eafff7');
    const frente = textura(1100, 800, (c, W, H) => {
      c.fillStyle = '#d6dadd';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#20262b';
      c.beginPath(); c.roundRect(110, 80, 680, 260, 18); c.fill();
      c.fillStyle = '#3c4650';
      c.font = '700 44px "Instrument Sans", sans-serif';
      c.fillText('TUF-2000M', 840, 140);
      c.font = '500 28px "Instrument Sans", sans-serif';
      c.fillText('Ultrasonic flow meter', 840, 185);
      const teclas = ['1', '2', '3', 'MENU', '4', '5', '6', 'ENT', '7', '8', '9', '▲', '.', '0', '◀', '▼'];
      teclas.forEach((t, i) => {
        const x = 120 + (i % 4) * 170;
        const y = 410 + Math.floor(i / 4) * 92;
        c.fillStyle = '#eef0f2';
        c.beginPath(); c.roundRect(x, y, 140, 70, 12); c.fill();
        c.fillStyle = '#3c4650';
        c.font = '600 30px "Instrument Sans", sans-serif';
        c.textAlign = 'center';
        c.fillText(t, x + 70, y + 46);
        c.textAlign = 'left';
      });
    });
    const cinza = cor(0xc9cdd1, { roughness: 0.55 });
    g.add(malha(new T3.BoxGeometry(110, 26, 80), [cinza, cinza, new T3.MeshStandardMaterial({ map: frente, roughness: 0.55 }), cinza, cinza, cinza], 0, 13, 0));
    const visor = new T3.Mesh(new T3.PlaneGeometry(46, 16), new T3.MeshStandardMaterial({ map: tela.tex, emissiveMap: tela.tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 }));
    visor.rotation.x = -Math.PI / 2;
    visor.position.set(-14.5, 26.05, -23.5);
    g.add(visor);
    g.add(caixa(6, 9, 18, cor(0x2f8f5b, { roughness: 0.55 }), -57.5, 7, 22));
    g.userData.pinos = { T: [-5.08, 0, 5.08].map((z) => ({ p: new V3(-60.6, 7, 22 + z), d: new V3(-1, 0, 0), semCapa: true })) };
    g.userData.tela = tela;
    g.userData.visor = visor;
    return g;
  }

  // ============================================================== montagem da cena

  const base = placaKicad('base');
  const interfaceP = placaKicad('interface');
  const energia = placaKicad('energia');
  const ambiente = placaKicad('ambiente');
  const agua = placaKicad('agua');

  const pecas = {};
  function colocar(nome, obj, x, y, z, ry) {
    obj.position.set(x, y, z);
    obj.rotation.set(0, ry || 0, 0);
    obj.userData.final = { p: obj.position.clone(), r: obj.rotation.clone() };
    obj.name = nome;
    pecas[nome] = obj;
    cena.add(obj);
    return obj;
  }

  colocar('base', base, 0, PE, 0);
  colocar('interface', interfaceP, 0.5, PE, -87.5);
  colocar('energia', energia, -100, PE, -30);
  colocar('ambiente', ambiente, 110, PE, 0);
  colocar('agua', agua, -92, PE, 42);

  const topoSoquete = PE + ESP + SOQ; // 13,1 mm
  // ESP32 nos soquetes J1 e J2
  const padsJ1 = base.userData.pads.J1;
  colocar('esp32', esp32(), 0, topoSoquete + 2.5, (padsJ1[0].z + padsJ1[18].z) / 2);
  // leitor microSD em pé no J3 e buzzer no J4
  const padsJ3 = base.userData.pads.J3;
  colocar('sd', leitorSd(), padsJ3[0].x, topoSoquete, (padsJ3[0].z + padsJ3[5].z) / 2);
  const padsJ4 = base.userData.pads.J4;
  colocar('buzzer', buzzer(), (padsJ4[0].x + padsJ4[1].x) / 2, topoSoquete, padsJ4[0].z);
  colocar('lcd', lcd1602(), 98, 0, -92);
  colocar('zmpt', zmpt(), -100, PE, -78);
  colocar('jack', jackP2(), -140, PE, -27);
  colocar('sct', sct013(), -190, 0, -38, 0.35);
  // sensores de ambiente nos soquetes U1, U2 e U3 (origem no pino 1)
  const padsAmb = ambiente.userData.pads;
  const noAmbiente = (ref) => padsAmb[ref][0].clone().add(ambiente.position).setY(PE + ESP + SOQ);
  const chipPreto = (w, d) => (x, y, z) => caixa(w, 1, d, MAT.plasticoFosco, x, y + 0.5, z);
  const aht = sensorEncaixe(16, 11.5, '#2a3d8f', ['SDA', 'SCL', 'GND', 'VIN'], chipPreto(4, 5));
  const vl53 = sensorEncaixe(11, 25, '#5b2d8e', ['XSHUT', 'GPIO1', 'SDA', 'SCL', 'GND', 'VIN'], chipPreto(4.4, 2.4));
  const gy521 = sensorEncaixe(16, 21, '#1e5bb8', ['INT', 'AD0', 'XCL', 'XDA', 'SDA', 'SCL', 'GND', 'VCC'], chipPreto(4, 4));
  colocar('aht', aht, ...noAmbiente('U1').toArray());
  colocar('vl53', vl53, ...noAmbiente('U2').toArray());
  colocar('gy521', gy521, ...noAmbiente('U3').toArray());
  colocar('yf', yfs201(), -140, 0, 92);
  colocar('comparador', comparador(), -95, PE, 8);
  colocar('placaSensora', placaSensora(), -152, PE, 12);
  colocar('xy', xyk485(), 100, PE, 42);
  colocar('tuf', tuf2000(), 200, 0, 75);

  cena.updateMatrixWorld(true);

  // ----- cabos

  const fios = [];
  const lotes = []; // cada feixe vira uma malha só depois de pronto
  const geoCapa = new T3.BoxGeometry(2.5, 12, 2.5);
  const Y = new V3(0, 1, 0);

  function pontoMundo(obj, pino) {
    return obj.localToWorld(pino.p.clone());
  }
  function direcaoMundo(obj, pino) {
    return pino.d.clone().transformDirection(obj.matrixWorld);
  }

  function cabo(a, da, b, db, corHex, janela, opcoes) {
    const o = opcoes || {};
    const capaA = !o.semCapaA;
    const capaB = !o.semCapaB;
    const sa = capaA ? a.clone().addScaledVector(da, 12) : a.clone();
    const sb = capaB ? b.clone().addScaledVector(db, 12) : b.clone();
    const dist = sa.distanceTo(sb);
    const alto = Math.max(sa.y, sb.y) + (o.altura != null ? o.altura : 6 + dist * 0.2);
    const pts = [sa, sa.clone().addScaledVector(da, 6 + dist * 0.06)];
    for (const [f, k] of [[0.3, 0.9], [0.5, 1], [0.7, 0.9]]) {
      const q = sa.clone().lerp(sb, f);
      q.y = Math.max(q.y, alto * k);
      if (o.desvio) q.add(o.desvio.clone().multiplyScalar(Math.sin(f * Math.PI)));
      pts.push(q);
    }
    pts.push(sb.clone().addScaledVector(db, 6 + dist * 0.06), sb);
    const curva = new T3.CatmullRomCurve3(pts, false, 'centripetal');
    const geo = new T3.TubeGeometry(curva, Math.max(40, Math.round(dist / 2)), o.raio || 0.6, 7);
    const fio = malha(geo, cor(corHex, { roughness: 0.42 }));
    fio.visible = false;
    cena.add(fio);
    const reg = { fio, total: geo.index.count, janela, capas: [] };
    if (capaA) reg.capas.push({ m: capa(a, da), em: 0 });
    if (capaB) reg.capas.push({ m: capa(b, db), em: 1 });
    fios.push(reg);
    return reg;
  }

  function capa(p, d) {
    const m = malha(geoCapa, MAT.plastico);
    m.quaternion.setFromUnitVectors(Y, d);
    m.position.copy(p).addScaledVector(d, 6);
    m.visible = false;
    cena.add(m);
    return m;
  }

  const PALETA = [0xf2c230, 0x2f9e5a, 0x2f6fd6, 0x8b4fc9, 0xe8e8e8, 0x8d8d8d, 0xa0522d, 0x19b5b0, 0xf27aa2];
  function corDaRede(rede, i) {
    if (/GND/.test(rede)) return 0x202020;
    if (/5V/.test(rede)) return 0xd7262e;
    if (/3V3/.test(rede)) return 0xf08a24;
    return PALETA[i % PALETA.length];
  }

  function feixe(objA, refA, objB, refB, janela, opcoes) {
    const o = opcoes || {};
    const pa = objA.userData.pinos[refA];
    const pb = objB.userData.pinos[refB];
    const redes = o.redes || (objA.userData.pads && D.placas[objA.name] ? D.placas[objA.name].componentes.find((c) => c.ref === refA).pads.map((q) => q.rede) : []);
    const n = o.n || pa.length;
    const [t0, t1] = janela;
    const lote = [];
    for (let i = 0; i < n; i++) {
      const j = o.mapa ? o.mapa[i] : i;
      const ini = t0 + (t1 - t0) * 0.45 * (i / Math.max(1, n - 1));
      const corHex = o.cores ? o.cores[i] : corDaRede(redes[i] || '', i);
      lote.push(cabo(pontoMundo(objA, pa[i]), direcaoMundo(objA, pa[i]), pontoMundo(objB, pb[j]), direcaoMundo(objB, pb[j]), corHex,
        [ini, ini + (t1 - t0) * 0.55], { altura: o.altura != null ? o.altura + i * 0.9 : undefined, semCapaA: pa[i].semCapa, semCapaB: pb[j].semCapa, desvio: o.desvio }));
    }
    lotes.push(lote);
  }

  const P = pecas;
  feixe(base, 'J5', interfaceP, 'J1', [3.3, 3.6], { altura: 16 });
  feixe(interfaceP, 'J2', P.lcd, 'I2C', [3.82, 3.97], { altura: 10 });
  feixe(base, 'J6', energia, 'J1', [4.25, 4.45], { altura: 14 });
  feixe(P.zmpt, 'H', energia, 'U1', [4.6, 4.74], { n: 3, cores: [0xd7262e, 0xf2c230, 0x202020], altura: 12 });
  feixe(base, 'J8', ambiente, 'J1', [5.65, 5.9], { altura: 14 });
  feixe(base, 'J10', agua, 'J1', [6.65, 6.9], { altura: 18 });
  feixe(base, 'J9', P.comparador, 'H', [7.25, 7.5], { altura: 14, cores: [0x202020, 0xf08a24, 0x8b4fc9] });
  feixe(P.placaSensora, 'H', P.comparador, 'P', [7.65, 7.8], { cores: [0x8d8d8d, 0xe8e8e8], altura: 8 });
  // J7 -> XY-K485: a ordem do conversor (VCC, TXD, RXD, GND) não é a do J7 (GND, VCC, RXD, TXD)
  feixe(base, 'J7', P.xy, 'H', [8.2, 8.4], { mapa: [3, 0, 2, 1], altura: 14 });

  // fios avulsos
  const fiosYf = [0x202020, 0xd7262e, 0xf2c230];
  const saidaYf = P.yf.localToWorld(P.yf.userData.saidaFios.clone());
  agua.userData.pinos.J2.forEach((pino, i) => {
    cabo(saidaYf.clone().add(new V3((i - 1) * 1.6, 0, 0)), new V3(0, 0, -1), pontoMundo(agua, pino), direcaoMundo(agua, pino), fiosYf[i],
      [6.45 + i * 0.03, 6.58 + i * 0.03], { semCapaA: true, semCapaB: true, altura: 10, raio: 0.7 });
  });
  const tras = P.jack.userData.traseira.map((p) => P.jack.localToWorld(p.clone()));
  energia.userData.pinos.J2.forEach((pino, i) => {
    cabo(pontoMundo(energia, pino), new V3(0, 1, 0), tras[i], new V3(1, 0, 0), i === 0 ? 0xe8e8e8 : 0x202020,
      [4.78 + i * 0.02, 4.86 + i * 0.02], { semCapaA: true, semCapaB: true, altura: 10, raio: 0.5 });
  });
  cabo(P.sct.localToWorld(P.sct.userData.saidaCabo.clone()), new V3(0, 0, 1).applyQuaternion(P.sct.quaternion),
    P.jack.localToWorld(P.jack.userData.saidaPlugue.clone()), new V3(-1, 0, 0), 0x2a2c2f, [4.9, 4.98],
    { semCapaA: true, semCapaB: true, altura: 8, raio: 1.6 });
  // A e B do conversor ao medidor, e o GND do medidor junto com o GND do J7
  const tufT = P.tuf.userData.pinos.T;
  P.xy.userData.pinos.T.forEach((pino, i) => {
    cabo(pontoMundo(P.xy, pino), direcaoMundo(P.xy, pino), pontoMundo(P.tuf, tufT[i]), direcaoMundo(P.tuf, tufT[i]),
      i === 0 ? 0x2f9e5a : 0xe8e8e8, [8.6 + i * 0.04, 8.72 + i * 0.04], { semCapaA: true, semCapaB: true, altura: 10, raio: 0.6 });
  });
  const gndJ7 = base.userData.pinos.J7[0];
  cabo(pontoMundo(P.tuf, tufT[2]), direcaoMundo(P.tuf, tufT[2]), pontoMundo(base, gndJ7).addScaledVector(Y, 12), new V3(0.5, 1, 0).normalize(),
    0x202020, [8.76, 8.92], { semCapaA: true, semCapaB: true, altura: 26, raio: 0.6 });
  // cabo de força do ZMPT101B (vem de fora da cena) e cabo USB do ESP32
  const borne = P.zmpt.localToWorld(P.zmpt.userData.borne.clone());
  cabo(new V3(-360, 2.4, -55), new V3(1, 0, 0), borne, new V3(-1, 0, 0), 0xe9e6df, [4.55, 4.7],
    { semCapaA: true, semCapaB: true, altura: 6, raio: 2.4 });
  const usb = P.esp32.localToWorld(new V3(0, ESP + 1.4, 27.2 + 1));
  const plugUsb = caixa(8, 4.5, 16, cor(0x2b2e33, { roughness: 0.5 }), usb.x, usb.y, usb.z + 8);
  plugUsb.visible = false;
  cena.add(plugUsb);
  const caboUsb = cabo(new V3(40, 1.8, 330), new V3(0, 0, -1), usb.clone().add(new V3(0, 0, 16)), new V3(0, 0, 1), 0x2b2e33, [9.25, 9.42],
    { semCapaA: true, semCapaB: true, altura: 4, raio: 1.8 });
  caboUsb.capas.push({ m: plugUsb, em: 1 });

  // ----- rótulos sobre a cena

  const rotulos = [];
  const camadaRotulos = $('#rotulos');
  function rotulo(obj, local, txt, janela, alerta) {
    const ancora = new T3.Object3D();
    ancora.position.copy(local);
    obj.add(ancora);
    const e = el('div', { class: 'rotulo' + (alerta ? ' alerta' : '') }, el('span', {}, txt));
    camadaRotulos.append(e);
    rotulos.push({ ancora, e, janela, obj, visivel: false });
  }
  const padBase = (ref, i, y) => base.userData.pads[ref][i].clone().setY(y != null ? y : ESP + SOQ);
  const meioBase = (ref, y) => {
    const ps = base.userData.pads[ref];
    return ps[0].clone().add(ps[ps.length - 1]).multiplyScalar(0.5).setY(y != null ? y : ESP + SOQ);
  };
  const meioPads = (obj, ref, y) => {
    const ps = obj.userData.pads[ref];
    return ps[0].clone().add(ps[ps.length - 1]).multiplyScalar(0.5).setY(y);
  };

  rotulo(base, padBase('J5', 0, -0.2), 'Pino 1 do J5: ilha quadrada', [0.62, 1.04]);
  rotulo(base, padBase('J1', 0, -0.2), 'Pino 1 do J1', [0.68, 1.04]);
  rotulo(base, padBase('J6', 0, -0.2), 'Pino 1 do J6', [0.74, 1.04]);
  rotulo(base, padBase('J1', 0), 'J1: o 3V3 do ESP32 entra no pino 1', [1.4, 1.97]);
  rotulo(base, meioBase('J2'), 'J2', [1.4, 1.97]);
  for (const jp of ['JP1', 'JP2', 'JP3', 'JP5']) rotulo(base, meioBase(jp, ESP + 3), jp, [1.36, 1.6]);
  rotulo(base, padBase('J3', 0), 'J3: leitor microSD, CS no pino 1', [2.12, 2.97]);
  rotulo(base, padBase('J4', 0), 'J4: buzzer, + no pino 1', [2.4, 2.97]);
  rotulo(base, meioBase('J5'), 'J5 da placa-base', [3.15, 3.97]);
  rotulo(interfaceP, meioPads(interfaceP, 'J1', ESP + 2.5), 'J1 da placa de interface', [3.2, 3.97]);
  rotulo(interfaceP, meioPads(interfaceP, 'J2', ESP + 2.5), 'J2: display', [3.62, 3.97]);
  rotulo(P.lcd, new V3(-46, 6, -6), 'Adaptador I2C: GND, VCC, SDA, SCL', [3.66, 3.97]);
  rotulo(base, meioBase('J6'), 'J6 da placa-base', [4.1, 4.97]);
  rotulo(energia, meioPads(energia, 'J1', ESP + 2.5), 'J1 do módulo de energia', [4.15, 4.97]);
  rotulo(energia, meioPads(energia, 'U1', ESP + SOQ), 'U1: VCC, OUT e GND do ZMPT101B', [4.5, 4.97]);
  rotulo(P.zmpt, P.zmpt.userData.borne.clone().add(new V3(0, 6, 0)), 'Borne do primário: 127 V', [4.5, 4.97], true);
  rotulo(energia, meioPads(energia, 'J2', ESP + 1), 'J2: fios do jack do SCT-013-030', [4.78, 4.97]);
  rotulo(base, meioBase('J8'), 'J8 da placa-base', [5.1, 5.97]);
  rotulo(P.aht, new V3(6, 5, 4), 'U1: AHT10', [5.3, 5.97]);
  rotulo(P.vl53, new V3(5, 5, 7), 'U2: VL53L0X', [5.4, 5.97]);
  rotulo(P.gy521, new V3(7, 5, 9), 'U3: MPU-6050', [5.5, 5.97]);
  rotulo(base, meioBase('J10'), 'J10 da placa-base', [6.1, 6.97]);
  rotulo(agua, meioPads(agua, 'J1', ESP + 2.5), 'J1 do módulo de água', [6.15, 6.97]);
  rotulo(agua, meioPads(agua, 'J2', ESP + 11), 'J2: preto, vermelho e amarelo', [6.4, 6.97]);
  rotulo(base, meioBase('J9'), 'J9 da placa-base: 3,3 V', [7.1, 7.97]);
  rotulo(P.comparador, new V3(0, ESP + 6, -6), 'Módulo comparador', [7.15, 7.97]);
  rotulo(P.placaSensora, new V3(0, ESP + 1, 0), 'Placa sensora', [7.55, 7.97]);
  rotulo(base, meioBase('J7'), 'J7 da placa-base: GND, VCC, RXD, TXD', [8.1, 8.97]);
  rotulo(P.xy, new V3(-18, ESP + 12, -6), 'XY-K485: VCC, TXD, RXD, GND', [8.12, 8.97]);
  rotulo(P.tuf, new V3(-60, 12, 22), 'A, B e GND do medidor', [8.62, 8.97]);
  rotulo(P.tuf, new V3(10, 27, -10), 'TUF-2000M', [8.45, 8.97]);
  rotulo(P.esp32, new V3(0, ESP + 3, 30), 'Cabo USB', [9.3, 9.97]);

  // ============================================================== linha do tempo das peças

  // ----- juntar malhas paradas
  // Cada pino, soquete e resistor era um desenho separado (mais de mil por quadro). Dentro de cada
  // peça, as malhas que não se mexem sozinhas e têm o mesmo material viram uma malha só.

  const assinatura = (g) => Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize).join(',');

  function fundirGeometrias(lista) {
    const nomes = Object.keys(lista[0].geo.attributes);
    let nVert = 0;
    let nIdx = 0;
    for (const { geo } of lista) {
      nVert += geo.attributes.position.count;
      nIdx += geo.index ? geo.index.count : geo.attributes.position.count;
    }
    const saida = new T3.BufferGeometry();
    for (const n of nomes) {
      const tam = lista[0].geo.attributes[n].itemSize;
      saida.setAttribute(n, new T3.BufferAttribute(new Float32Array(nVert * tam), tam));
    }
    const indices = new (nVert > 65535 ? Uint32Array : Uint16Array)(nIdx);
    let v0 = 0;
    let i0 = 0;
    for (const { geo, matriz } of lista) {
      const g = geo.clone();
      g.applyMatrix4(matriz);
      for (const n of nomes) saida.attributes[n].array.set(g.attributes[n].array, v0 * g.attributes[n].itemSize);
      const nv = g.attributes.position.count;
      if (g.index) for (let k = 0; k < g.index.count; k++) indices[i0 + k] = g.index.array[k] + v0;
      else for (let k = 0; k < nv; k++) indices[i0 + k] = v0 + k;
      i0 += g.index ? g.index.count : nv;
      v0 += nv;
      g.dispose();
    }
    saida.setIndex(new T3.BufferAttribute(indices, 1));
    return saida;
  }

  // Caixa com um material por face: junta as faces de material igual (menos desenhos por caixa).
  function compactarFaces(o) {
    const g = o.geometry;
    if (!g.index || !g.groups.length) return;
    const unicos = [];
    const mapa = o.material.map((m) => {
      if (!unicos.includes(m)) unicos.push(m);
      return unicos.indexOf(m);
    });
    if (unicos.length === o.material.length) return;
    const nova = g.clone();
    const origem = g.index.array;
    const destino = new origem.constructor(origem.length);
    nova.clearGroups();
    let pos = 0;
    unicos.forEach((_, u) => {
      const ini = pos;
      for (const gr of g.groups) {
        if (mapa[gr.materialIndex] !== u) continue;
        destino.set(origem.subarray(gr.start, gr.start + gr.count), pos);
        pos += gr.count;
      }
      nova.addGroup(ini, pos - ini, u);
    });
    nova.setIndex(new T3.BufferAttribute(destino, 1));
    if (unicos.length === 1) nova.clearGroups();
    o.geometry = nova;
    o.material = unicos.length === 1 ? unicos[0] : unicos;
  }

  function fundirPeca(raiz, manter) {
    raiz.updateMatrixWorld(true);
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) compactarFaces(o);
      // peça miúda (pino, perna, faixa de resistor) não precisa lançar sombra
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 2.2) o.castShadow = false;
    });
    const inversa = raiz.matrixWorld.clone().invert();
    const grupos = new Map();
    raiz.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material)) return;
      for (let p = o; p && p !== raiz; p = p.parent) if (manter.has(p) || !p.visible) return;
      const g = o.geometry;
      if (Object.values(g.attributes).some((a) => a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array))) return;
      const matriz = new T3.Matrix4().multiplyMatrices(inversa, o.matrixWorld);
      if (matriz.determinant() <= 0) return;
      const chave = o.material.uuid + '|' + assinatura(g) + '|' + o.castShadow + o.receiveShadow;
      if (!grupos.has(chave)) grupos.set(chave, []);
      grupos.get(chave).push({ o, geo: g, matriz });
    });
    for (const lista of grupos.values()) {
      if (lista.length < 2) continue;
      const junta = new T3.Mesh(fundirGeometrias(lista), lista[0].o.material);
      junta.castShadow = lista[0].o.castShadow;
      junta.receiveShadow = lista[0].o.receiveShadow;
      raiz.add(junta);
      for (const { o } of lista) o.removeFromParent();
    }
  }

  const manter = new Set([P.sd.userData.cartao]);
  if (botaoTela) manter.add(botaoTela.grupo);
  for (const obj of Object.values(pecas)) fundirPeca(obj, manter);

  // Feixe pronto: os fios do feixe viram uma malha (cor por vértice) e as capas outra.
  const corVertice = new T3.Color();
  const feixesProntos = [];
  for (const regs of lotes) {
    const partes = regs.map((r) => {
      const g = r.fio.geometry.clone();
      const n = g.attributes.position.count;
      const cores = new Float32Array(n * 3);
      corVertice.copy(r.fio.material.color);
      for (let k = 0; k < n; k++) corVertice.toArray(cores, k * 3);
      g.setAttribute('color', new T3.BufferAttribute(cores, 3));
      r.fio.updateMatrixWorld();
      return { geo: g, matriz: r.fio.matrixWorld };
    });
    const fiosJuntos = malha(fundirGeometrias(partes), new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
    partes.forEach((p) => p.geo.dispose());
    const capas = regs.flatMap((r) => r.capas.map((c) => { c.m.updateMatrixWorld(); return { geo: c.m.geometry, matriz: c.m.matrixWorld }; }));
    const malhas = [fiosJuntos];
    if (capas.length) malhas.push(malha(fundirGeometrias(capas), MAT.plastico));
    for (const m of malhas) { m.visible = false; cena.add(m); }
    const lote = { fim: Math.max(...regs.map((r) => r.janela[1])), malhas, pronto: false };
    for (const r of regs) r.lote = lote;
    feixesProntos.push(lote);
  }

  function ruido(i) { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }
  const suave = (x) => x * x * (3 - 2 * x);
  const saida = (x) => 1 - Math.pow(1 - x, 3);
  const limitar = (x) => Math.min(1, Math.max(0, x));

  const animadas = [];
  function animar(nome, janela, alturaExplosao) {
    const obj = pecas[nome];
    const i = animadas.length;
    const f = obj.userData.final;
    const explodida = {
      p: new V3(f.p.x * 1.04, f.p.y + alturaExplosao, f.p.z * 1.04),
      r: new T3.Euler((ruido(i) - 0.5) * 0.3, f.r.y + (ruido(i + 7) - 0.5) * 0.5, (ruido(i + 13) - 0.5) * 0.3),
    };
    animadas.push({ obj, nome, janela, explodida, i, atraso: ruido(i + 3) * 0.18 });
  }

  animar('base', [1.05, 1.35], 18);
  animar('esp32', [1.45, 1.85], 92);
  animar('sd', [2.1, 2.38], 128);
  animar('buzzer', [2.4, 2.62], 118);
  animar('interface', [3.05, 3.28], 58);
  animar('lcd', [3.6, 3.78], 96);
  animar('energia', [4.05, 4.24], 52);
  animar('zmpt', [4.42, 4.58], 92);
  animar('jack', [4.7, 4.78], 82);
  animar('sct', [4.82, 4.92], 70);
  animar('ambiente', [5.05, 5.24], 50);
  animar('aht', [5.26, 5.4], 104);
  animar('vl53', [5.36, 5.5], 116);
  animar('gy521', [5.46, 5.6], 126);
  animar('agua', [6.05, 6.24], 44);
  animar('yf', [6.24, 6.44], 84);
  animar('comparador', [7.05, 7.24], 64);
  animar('placaSensora', [7.48, 7.64], 38);
  animar('xy', [8.05, 8.2], 70);
  animar('tuf', [8.4, 8.6], 32);

  const cartaoSd = P.sd.userData.cartao;
  const cartaoFinal = cartaoSd.position.y;

  function aplicarPecas(T, s) {
    for (const a of animadas) {
      const o = a.obj;
      const f = o.userData.final;
      const ex = a.explodida;
      const flutua = movimentoReduzido ? 0 : Math.sin(s * 0.7 + a.i * 1.7) * 2.2;
      if (a.nome === 'base') {
        // abre explodida, pousa com o cobre para cima (cuidados) e vira de volta no Passo 1
        if (T < 0.5) {
          o.visible = true;
          o.position.copy(ex.p).y += flutua;
          o.rotation.copy(ex.r);
        } else if (T < a.janela[0]) {
          const u = suave(limitar((T - 0.5) / 0.42));
          o.visible = true;
          o.position.lerpVectors(ex.p, f.p, u);
          o.position.y += (1 - u) * flutua + Math.sin(Math.PI * u) * 40 + u * 12;
          o.rotation.set(ex.r.x * (1 - u) + Math.PI * u, ex.r.y * (1 - u), ex.r.z * (1 - u));
        } else {
          const u = suave(limitar((T - a.janela[0]) / (a.janela[1] - a.janela[0])));
          o.position.copy(f.p);
          o.position.y += Math.sin(Math.PI * u) * 45 + (1 - u) * 12;
          o.rotation.set(Math.PI * (1 - u), 0, 0);
        }
        continue;
      }
      if (T < 1) {
        const u = suave(limitar((T - 0.42 - a.atraso) / 0.34));
        o.visible = u < 1;
        o.position.copy(ex.p);
        o.position.y += flutua * (1 - u) + u * u * 700;
        o.rotation.copy(ex.r);
      } else if (T < a.janela[0]) {
        o.visible = false;
      } else {
        const u = saida(limitar((T - a.janela[0]) / (a.janela[1] - a.janela[0])));
        o.visible = true;
        o.position.copy(f.p);
        o.position.y += (1 - u) * 150;
        o.rotation.set(0, f.r.y + (1 - u) * 0.5, 0);
      }
    }
    // cartão microSD desliza para dentro do leitor
    const uc = saida(limitar((T - 2.66) / 0.24));
    cartaoSd.position.y = cartaoFinal + (1 - uc) * 22;
  }

  function aplicarFios(T) {
    for (const lote of feixesProntos) {
      lote.pronto = T >= lote.fim;
      for (const m of lote.malhas) m.visible = lote.pronto;
    }
    for (const f of fios) {
      if (f.lote && f.lote.pronto) {
        f.fio.visible = false;
        for (const c of f.capas) c.m.visible = false;
        continue;
      }
      const u = limitar((T - f.janela[0]) / (f.janela[1] - f.janela[0]));
      f.fio.visible = u > 0;
      if (u > 0) f.fio.geometry.setDrawRange(0, Math.ceil(f.total * u / 6) * 6);
      for (const c of f.capas) c.m.visible = c.em === 0 ? u > 0 : u >= 0.999;
    }
  }

  // ----- display, LEDs e medidor

  const telaLcd = P.lcd.userData.tela;
  const vidroLcd = P.lcd.userData.vidro;
  const telaTuf = P.tuf.userData.tela;
  let ligadoEm = null;
  let ultimoEstado = '';

  // Devolve true quando algum LED, o display ou o medidor mudou (a cena precisa ser redesenhada).
  function aplicarDispositivo(T, agora) {
    const ligado = T >= 9.44;
    if (ligado && ligadoEm == null) ligadoEm = agora;
    if (!ligado) ligadoEm = null;
    const desde = ligado ? agora - ligadoEm : 0;
    let estado = {};
    let l1 = '';
    let l2 = '';
    if (ligado) {
      if (desde < 1000) {
        estado = { azul: 1, verde: 1, amarelo: 1, vermelho: 1, branco: 1 };
      } else {
        const comb = T >= 11 && T < 12 ? combinacoes[combinacaoAtual] : combinacoes[0];
        const fase = comb.fases[Math.floor(agora / 2000) % comb.fases.length];
        for (const [c, modo] of Object.entries(fase)) {
          estado[c] = modo === 'fixo' ? 1 : (Math.floor(agora / PISCA_MS[c]) % 2 === 0 ? 1 : 0);
        }
      }
      if (desde < 3500 && T < 10) {
        l1 = 'Todos sensores';
        l2 = 'Cartao SD: OK';
      } else {
        const tela = telas[T >= 10 ? telaAtual : 0];
        [l1, l2] = tela.linhas;
        const comb = combinacoes[combinacaoAtual];
        if (T >= 11 && T < 12 && comb.avisoSd && Math.floor(agora / 3000) % 2 === 1) l2 = 'Cartao SD: ERRO';
      }
    }
    for (const c of CORES_LED) {
      const L = leds[c];
      if (!L) continue;
      const v = estado[c] ? 1 : 0;
      if (v !== L.aceso) {
        L.aceso = v;
        L.mat.emissiveIntensity = v ? 2.4 : 0;
        L.mat.opacity = v ? 0.96 : 0.82;
        L.brilho.material.opacity = v ? 0.9 : 0;
      }
    }
    telaLcd.escrever(l1, l2, ligado);
    vidroLcd.material.emissiveIntensity = ligado ? 0.95 : 0.05;
    const tufLigado = T >= 9.6;
    telaTuf.escrever('', '', tufLigado);
    P.tuf.userData.visor.material.emissiveIntensity = tufLigado ? 0.9 : 0.05;
    const chave = CORES_LED.map((c) => estado[c] ? 1 : 0).join('') + l1 + '|' + l2 + ligado + tufLigado;
    const mudou = chave !== ultimoEstado;
    ultimoEstado = chave;
    return mudou;
  }

  function apertarBotao3D() {
    if (botaoTela) botaoTela.apertado = performance.now();
  }

  // ----- câmera

  // Cada vista vale a partir de t; a câmera chega nela nos `dur` anteriores a t e fica parada até a próxima.
  const CAMERAS = [
    { t: 0, dur: 0, pos: [380, 520, 760], alvo: [-10, 40, 20] },
    { t: 0.9, dur: 0.45, pos: [30, 200, 175], alvo: [0, 6, 0] },
    { t: 1.12, dur: 0.2, pos: [70, 175, 190], alvo: [0, 8, 2] },
    { t: 2.1, dur: 0.25, pos: [120, 135, 150], alvo: [14, 10, 6] },
    { t: 3.1, dur: 0.25, pos: [60, 300, 140], alvo: [56, 0, -84] },
    { t: 4.1, dur: 0.25, pos: [-130, 290, 190], alvo: [-138, 0, -46] },
    { t: 5.1, dur: 0.25, pos: [120, 240, 200], alvo: [100, 4, 4] },
    { t: 6.1, dur: 0.25, pos: [-55, 240, 265], alvo: [-115, 0, 62] },
    { t: 7.1, dur: 0.25, pos: [-45, 210, 175], alvo: [-108, 0, 10] },
    { t: 8.1, dur: 0.25, pos: [170, 390, 400], alvo: [140, 0, 50] },
    { t: 9.15, dur: 0.3, pos: [70, 610, 560], alvo: [-20, 0, 0] },
    { t: 10.15, dur: 0.3, pos: [40, 330, 110], alvo: [48, 0, -88] },
    { t: 11.15, dur: 0.3, pos: [-2, 130, -18], alvo: [-3, 2, -96] },
    { t: 12.15, dur: 0.3, pos: [40, 600, 560], alvo: [-8, 0, -10] },
  ];
  const posCam = new V3();
  const alvoCam = new V3();
  const posAlvo = new V3();
  const alvoAlvo = new V3();

  function cameraEm(T) {
    let i = 0;
    while (i < CAMERAS.length - 1 && T > CAMERAS[i + 1].t) i++;
    const a = CAMERAS[i];
    const b = CAMERAS[Math.min(i + 1, CAMERAS.length - 1)];
    const u = a === b ? 0 : suave(limitar((T - (b.t - b.dur)) / b.dur));
    posAlvo.set(...a.pos).lerp(new V3(...b.pos), u);
    alvoAlvo.set(...a.alvo).lerp(new V3(...b.alvo), u);
  }

  function ajustarTamanho() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (w > 960) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    medir();
    redesenhar = true;
  }

  // ----- clique no botão da placa de interface

  const raio = new T3.Raycaster();
  const ponteiro = new T3.Vector2();
  let Tvis = 0;

  function noBotao(ev) {
    if (!botaoTela || Tvis < 9.5) return false;
    ponteiro.set(ev.clientX / window.innerWidth * 2 - 1, -(ev.clientY / window.innerHeight) * 2 + 1);
    raio.setFromCamera(ponteiro, camera);
    return raio.intersectObject(botaoTela.grupo, true).length > 0;
  }
  canvas.addEventListener('pointerdown', (ev) => { if (noBotao(ev)) trocarTela(1); });
  canvas.addEventListener('pointermove', (ev) => { canvas.style.cursor = noBotao(ev) ? 'pointer' : ''; });

  // ----- quadro a quadro

  let ultimo = performance.now();
  let TvisDesenhado = -1;
  let redesenhar = true;
  let desenhouAntes = false;
  let lentos = 0;
  const vetor = new V3();

  // Só desenha quando algo muda: rolagem, câmera chegando, peças flutuando na abertura,
  // LEDs piscando ou o botão afundando. Parado lendo um passo, a placa de vídeo descansa.
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (document.hidden) return;
    const dtMs = agora - ultimo;
    const dt = Math.min(0.1, dtMs / 1000);
    ultimo = agora;
    const T = tempoDaRolagem();
    Tvis = movimentoReduzido ? T : Tvis + (T - Tvis) * (1 - Math.exp(-dt * 7));
    if (Math.abs(T - Tvis) < 0.0005) Tvis = T;
    atualizarNavegacao(T);

    const flutuando = !movimentoReduzido && Tvis < 1;
    const mexeu = redesenhar || flutuando || Tvis !== TvisDesenhado;
    if (mexeu) {
      aplicarPecas(Tvis, agora / 1000);
      aplicarFios(Tvis);
    }
    const dispositivo = aplicarDispositivo(Tvis, agora);
    const apertando = botaoTela && agora - botaoTela.apertado < 220;
    if (botaoTela && (apertando || redesenhar)) {
      const k = limitar((agora - botaoTela.apertado) / 180);
      botaoTela.tampa.position.y = botaoTela.base - Math.sin(Math.PI * k) * 0.9;
    }

    cameraEm(Tvis);
    const amort = movimentoReduzido ? 1 : 1 - Math.exp(-dt * 5);
    const andando = posCam.distanceToSquared(posAlvo) > 1e-3 || alvoCam.distanceToSquared(alvoAlvo) > 1e-3;
    if (!mexeu && !andando && !dispositivo && !apertando) {
      desenhouAntes = false;
      return;
    }
    posCam.lerp(posAlvo, amort);
    alvoCam.lerp(alvoAlvo, amort);
    camera.position.copy(posCam);
    camera.lookAt(alvoCam);
    if (mexeu || apertando) renderer.shadowMap.needsUpdate = true;
    renderer.render(cena, camera);
    TvisDesenhado = Tvis;
    redesenhar = false;

    // Se os quadros seguidos passam de 30 ms, baixa a resolução um pouco (até 1x).
    if (desenhouAntes && dtMs > 30) lentos++;
    else lentos = Math.max(0, lentos - 1);
    desenhouAntes = true;
    if (lentos > 24 && razao > 1) {
      razao = Math.max(1, razao - 0.25);
      renderer.setPixelRatio(razao);
      ajustarTamanho();
      lentos = 0;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const r of rotulos) {
      const dentro = Tvis >= r.janela[0] && Tvis <= r.janela[1] && r.obj.visible;
      let mostrar = false;
      if (dentro) {
        r.ancora.getWorldPosition(vetor);
        vetor.project(camera);
        if (vetor.z < 1 && Math.abs(vetor.x) < 1.1 && Math.abs(vetor.y) < 1.1) {
          mostrar = true;
          r.e.style.transform = 'translate(' + ((vetor.x + 1) / 2 * w - 4.5).toFixed(1) + 'px,' + ((1 - vetor.y) / 2 * h - 10).toFixed(1) + 'px)';
        }
      }
      if (mostrar !== r.visivel) {
        r.visivel = mostrar;
        r.e.classList.toggle('visivel', mostrar);
      }
    }
  }

  ajustarTamanho();
  cameraEm(tempoDaRolagem());
  posCam.copy(posAlvo);
  alvoCam.copy(alvoAlvo);
  Tvis = tempoDaRolagem();
  window.addEventListener('resize', ajustarTamanho);
  new ResizeObserver(medir).observe(document.body);
  if (document.fonts) document.fonts.ready.then(medir);
  requestAnimationFrame(quadro);
})();
