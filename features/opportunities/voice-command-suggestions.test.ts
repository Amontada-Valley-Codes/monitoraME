import { describe, expect, it } from 'vitest';

import { findVoiceCommandSuggestion } from './voice-command-suggestions';

describe('findVoiceCommandSuggestion', () => {
  it('sugere uma opção sem substituir a transcrição', () => {
    expect(findVoiceCommandSuggestion('quero ver o calendário')).toMatchObject({
      label: 'Calendário de prazos',
      href: '/oportunidades/salvos?visualizacao=calendar',
    });
  });

  it('não inventa sugestão para uma pesquisa livre', () => {
    expect(findVoiceCommandSuggestion('Fortaleza saúde')).toBeNull();
  });
});
