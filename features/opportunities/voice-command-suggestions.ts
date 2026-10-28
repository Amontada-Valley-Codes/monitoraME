export type VoiceCommandSuggestion = {
  label: string;
  href: string;
  aliases: readonly string[];
};

const suggestions: readonly VoiceCommandSuggestion[] = [
  { label: 'Calendário de prazos', href: '/oportunidades/salvos?visualizacao=calendar', aliases: ['calendario', 'datas', 'prazos'] },
  { label: 'Agenda de oportunidades', href: '/oportunidades/salvos?visualizacao=agenda', aliases: ['agenda', 'compromissos'] },
  { label: 'Pipeline Kanban', href: '/oportunidades/salvos?visualizacao=kanban', aliases: ['kanban', 'pipeline', 'quadro'] },
  { label: 'Editais compatíveis', href: '/oportunidades/compativeis', aliases: ['compativeis', 'matching', 'compatibilidade'] },
  { label: 'Editais salvos', href: '/oportunidades/salvos', aliases: ['salvos', 'favoritos'] },
  { label: 'Central de notificações', href: '/oportunidades/notificacoes', aliases: ['notificacoes', 'alertas'] },
  { label: 'Inteligência de mercado', href: '/analitico', aliases: ['inteligencia', 'indicadores', 'mercado'] },
  { label: 'Perfil da empresa', href: '/oportunidades/perfil', aliases: ['perfil', 'cadastro', 'empresa'] },
  { label: 'Encontrar editais', href: '/oportunidades', aliases: ['editais', 'licitacoes', 'oportunidades'] },
];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function findVoiceCommandSuggestion(transcript: string) {
  const normalizedTranscript = normalize(transcript);
  if (!normalizedTranscript) return null;

  return suggestions.find(({ aliases }) =>
    aliases.some((alias) => normalizedTranscript.includes(alias)),
  ) ?? null;
}
