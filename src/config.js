/**
 * ============================================================================
 * CONFIGURAÇÃO EDITÁVEL — OETR: MISSÃO MODERNIZA
 * ============================================================================
 * Edite este arquivo para personalizar nomes reais da equipe, resultados
 * numéricos reais do ano e o link do QR Code exibido no encerramento!
 * Não é necessário alterar nenhuma outra parte do código do jogo.
 */
const _oetrRoot = typeof globalThis !== 'undefined' ? globalThis : window;
_oetrRoot.OETR = _oetrRoot.OETR || {};

_oetrRoot.OETR.CONFIG = {
  // Título e subtítulo da tela inicial
  gameTitle: 'OETR: MISSÃO MODERNIZA',
  gameSubtitle: 'Um ano de redes, ramais, metas imbatíveis... e alguns ajustes.',

  // Nomes exibidos nas caixas de diálogo (mantenha por cargo ou insira nomes reais)
  characters: {
    gerente:    { name: 'Marília — Gerente OETR', short: 'Marília' },
    bolandeira: { name: 'Supervisor Bolandeira',  short: 'Bolandeira' },
    piraja:     { name: 'Supervisor Pirajá',      short: 'Pirajá' },
    federacao:  { name: 'Supervisor Federação',   short: 'Federação' },
    cabula:     { name: 'Supervisor Cabula',      short: 'Cabula' },
    assessor:   { name: 'Assessor',               short: 'Assessor' },
    sistema:    { name: 'SISTEMA MODERNIZA',      short: 'Sistema' },
  },

  // Resultados reais das metas do ano (aparecem nos pop-ups e na Nota Técnica final)
  // Substitua os textos entre colchetes pelos números oficiais antes da apresentação!
  results: {
    bolandeira: {
      indicator: 'Quantidade de Redes Lavadas',
      company: 'Barcino',
      summary: 'Meta superada com a Barcino!', // Ex.: '148 km lavados (Meta: 120 km)'
      shortTag: 'Lavagem',
    },
    piraja: {
      indicator: 'IVRE',
      company: 'Hydrosistem',
      summary: 'Fluxo estabilizado — Meta batida!', // Ex.: 'IVRE 0,82 (Meta: ≤ 1,00)'
      shortTag: 'IVRE',
    },
    federacao: {
      indicator: 'ISE',
      company: 'Redes & Ramais',
      summary: 'Redes e Ramais no alvo — Meta no verde!', // Ex.: 'ISE 0,91 (Meta: ≤ 1,00)'
      shortTag: 'ISE',
    },
    cabula: {
      indicator: 'IRE',
      company: 'Agilidade da SS',
      summary: 'Tempo médio de SS abaixo da meta!', // Ex.: 'Tempo médio: 4,2h (Meta: ≤ 6,0h)'
      shortTag: 'IRE',
    },
  },

  // Link para o QR Code na tela final de créditos.
  // Se deixar vazio (''), o jogo gera o QR Code automaticamente com a URL atual da página.
  qrUrl: '',
  qrCaption: 'Escaneie para jogar no seu celular!',

  // Placar online do Modo Arcade (Supabase Edge Function opcional).
  // Deixe supabaseFunctionUrl vazio ('') para manter 100% o modo local (localStorage).
  leaderboard: {
    mode: 'auto', // 'auto' | 'supabase' | 'local'
    supabaseFunctionUrl: '',
    supabaseAnonKey: '',
    seasonId: 'default',
  },

  // Frase de encerramento nos créditos finais
  closingQuote: 'O Moderniza mudou o mapa. Nós aprendemos a jogar o novo jogo.',
  closingThanks: 'Obrigado a cada pessoa da OETR que fez esse ano acontecer — na rede, no ramal, na supervisão e na gestão.',
  closingFooter: 'FIM DE JOGO — BOAS FESTAS!',
};

if (typeof module === 'object' && module.exports) {
  module.exports = _oetrRoot.OETR.CONFIG;
}
