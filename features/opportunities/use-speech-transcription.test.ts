import { describe, expect, it } from 'vitest';

import { normalizeSpeechTranscript } from './use-speech-transcription';

describe('normalizeSpeechTranscript', () => {
  it('remove pontuação sem alterar acentos e números', () => {
    expect(normalizeSpeechTranscript('Qual é o edital? Fortaleza, Ceará! 2026.')).toBe(
      'Qual é o edital Fortaleza Ceará 2026',
    );
  });

  it('normaliza espaços deixados pela remoção da pontuação', () => {
    expect(normalizeSpeechTranscript('edital...   saúde — amanhã')).toBe(
      'edital saúde amanhã',
    );
  });
});
