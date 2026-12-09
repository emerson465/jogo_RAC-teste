/**
 * ============================================================================
 * ROTEIRO E DIÁLOGOS COMPLETOS — OETR: MISSÃO MODERNIZA
 * ============================================================================
 */
window.OETR = window.OETR || {};

window.OETR.Dialogues = (function () {
  function charName(id) {
    const c = window.OETR.CONFIG.characters[id];
    return c ? c.name : id;
  }

  return {
    charName,

    // 1.1 Diálogos opcionais Pré-RAC no Rio Vermelho
    preRacNpcs: {
      bolandeira: [
        { speaker: 'bolandeira', expr: 'tranquilo', text: 'Bom dia, Marília! Programação de lavagem na Bolandeira está redonda essa semana.' },
      ],
      piraja: [
        { speaker: 'piraja', expr: 'confiante', text: 'Pirajá sem surpresas hoje. Vamos ver o que vem nessa RAC.' },
      ],
      federacao: [
        { speaker: 'federacao', expr: 'animada', text: 'Tudo alinhado na Federação, Marília! Só esperando você abrir a pauta.' },
      ],
      cabula: [
        { speaker: 'cabula', expr: 'relogio', text: 'Cheguei no horário, hein! Cabula pronto para mais uma RAC.' },
      ],
    },

    // Objetos interativos & Easter Eggs
    objects: {
      cafeteira: [
        { speaker: 'gerente', expr: 'sorrindo', text: '☕ Você tomou um café forte do Rio Vermelho! Energia da Marília restaurada em 100% para aguentar a RAC!' },
      ],
      quadroAntes: [
        { speaker: 'gerente', expr: 'confiante', text: '📊 Quadro de Metas: "Metas antigas: tudo tranquilo, sob controle..."' },
      ],
      quadroDepois: [
        { speaker: 'gerente', expr: 'determinada', text: '📊 Quadro Atualizado: "NOVAS METAS: ISE, IVRE, IRE, Redes Lavadas — Dificuldade: Nível Chefe!"' },
      ],
      quadroFinal: [
        { speaker: 'gerente', expr: 'comemorando', text: '📊 Quadro de Metas: "TODOS OS 4 INDICADORES NO VERDE! Missão quase completa!"' },
      ],
      portaTrancada: [
        { speaker: 'gerente', expr: 'atenta', text: '🔒 Porta da Assessoria: "Ainda não! Preciso dos 4 indicadores no verde e da Nota Técnica pronta!"' },
      ],
      armarioCarimbos: [
        { speaker: 'gerente', expr: 'sorrindo', text: '🗄️ Armário da Assessoria — Coleção de Carimbos Oficiais: "Revisar", "Ajustar Tabela", "Faltou Vírgula"...' },
      ],
    },

    // NPCs de Campo (valorização da equipe na ponta)
    fieldNpcs: {
      barcino: [
        { speaker: 'barcino', expr: 'animada', name: 'Técnico da Barcino', text: 'Caminhão pronto, Marília! Só apontar o PV que a gente bota pressão!' },
      ],
      hydrosistem: [
        { speaker: 'hydrosistem', expr: 'confiante', name: 'Técnico da Hydrosistem', text: 'Na ladeira de Pirajá não tem moleza, mas com o fluxo certo a rede roda lisinha!' },
      ],
      ramalOp: [
        { speaker: 'ramalOp', expr: 'sorrindo', name: 'Operador de Ramal', text: 'Cada casa com ramal livre é um sorriso na calçada!' },
      ],
      programador: [
        { speaker: 'programador', expr: 'empolgado', name: 'Programador de SS', text: 'SS caiu no sistema, já tá na sua mão! Bora bater esse recorde!' },
      ],
      morador: [
        { speaker: 'morador1', expr: 'radiante', name: 'Morador do Bairro', text: 'Valeu, pessoal! O bairro agradece — serviço rápido demais!' },
      ],
    },

    // 1.2 Cutscene Principal da RAC (antes do alerta Moderniza)
    racIntro: [
      { speaker: 'gerente', expr: 'sorrindo', text: 'Bom dia, time! Vamos abrir mais uma RAC aqui no Rio Vermelho.' },
      { speaker: 'gerente', expr: 'confiante', text: 'Pelo nosso painel, contratos e equipes estão no eixo. Tudo rodando como planejado...' },
      { speaker: 'cabula', expr: 'confiante', text: 'Tudo alinhado por aqui. Programação da semana fechada.' },
      { speaker: 'bolandeira', expr: 'tranquilo', text: 'Por enquanto, tudo sob controle na ponta...' },
    ],

    // 1.3 Pós-Alarme Projeto Moderniza
    racModerniza: [
      { speaker: 'sistema', expr: 'alerta', text: '⚠️ REESTRUTURAÇÃO EM ANDAMENTO: redistribuindo pessoas, empresas, contratos e novas metas...' },
      { speaker: 'bolandeira', expr: 'assustado', text: 'Espera aí! O painel mudou inteiro! Bolandeira e Pirajá ficaram sem contrato — caímos em DL!' },
      { speaker: 'piraja', expr: 'tenso', text: 'Sem contrato vigente?! Como a gente vai segurar a operação na ponta desse jeito?!' },
      { speaker: 'federacao', expr: 'incredula', text: 'E aqui na Federação e no Cabula, toda a distribuição de equipes, empresas e contratos mudou de uma vez!' },
      { speaker: 'cabula', expr: 'choque', text: 'Sem falar nessas metas novas... Ninguém nunca ouviu falar e os números são praticamente imbatíveis!' },
      { speaker: 'gerente', expr: 'seria', text: 'Respirem fundo, pessoal. O Moderniza tirou o mapa do eixo, mas a OETR não trava.' },
      { speaker: 'gerente', expr: 'determinada', text: 'Vamos encarar frente por frente, região por região. No fim do ano, eu junto os 4 resultados na Nota Técnica e entrego ao Assessor!' },
    ],

    // 3. Barks do Mapa de Salvador
    overworldBarks: {
      bolandeira: 'Bolandeira — Contrato novo com a Barcino. Hora de lavar a rede!',
      piraja: 'Pirajá — Hydrosistem em campo. Vamos derrubar o IVRE!',
      federacao: 'Federação — Nova rotina em campo. Foco total no ISE de redes e ramais!',
      cabula: 'Cabula — Meta nova apertada. Corrida contra a SS no IRE!',
      rio_vermelho_locked: 'Ainda não! Preciso dos 4 indicadores no verde para fechar a Nota Técnica.',
      rio_vermelho_ready: 'Rio Vermelho — Todos os 4 indicadores no verde! Hora de fechar a Nota Técnica!',
    },

    // 4. Missão 1 — Bolandeira
    bolandeiraIntro: [
      { speaker: 'bolandeira', expr: 'aliviado', text: 'Marília! Que bom te ver em campo. Passamos 2 meses duros em DL, mas o contrato da Barcino saiu!' },
      { speaker: 'gerente', expr: 'atenta', text: 'Vitória na largada! Mas imagino o que esses 2 meses sem contrato deixaram acumulado na rede...' },
      { speaker: 'bolandeira', expr: 'determinado', text: 'Bastante! Os poços críticos estão pedindo socorro. Precisamos colocar a Barcino para rodar e bater a meta de Redes Lavadas!' },
      { speaker: 'bolandeira', expr: 'instruindo', text: 'Vá até os pontos críticos no mapa e acione o hidrojato na faixa verde de pressão!' },
    ],
    bolandeiraOutro: [
      { speaker: 'bolandeira', expr: 'comemorando', text: 'Tubulação brilhando! Tiramos o atraso dos 2 meses de DL e batemos o volume de Redes Lavadas com a Barcino!' },
      { speaker: 'gerente', expr: 'sorrindo', text: 'Primeiro selo garantido para a Nota Técnica! Vamos para Pirajá!' },
    ],

    // 5. Missão 2 — Pirajá
    pirajaIntro: [
      { speaker: 'piraja', expr: 'focado', text: 'Bem-vinda a Pirajá, Marília! Depois dos 2 meses de DL, já estamos com a Hydrosistem na rua.' },
      { speaker: 'gerente', expr: 'atenta', text: 'E o IVRE? Vi que a meta nova de extravasamento de redes veio apertada...' },
      { speaker: 'piraja', expr: 'analitico', text: 'Praticamente imbatível! Aqui a rede desce em ladeira e vários trechos ficaram desalinhados ou travados.' },
      { speaker: 'piraja', expr: 'instruindo', text: 'Gire os trechos no painel para conectar o fluxo lá do alto até o coletor tronco — a Hydrosistem limpa os bloqueios no caminho!' },
    ],
    pirajaOutro: [
      { speaker: 'piraja', expr: 'orgulhoso', text: 'Fluxo contínuo e rede liberada! Com a Hydrosistem vencendo cada bloqueio, derrubamos os extravasamentos e batemos o IVRE!' },
      { speaker: 'gerente', expr: 'confiante', text: 'Metade do mapa resolvido! Agora vamos encarar a nova rotina na Federação e no Cabula!' },
    ],

    // 6. Missão 3 — Federação
    federacaoIntro: [
      { speaker: 'federacao', expr: 'preocupada', text: 'Que bom que chegou, Marília! Na Federação o Moderniza mexeu em toda a divisão das equipes e contratos!' },
      { speaker: 'gerente', expr: 'seria', text: 'E o ISE mede extravasamentos de redes E ramais. Como está a operação na ponta?' },
      { speaker: 'federacao', expr: 'seria', text: 'Temos duas frentes distintas: Equipe de Rede e Equipe de Ramal. Se mandar o chamado para a frente errada, gera retrabalho e atrasa tudo!' },
      { speaker: 'federacao', expr: 'confiante', text: 'Leia bem cada ocorrência no mapa e despache a equipe certa!' },
    ],
    federacaoOutro: [
      { speaker: 'federacao', expr: 'radiante', text: 'Zero retrabalho! Redes e ramais atendidos na mosca — e o ISE fechou no verde!' },
      { speaker: 'gerente', expr: 'animada', text: 'Três indicadores no bolso! Só falta o Cabula contra o relógio!' },
    ],

    // 7. Missão 4 — Cabula
    cabulaIntro: [
      { speaker: 'cabula', expr: 'apontando', text: 'Marília, corre! Aqui no Cabula a gente enfrenta o IRE — o indicador de tempo desde a geração da SS até o fim do extravasamento!' },
      { speaker: 'gerente', expr: 'ligada', text: 'E com a meta nova do Moderniza, cada minuto perdido entre o chamado e o campo pesa na conta!' },
      { speaker: 'cabula', expr: 'empolgado', text: 'Exato! Então nada de SS parada: pega assim que nascer, passa rápido na programação e fecha em campo!' },
    ],
    cabulaOutro: [
      { speaker: 'cabula', expr: 'vibrando', text: 'Tempo recorde! Com agilidade da SS até a rua, derrotamos o cronômetro e batemos o IRE!' },
      { speaker: 'gerente', expr: 'comemorando', text: 'Os 4 indicadores estão no verde! Vamos voltar ao Rio Vermelho para fechar a Nota Técnica!' },
    ],

    // 8.1 Reunião de Fechamento no Rio Vermelho
    racClosing: [
      { speaker: 'bolandeira', expr: 'sorrindo', text: 'Redes Lavadas entregues com a Barcino!' },
      { speaker: 'piraja', expr: 'sorrindo', text: 'IVRE no verde com a Hydrosistem!' },
      { speaker: 'federacao', expr: 'sorrindo', text: 'ISE de redes e ramais fechado no verde!' },
      { speaker: 'cabula', expr: 'sorrindo', text: 'E tempo de SS do IRE batido no Cabula!' },
      { speaker: 'gerente', expr: 'determinada', text: 'Vou consolidar tudo na mesa da RAC agora para gerar a nossa Nota Técnica!' },
    ],
    notaForged: [
      { speaker: 'gerente', expr: 'comemorando', text: 'Nota Técnica da OETR pronta! Agora só falta atravessar até a Sala da Assessoria à direita e protocolar com o Assessor!' },
    ],

    // 8.2 Confronto Pré-Boss na Sala da Assessoria
    assessorIntro: [
      { speaker: 'assessor', expr: 'serio', text: 'Olá! Sei que o ano foi pesado com o Moderniza: 2 supervisões em DL por 2 meses até fecharem com Barcino e Hydrosistem...' },
      { speaker: 'assessor', expr: 'serio', text: '...redistribuição de contratos e equipes, e metas completamente novas. Como a OETR fecha esse ciclo?' },
      { speaker: 'gerente', expr: 'confiante', text: 'Superamos tudo em equipe, Assessor! Aqui está a Nota Técnica com os 4 indicadores consolidados.' },
      { speaker: 'assessor', expr: 'maroto', text: 'Ah, mas antes de protocolar... você sabe que nada passa sem a minha revisão! Segure esses AJUSTES!' },
    ],

    // 8.4 Pós-Boss (Entrega da Nota Técnica)
    assessorOutro: [
      { speaker: 'gerente', expr: 'aliviada', text: 'Ajustes respondidos, dados comprovados — Nota Técnica protocolada, Assessor!' },
      { speaker: 'assessor', expr: 'rindo', text: 'Impressionante! Rebateu todos os ajustes com resultado real e ainda entregou no prazo.' },
      { speaker: 'assessor', expr: 'orgulhoso', text: 'Nota Técnica aprovada com louvor! Parabéns a toda a OETR pelo ano!' },
    ],

    // 9.2 Falas finais de comemoração (pátio do Rio Vermelho)
    celebrationLines: [
      { speaker: 'bolandeira', expr: 'comemorando', text: 'Ano difícil, mas a rede não parou!' },
      { speaker: 'piraja', expr: 'orgulhoso', text: 'Da DL à meta batida — valeu cada esforço!' },
      { speaker: 'federacao', expr: 'radiante', text: 'Na rede e no ramal, parceria fez a diferença!' },
      { speaker: 'cabula', expr: 'vibrando', text: 'Corremos contra o tempo e vencemos juntos!' },
      { speaker: 'assessor', expr: 'rindo', text: 'E sem nenhum ajuste pendente!' },
      { speaker: 'gerente', expr: 'comemorando', text: 'Esse resultado é de cada pessoa da OETR. Feliz fechamento de ano, time!' },
    ],
  };
})();
