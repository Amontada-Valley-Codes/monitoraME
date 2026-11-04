import {
  BarChart3,
  Bell,
  Bookmark,
  CalendarDays,
  Columns3,
  LayoutDashboard,
  List,
  Sparkles,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export type OpportunityCommandOption = {
  label: string;
  href: string;
  group: 'Oportunidades' | 'Organização' | 'Inteligência e conta';
  icon: LucideIcon;
  keywords: readonly string[];
};

export const opportunityCommandOptions: readonly OpportunityCommandOption[] = [
  { label: 'Encontrar editais', href: '/oportunidades', group: 'Oportunidades', icon: LayoutDashboard, keywords: ['buscar editais', 'procurar editais', 'licitações', 'oportunidades abertas', 'editais'] },
  { label: 'Editais compatíveis', href: '/oportunidades/compativeis', group: 'Oportunidades', icon: Sparkles, keywords: ['compatíveis', 'matching', 'compatibilidade', 'perfil da empresa'] },
  { label: 'Editais salvos', href: '/oportunidades/salvos', group: 'Oportunidades', icon: Bookmark, keywords: ['salvos', 'favoritos', 'oportunidades salvas'] },
  { label: 'Central de notificações', href: '/oportunidades/notificacoes', group: 'Oportunidades', icon: Bell, keywords: ['notificações', 'alertas', 'minhas notificações'] },
  { label: 'Calendário de prazos', href: '/oportunidades/salvos?visualizacao=calendar', group: 'Organização', icon: CalendarDays, keywords: ['calendário', 'datas', 'prazos'] },
  { label: 'Agenda de oportunidades', href: '/oportunidades/salvos?visualizacao=agenda', group: 'Organização', icon: List, keywords: ['agenda', 'compromissos'] },
  { label: 'Pipeline Kanban', href: '/oportunidades/salvos?visualizacao=kanban', group: 'Organização', icon: Columns3, keywords: ['kanban', 'pipeline', 'quadro'] },
  { label: 'Inteligência de mercado', href: '/analitico', group: 'Inteligência e conta', icon: BarChart3, keywords: ['indicadores', 'mercado', 'análises', 'inteligência'] },
  { label: 'Perfil da empresa', href: '/oportunidades/perfil', group: 'Inteligência e conta', icon: UserRound, keywords: ['meu perfil', 'empresa', 'cadastro', 'perfil'] },
];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ignoredWords = new Set(['quero', 'queria', 'para', 'por', 'favor', 'me', 'mostre', 'abrir', 'ir', 'ver', 'buscar', 'procure', 'acessar', 'o', 'a', 'os', 'as', 'de', 'do', 'da', 'no', 'na']);

export function findVoiceCommandSuggestions(transcript: string) {
  const normalizedTranscript = normalize(transcript);
  if (!normalizedTranscript) return [];

  const transcriptWords = normalizedTranscript
    .split(' ')
    .filter((word) => word.length >= 3 && !ignoredWords.has(word));

  return opportunityCommandOptions
    .map((option) => {
      const searchableText = normalize([option.label, ...option.keywords].join(' '));
      const exactPhraseMatch = [option.label, ...option.keywords]
        .map(normalize)
        .some((phrase) => normalizedTranscript.includes(phrase));
      const optionWords = searchableText.split(' ');
      const partialWordMatches = transcriptWords.filter((word) =>
        optionWords.some((optionWord) => optionWord.startsWith(word) || (word.length >= 5 && word.startsWith(optionWord))),
      );

      return { option, score: (exactPhraseMatch ? 100 : 0) + partialWordMatches.length * 10 };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 4)
    .map(({ option }) => option);
}

export function findVoiceCommandSuggestion(transcript: string) {
  return findVoiceCommandSuggestions(transcript)[0] ?? null;
}
