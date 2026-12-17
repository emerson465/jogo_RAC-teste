/**
 * ============================================================================
 * ROTEIRO E DIÁLOGOS COMPLETOS — OETR: MISSÃO MODERNIZA (RAC OETR 2026 v9)
 * ============================================================================
 */
const _oetrDlgRoot = typeof globalThis !== 'undefined' ? globalThis : window;
_oetrDlgRoot.OETR = _oetrDlgRoot.OETR || {};

_oetrDlgRoot.OETR.Dialogues = (function () {
  function charName(id) {
    const c = _oetrDlgRoot.OETR.CONFIG && _oetrDlgRoot.OETR.CONFIG.characters[id];
    return c ? c.name : id;
  }

  return {
    charName,

    // 1.1 Diálogos opcionais Pré-RAC no Rio Vermelho (4 Regionais OETR)
    preRacNpcs: {
      bolandeira: [
        { speaker: 'bolandeira', expr: 'tranquilo', text: 'Bom dia, Marília! OETR-1 Bolandeira (UMB) pronta para o balanço anual da nossa Gerência.' },
      ],
      piraja: [
        { speaker: 'piraja', expr: 'confiante', text: 'OETR-3 Pirajá (UMJ) na área! Trouxemos os números reais de campo para a RAC.' },
      ],
      federacao: [
        { speaker: 'federacao', expr: 'animado', text: 'OETR-2 Federação (UMF) presente, Marília! Só esperando você abrir o balanço da OETR.' },
      ],
      cabula: [
        { speaker: 'cabula', expr: 'relogio', text: 'Cheguei no horário! OETR-4 Cabula (UML) fechou o painel pronta para mais uma RAC.' },
      ],
      rafael: [
        { speaker: 'rafael', expr: 'sorrindo', text: 'Bom dia, Marília! Gerência OE/OET junto com as 4 OETRs — vamos abrir a RAC 2026 com dados reais de campo.' },
      ],
    },

    // Diálogos opcionais Pós-4/4 no Rio Vermelho e pré-duelo na Assessoria (Gerente Rafael OE/OET)
    postRacNpcs: {
      rafael: [
        { speaker: 'rafael', expr: 'comemorando', text: 'Virada histórica pós-DL! 247,8 km lavados, IRE 17,8 h/SS, SRP 99,4% e ProcessFlow SLA 82% — gere a Nota Técnica!' },
      ],
    },
    assessoriaNpcs: {
      rafael: [
        { speaker: 'rafael', expr: 'confiante', text: 'Marília, a OE/OET está fechada com vocês! Separe real Jan–Nov de Dez* e protocolo garantido com o Assessor.' },
      ],
    },

    // Objetos interativos & Easter Eggs
    objects: {
      cafeteira: [
        { speaker: 'gerente', expr: 'sorrindo', text: '☕ Café forte do Rio Vermelho! Energia da Marília em 100% para conduzir a RAC OETR 2026!' },
      ],
      quadroAntes: [
        { speaker: 'gerente', expr: 'confiante', text: '📊 Painel OETR/OE/DO: "Gerência de Redes e Ramais — 4 regionais reunidas para o balanço 2026."' },
      ],
      quadroDepois: [
        { speaker: 'gerente', expr: 'determinada', text: '📊 Metas OETR 2026: IRE ≤ 20,0 h/SS, SRP ≥ 91,6% e Lavagem de 160 km/ano (40 km por OETR).' },
        { speaker: 'gerente', expr: 'atenta', text: '📊 Nos indicadores de extravasamento: meta anual IVRE 4,80 OS/km e ISE 6,36 OS/km.' },
      ],
      quadroFinal: [
        { speaker: 'gerente', expr: 'comemorando', text: '📊 Consolidado OETR: 247,8 km lavados (154,9%), IRE 17,8 h/SS (nov) e SRP 99,4% (out)!' },
        { speaker: 'gerente', expr: 'confiante', text: '📊 ProcessFlow em SLA 82% (139 processos) e pontos de atenção mapeados: ISE 7,53 e IVRE 5,97.' },
      ],
      portaTrancada: [
        { speaker: 'gerente', expr: 'atenta', text: '🔒 Porta da Assessoria: "Ainda não! Preciso consolidar as 4 OETRs na Nota Técnica primeiro!"' },
      ],
      armarioCarimbos: [
        { speaker: 'gerente', expr: 'sorrindo', text: '🗄️ Armário da Assessoria: carimbos "Revisar Dez*", "Validar COPAE 47,2 km" e "Faltou Vírgula"...' },
      ],
    },

    // NPCs de Campo (valorização da equipe na ponta — chaves internas preservadas)
    fieldNpcs: {
      barcino: [
        { speaker: 'barcino', expr: 'animada', name: 'Técnico — Cons. Bolandeira', text: 'Caminhão pronto, Marília! Pós-DL com o Consórcio Bolandeira, a pressão voltou com tudo na OETR-1!' },
      ],
      hydrosistem: [
        { speaker: 'hydrosistem', expr: 'confiante', name: 'Técnico da Hydrossistem', text: 'Nas ladeiras da OETR-3 não tem moleza! A Hydrossistem mantém o fluxo firme em Pirajá e Simões Filho.' },
      ],
      ramalOp: [
        { speaker: 'ramalOp', expr: 'sorrindo', name: 'Operador — Consórcio EL', text: 'Rede pública e ramal predial exigem frentes certas: cada calçada seca é vitória na OETR-2!' },
      ],
      programador: [
        { speaker: 'programador', expr: 'empolgado', name: 'Programador SS — OETR-4', text: 'SS caiu no ProcessFlow, já vai para o Consórcio EL! Lead Time 6d e agilidade máxima no Cabula!' },
      ],
      morador: [
        { speaker: 'morador1', expr: 'radiante', name: 'Morador do Bairro', text: 'Valeu, pessoal da Embasa! Rede limpa e atendimento rápido — o bairro agradece demais!' },
      ],
    },

    // 1.2 Cutscene Principal da RAC (abertura na Gerência OETR / OE / DO)
    racIntro: [
      { speaker: 'gerente', expr: 'sorrindo', text: 'Bom dia, time! Vamos abrir a RAC 2026 da Gerência de Redes e Ramais — OETR, OE e DO.' },
      { speaker: 'gerente', expr: 'confiante', text: 'Estão na mesa nossas 4 regionais: OETR-1 Bolandeira, OETR-2 Federação, OETR-3 Pirajá e OETR-4 Cabula.' },
      { speaker: 'cabula', expr: 'confiante', text: 'Vamos revisar o retrato completo do ano — começando pelo choque que enfrentamos no 1º semestre.' },
      { speaker: 'bolandeira', expr: 'tranquilo', text: 'Abre o painel do 1º semestre, Marília... foi ali que o Efeito Dominó testou toda a operação.' },
    ],

    // 1.3 Cenário do 1º Semestre (Efeito Dominó) -> Virada Pós-DL em Mai/2026
    racModerniza: [
      { speaker: 'sistema', expr: 'alerta', text: '⚠️ 1º SEMESTRE 2026 — EFEITO DOMINÓ: transição de mar/26 deixou estrutura reduzida até estabilizar.' },
      { speaker: 'bolandeira', expr: 'assustado', text: 'Somou com a DL desde out/2024 e lavagens travadas desde nov/2024! Jan–Mai ficou em só 48,2 km.' },
      { speaker: 'piraja', expr: 'tenso', text: 'E ainda teve obras externas de VLT, CONDER e PMS, além de 47,2 km de defasagem cadastral no COPAE!' },
      { speaker: 'federacao', expr: 'incredulo', text: 'O impacto bateu no painel: IRE foi a 31,9 h/SS em abr e 26,7h em jun (meta 20,0h)!' },
      { speaker: 'cabula', expr: 'choque', text: 'O SRP caiu para 84,8% frente à meta de 91,6%! Pressão máxima sobre equipes e contratos.' },
      { speaker: 'gerente', expr: 'seria', text: 'Mas estabilizamos a estrutura no fim do 1º semestre e preparamos a virada operacional em mai/2026!' },
      { speaker: 'gerente', expr: 'determinada', text: 'Saímos da DL com Consórcio Bolandeira (OETR-1) e Hydrossistem (OETR-3), junto ao Consórcio EL (OETR-2/4)!' },
      { speaker: 'gerente', expr: 'confiante', text: 'Com gestão digital no ProcessFlow, vamos a campo nas 4 OETRs e levar a Nota Técnica ao Assessor!' },
    ],

    // 3. Barks do Mapa de Salvador (RAC OETR 2026 — v9)
    overworldBarks: {
      bolandeira: 'OETR-1 · UMB · Consórcio Bolandeira — Meta: 40 km de lavagem preventiva (Salvador e Lauro de Freitas).',
      piraja: 'OETR-3 · UMJ · Hydrossistem — Meta: IVRE ≤ 4,80 OS/km na rede pública (Pirajá e Simões Filho).',
      federacao: 'OETR-2 · UMF · Consórcio EL — Meta: ISE ≤ 6,36 OS/km (redes públicas, ramais prediais e EEE).',
      cabula: 'OETR-4 · UML · Consórcio EL — Meta: IRE ≤ 20,0 h/SS com agilidade digital no ProcessFlow.',
      rio_vermelho_locked: 'Base da Gerência — Sala da RAC & Assessoria. Conclua as 4 OETRs para fechar a Nota Técnica com Marília e Rafael antes da Assessoria.',
      rio_vermelho_ready: 'Base da Gerência — Sala da RAC & Assessoria: 4/4 OETRs concluídas! Feche a Nota Técnica com Marília e Rafael para defender na Assessoria!',
    },

    // 4. Missão 1 — OETR-1 Bolandeira (UMB)
    bolandeiraIntro: [
      { speaker: 'bolandeira', expr: 'aliviado', text: 'Bem-vinda à OETR-1, Marília! Saímos da DL em mai/26 com o Consórcio Bolandeira (R$ 40,66M).' },
      { speaker: 'gerente', expr: 'atenta', text: 'Atendendo Salvador e Lauro de Freitas! Em jun/26 o choque deixou IRE em 51,8h e SRP em 70,7%.' },
      { speaker: 'bolandeira', expr: 'determinado', text: 'Exato! Com lavagens travadas desde nov/24, a meta anual de 40 km virou prioridade absoluta.' },
      { speaker: 'bolandeira', expr: 'instruindo', text: 'Vá aos PVs críticos no mapa e acione o hidrojato na faixa verde para virar o jogo!' },
    ],
    bolandeiraOutro: [
      { speaker: 'bolandeira', expr: 'comemorando', text: 'Virada histórica! Lavamos 72,92 km até out/26 — 182,3% da meta de 40 km com o Consórcio Bolandeira!' },
      { speaker: 'bolandeira', expr: 'orgulhoso', text: 'O IRE caiu de 51,8h para 23,6 h/SS e o SRP subiu a 84,4%! Destaque ao Bairro da Paz (700 m DN 400; 28,8 t).' },
      { speaker: 'gerente', expr: 'sorrindo', text: 'Com SES Mussurunga e Plano Verão (20 km Itinga/São Cristóvão), 1º selo garantido! Bora a Pirajá!' },
    ],

    // 5. Missão 2 — OETR-3 Pirajá (UMJ)
    pirajaIntro: [
      { speaker: 'piraja', expr: 'focado', text: 'Bem-vinda à OETR-3, Marília! Pós-DL de mai/26, a Hydrossistem (R$ 50,31M) cobriu Pirajá e Simões Filho.' },
      { speaker: 'gerente', expr: 'atenta', text: 'Obras de VLT e CONDER pesaram muito: em mai/26 o IRE chegou a 44,2h e em jun/26 o SRP foi 71,3%.' },
      { speaker: 'piraja', expr: 'analitico', text: 'Agora o alvo é o IVRE da rede pública (meta 4,80 OS/km)! Nas ladeiras, vários trechos travaram.' },
      { speaker: 'piraja', expr: 'instruindo', text: 'Gire os trechos no painel até o coletor tronco para a Hydrossistem limpar os bloqueios!' },
    ],
    pirajaOutro: [
      { speaker: 'piraja', expr: 'orgulhoso', text: 'Líder de lavagem na OETR: 93,96 km (234,9% da meta)! E IVRE chegou a 4,86 OS/km em nov/26 (meta 4,80).' },
      { speaker: 'piraja', expr: 'comemorando', text: 'Mantemos atenção à proj. Dez* (5,09*) e seguimos no acompanhamento firme com a Hydrossistem!' },
      { speaker: 'gerente', expr: 'confiante', text: 'E a desativação da EEE Pedrinhas (57 m por gravidade em Plataforma) brilhou! Vamos à Federação!' },
    ],

    // 6. Missão 3 — OETR-2 Federação (UMF — Leonardo, Sup. Federação)
    federacaoIntro: [
      { speaker: 'federacao', expr: 'preocupado', text: 'Que bom te ver na OETR-2, Marília! Aqui com o Consórcio EL o desafio central é o ISE (meta 6,36 OS/km).' },
      { speaker: 'gerente', expr: 'seria', text: 'Enquanto o IVRE mede só rede pública, o ISE soma rede, ramais prediais e EEE — sob pressão de VLT/CONDER/PMS.' },
      { speaker: 'federacao', expr: 'serio', text: 'No consolidado, ramais puxam ~1,87 OS/km de gap (ISE 8,24* vs. IVRE 6,37*). Não dá para errar a equipe!' },
      { speaker: 'federacao', expr: 'confiante', text: 'Identifique cada chamado no mapa e despache Rede ou Ramal sem gerar retrabalho!' },
    ],
    federacaoOutro: [
      { speaker: 'federacao', expr: 'radiante', text: 'Resposta firme na OETR-2: SRP 96,1%, IRE em 13,6 h/SS (-31,9% vs. meta 20h) e 48,99 km lavados (122,5%)!' },
      { speaker: 'federacao', expr: 'confiante', text: 'Fechamos nov/26 com ISE 6,74 OS/km sob pressão de ramais, entregando Gamboa (99 m DN 200) e 192 m em Brotas/Centro/Pau Miúdo.' },
      { speaker: 'gerente', expr: 'animada', text: 'E ainda 22,3 km no Bonfim/Verão! Três OETRs no bolso — só falta o Cabula contra o relógio!' },
    ],

    // 7. Missão 4 — OETR-4 Cabula (UML)
    cabulaIntro: [
      { speaker: 'cabula', expr: 'apontando', text: 'Marília, bora acelerar! Na OETR-4 com o Consórcio EL a meta é IRE ≤ 20,0 h/SS da geração ao fim da SS.' },
      { speaker: 'gerente', expr: 'ligada', text: 'E com gestão digital no ProcessFlow (139 processos · SLA 82% · Lead Time 6d), cada minuto conta!' },
      { speaker: 'cabula', expr: 'empolgado', text: 'Nada de SS parada: pegue no terminal, carimbe na programação e feche em campo no menor tempo!' },
    ],
    cabulaOutro: [
      { speaker: 'cabula', expr: 'vibrando', text: 'Líder da OETR! IRE em 7,7 h/SS (-61,7% abaixo da meta 20h) e SRP de 99,2% em 8.661/8.734 SS!' },
      { speaker: 'cabula', expr: 'orgulhoso', text: 'Caça-Esgoto (128 imóveis), APA Mata Escura (420,3 m) e Grade de PVC (8 aletas) antifurto e anticorrosão!' },
      { speaker: 'gerente', expr: 'comemorando', text: 'E a desativação da Captação Locadora na Ribeira (29,8 m DN150 — Rua Mq. de Santo Amaro / Rua Álvaro Cova)!' },
      { speaker: 'gerente', expr: 'sorrindo', text: 'Os 4 selos das OETRs estão garantidos! Vamos voltar ao Rio Vermelho consolidar a Nota Técnica!' },
    ],

    // 8.1 Reunião de Fechamento no Rio Vermelho
    racClosing: [
      { speaker: 'bolandeira', expr: 'sorrindo', text: 'OETR-1 (Cons. Bolandeira): 72,92 km lavados (182,3%) e IRE caindo de 51,8h para 23,6 h/SS!' },
      { speaker: 'piraja', expr: 'sorrindo', text: 'OETR-3 (Hydrossistem): 93,96 km (234,9%), IVRE 4,86 nov/26 e EEE Pedrinhas desativada!' },
      { speaker: 'federacao', expr: 'sorrindo', text: 'OETR-2 (Cons. EL): SRP 96,1%, IRE 13,6h, 48,99 km lavados e ISE 6,74 nov/26 frente a ramais!' },
      { speaker: 'cabula', expr: 'sorrindo', text: 'OETR-4 (Cons. EL): IRE líder 7,7 h/SS, SRP 99,2%, Case Ribeira e Grade de PVC!' },
      { speaker: 'gerente', expr: 'determinada', text: 'Consolidado OETR: 247,8 km (154,9%), IRE 17,8 h/SS nov, SRP 99,4% out e real Jan–Nov ISE 7,53 / IVRE 5,97!' },
      { speaker: 'gerente', expr: 'confiante', text: 'Carteira R$ 199,24M (R$ 117,12M realizados), ProcessFlow SLA 82% e pós-Destack (27/10/2026) — vou gerar a Nota!' },
    ],
    notaForged: [
      { speaker: 'gerente', expr: 'comemorando', text: 'Nota Técnica RAC OETR 2026 pronta! Agora vamos à Sala da Assessoria à direita defender os dados!' },
    ],

    // 8.2 Confronto Pré-Boss na Sala da Assessoria
    assessorIntro: [
      { speaker: 'assessor', expr: 'serio', text: 'Belos avanços em lavagem (247,8 km), IRE (17,8h) e SRP (99,4%), Marília... mas eu li as notas de rodapé!' },
      { speaker: 'assessor', expr: 'serio', text: 'No consolidado real Jan–Nov, o ISE está em 7,53 (meta 6,36) e o IVRE em 5,97 (meta 4,80)!' },
      { speaker: 'assessor', expr: 'serio', text: 'E a defasagem COPAE de 47,2 km? E o contrato do Consórcio EL já em 87,77% pedindo renovação?' },
      { speaker: 'gerente', expr: 'confiante', text: 'Tudo mapeado, Assessor! Separamos real Jan–Nov da projeção Dez*, com plano técnico para cada frente.' },
      { speaker: 'assessor', expr: 'maroto', text: 'Quero ver defender cada ponto sem misturar real com projeção Dez*! Segure esses AJUSTES!' },
    ],

    // 8.4 Pós-Boss (Entrega da Nota Técnica)
    assessorOutro: [
      { speaker: 'gerente', expr: 'aliviada', text: 'Real Jan–Nov separado de Dez*, COPAE 47,2 km e renovação EL em pauta — Nota protocolada, Assessor!' },
      { speaker: 'assessor', expr: 'rindo', text: 'Rigor técnico impecável! Rebateu cada cobrança com dado rastreável de campo e sem maquiar número.' },
      { speaker: 'assessor', expr: 'orgulhoso', text: 'Nota Técnica RAC OETR 2026 aprovada com louvor! Parabéns às 4 OETRs pelo ano de virada!' },
    ],

    // 9.2 Falas finais de comemoração (pátio do Rio Vermelho)
    celebrationLines: [
      { speaker: 'bolandeira', expr: 'comemorando', text: 'Saímos da DL em mai/26 e chegamos a 247,8 km lavados na OETR — 72,92 km só na OETR-1!' },
      { speaker: 'piraja', expr: 'orgulhoso', text: '93,96 km lavados com a Hydrossistem e EEE Pedrinhas desativada por gravidade em Plataforma!' },
      { speaker: 'federacao', expr: 'radiante', text: 'Rede e ramal em sintonia no Consórcio EL: SRP 96,1% e IRE 13,6 h/SS na Federação!' },
      { speaker: 'cabula', expr: 'vibrando', text: 'IRE líder 7,7 h/SS, Captação Locadora desativada na Ribeira e Grade de PVC antifurto!' },
      { speaker: 'rafael', expr: 'comemorando', text: 'Gerência OE/OET orgulhosa! Saída da DL, 247,8 km lavados, IRE 17,8 h/SS, SRP 99,4% e ProcessFlow SLA 82%!' },
      { speaker: 'assessor', expr: 'rindo', text: 'IRE 17,8 h/SS, SRP 99,4% em out e ProcessFlow em SLA 82% — aprovado sem ajuste pendente!' },
      { speaker: 'gerente', expr: 'comemorando', text: 'Trabalho integrado das 4 OETRs: transformamos pressão em resultado rastreável! Parabéns, time!' },
    ],
  };
})();

if (typeof module === 'object' && module.exports) {
  module.exports = _oetrDlgRoot.OETR.Dialogues;
}
