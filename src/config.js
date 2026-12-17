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
  gameSubtitle: 'Um ano de redes, ramais, virada pós-DL... e 247,8 km de história!',

  // Nomes exibidos nas caixas de diálogo (Item #35 — nomes reais da equipe)
  characters: {
    gerente:    { name: 'Marília — Gerente OETR',       short: 'Marília' },
    rafael:     { name: 'Gerente Rafael (OE/OET)',      short: 'Rafael', role: 'Gerente OE/OET' },
    bolandeira: { name: 'José Souza — Sup. Bolandeira', short: 'José Souza' },
    piraja:     { name: 'João — Sup. Pirajá',           short: 'João' },
    federacao:  { name: 'Leonardo — Sup. Federação',    short: 'Leonardo' },
    cabula:     { name: 'Exuperio — Sup. Cabula',       short: 'Exuperio' },
    assessor:   { name: 'Assessor',                     short: 'Assessor' },
    sistema:    { name: 'PAINEL OETR — 1º SEM',         short: 'Painel' },
  },

  // Resultados reais das metas do ano (RAC OETR 2026 — v9)
  results: {
    bolandeira: {
      indicator: 'Redes Lavadas',
      company: 'Consórcio Bolandeira',
      summary: '72,92 km lavados até out/26 (182,3% da meta de 40 km); IRE caiu de 51,8h para 23,6 h/SS!',
      shortTag: 'Cons. Bolandeira · Lavagem',
    },
    piraja: {
      indicator: 'IVRE (Rede Pública)',
      company: 'Hydrossistem',
      summary: 'IVRE 4,86 OS/km nov/26 (meta 4,80), 93,96 km lavados (234,9%) e EEE Pedrinhas!',
      shortTag: 'Hydrossistem · IVRE',
    },
    federacao: {
      indicator: 'ISE (Redes & Ramais)',
      company: 'Consórcio EL',
      summary: 'ISE 6,74 OS/km nov/26 (meta 6,36; pressão de ramais), SRP 96,1%, IRE 13,6h e 48,99 km!',
      shortTag: 'Cons. EL · ISE',
    },
    cabula: {
      indicator: 'IRE (Agilidade SS)',
      company: 'Consórcio EL',
      summary: 'Líder: IRE 7,7 h/SS (-61,7% vs. meta 20h), SRP 99,2%, Case Ribeira e Grade de PVC!',
      shortTag: 'Cons. EL · IRE',
    },
  },

  // Link para o QR Code na tela final de créditos.
  // Se deixar vazio (''), o jogo gera o QR Code automaticamente com a URL atual da página.
  qrUrl: '',
  qrCaption: 'Escaneie para jogar no seu celular!',

  // Placar online do Modo Arcade (Supabase Edge Function — apenas dados públicos).
  // Para voltar 100% ao modo local (localStorage), use mode: 'local' ou supabaseFunctionUrl: ''.
  leaderboard: {
    mode: 'auto', // 'auto' | 'supabase' | 'local'
    supabaseFunctionUrl: 'https://vtojvppfbwdelsyaksay.supabase.co/functions/v1/arcade-api',
    supabaseAnonKey: 'sb_publishable_1KiB3QLkR6Qa1p1UvbbGFA_RyLyS2a9',
    seasonId: 'default',
  },

  // Frase de encerramento nos créditos finais
  closingQuote: 'Saímos da DL, viramos o jogo em campo e transformamos pressão em resultado rastreável!',
  closingThanks: 'RAC OETR 2026 — Gerência de Redes e Ramais (Embasa). ProcessFlow · 139 processos · SLA 82% — obrigado a cada pessoa na rede, no ramal e na gestão!',
  closingFooter: 'RAC OETR 2026 — EMBASA • PROCESSFLOW SLA 82%',
};

if (typeof module === 'object' && module.exports) {
  module.exports = _oetrRoot.OETR.CONFIG;
}
