"use client";

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { formatCpf } from '@/shared/lib/cpf';

type CpfInputProps = React.ComponentProps<typeof Input>;

export const CpfInput = React.forwardRef<HTMLInputElement, CpfInputProps>(function CpfInput(
  { onChange, onKeyDown, ...props },
  ref,
) {
  const previousInput = React.useRef<{
    value: string;
    start: number;
    end: number;
    inputType: 'deleteContentBackward' | 'deleteContentForward' | null;
  }>({ value: '', start: 0, end: 0, inputType: null });

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    previousInput.current = {
      value: input.value,
      start: input.selectionStart ?? input.value.length,
      end: input.selectionEnd ?? input.value.length,
      inputType: event.key === 'Backspace'
        ? 'deleteContentBackward'
        : event.key === 'Delete' ? 'deleteContentForward' : null,
    };
    onKeyDown?.(event);
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const caret = input.selectionStart ?? input.value.length;
    let rawValue = input.value;
    let digitsBeforeCaret = rawValue.slice(0, caret).replace(/\D/g, '').length;

    const previous = previousInput.current;
    const inputType = previous.inputType;
    const deletedIndex = inputType === 'deleteContentBackward' ? previous.start - 1 : previous.start;
    const deletedSeparator = previous.value[deletedIndex] === '.' || previous.value[deletedIndex] === '-';
    if (
      previous.start === previous.end
      && deletedSeparator
      && rawValue.length === previous.value.length - 1
      && (inputType === 'deleteContentBackward' || inputType === 'deleteContentForward')
    ) {
      const digits = rawValue.replace(/\D/g, '');
      if (inputType === 'deleteContentBackward' && digitsBeforeCaret > 0) {
        rawValue = digits.slice(0, digitsBeforeCaret - 1) + digits.slice(digitsBeforeCaret);
        digitsBeforeCaret -= 1;
      } else if (inputType === 'deleteContentForward' && digitsBeforeCaret < digits.length) {
        rawValue = digits.slice(0, digitsBeforeCaret) + digits.slice(digitsBeforeCaret + 1);
      }
    }

    input.value = formatCpf(rawValue);
    let nextCaret = 0;
    let digitsSeen = 0;
    while (nextCaret < input.value.length && digitsSeen < digitsBeforeCaret) {
      if (/\d/.test(input.value[nextCaret])) digitsSeen += 1;
      nextCaret += 1;
    }
    if (digitsBeforeCaret > 0 && /[.-]/.test(input.value[nextCaret] ?? '')) nextCaret += 1;

    previousInput.current = { value: input.value, start: nextCaret, end: nextCaret, inputType: null };
    onChange?.(event);
    requestAnimationFrame(() => input.setSelectionRange(nextCaret, nextCaret));
  }

  return <Input {...props} ref={ref} inputMode="numeric" onKeyDown={handleKeyDown} onChange={handleChange} />;
});
