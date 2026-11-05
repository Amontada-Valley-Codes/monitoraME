'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SpeechRecognitionResultLike = {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: { readonly transcript: string };
};

type SpeechRecognitionEventLike = Event & {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorEventLike = Event & { error: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const errorMessage = (error: string) => {
  if (error === 'not-allowed' || error === 'service-not-allowed') {
    return 'Permita o acesso ao microfone no navegador para usar a busca por voz.';
  }
  if (error === 'no-speech') return 'Nenhuma fala foi identificada. Tente novamente.';
  if (error === 'audio-capture') return 'Nenhum microfone disponível foi encontrado.';
  if (error === 'network') return 'Não foi possível acessar o reconhecimento de voz agora.';
  return 'Não foi possível transcrever sua fala. Tente novamente.';
};

export const normalizeSpeechTranscript = (value: string) =>
  value
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function useSpeechTranscription(onTranscript: (value: string) => void) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const finalTranscriptRef = useRef('');

  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const speechWindow = window as SpeechWindow;
      setSupported(Boolean(speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition));
    });
    return () => {
      active = false;
      recognitionRef.current?.abort();
    };
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (listening) {
      stop();
      return;
    }

    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setSupported(false);
      setError('A busca por voz não está disponível neste navegador.');
      return;
    }

    const recognition = new Recognition();
    finalTranscriptRef.current = '';
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setError(null);
      setListening(true);
    };
    recognition.onspeechstart = () => setSpeaking(true);
    recognition.onspeechend = () => setSpeaking(false);
    recognition.onresult = (event) => {
      let interimTranscript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const phrase = result?.[0]?.transcript?.trim();
        if (!phrase) continue;
        if (result.isFinal) {
          finalTranscriptRef.current = [finalTranscriptRef.current, phrase].filter(Boolean).join(' ');
        } else {
          interimTranscript += `${phrase} `;
        }
      }
      onTranscriptRef.current(normalizeSpeechTranscript(`${finalTranscriptRef.current} ${interimTranscript}`));
    };
    recognition.onerror = (event) => {
      setError(errorMessage(event.error));
      setListening(false);
      setSpeaking(false);
    };
    recognition.onend = () => {
      setListening(false);
      setSpeaking(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setSpeaking(false);
      setError('Não foi possível iniciar o microfone. Tente novamente.');
    }
  }, [listening, stop]);

  const clearError = useCallback(() => setError(null), []);

  return { supported, listening, speaking, error, start, stop, clearError };
}
