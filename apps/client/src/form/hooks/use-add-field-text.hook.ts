import { useRef, useState } from 'react';

export function useAddFieldText(initialText: string) {
  const [text, setText] = useState(initialText);
  const submittedText = useRef('');

  return {
    text,
    setText,
    submitText(): string {
      submittedText.current = text;
      return text;
    },
    clearSubmittedText(): void {
      const submitted = submittedText.current;
      setText(current =>
        current.startsWith(submitted) ? current.slice(submitted.length) : current
      );
    },
  };
}
