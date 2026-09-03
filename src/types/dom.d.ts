/**
 * Ambient declarations for browser APIs that are not yet in the default
 * lib.dom set (or vary between browsers). Keep this file small — only
 * declare what we actually use.
 */

interface SpeechRecognitionResult {
  readonly transcript: string;
  readonly confidence: number;
}

type SpeechRecognitionResultList = ArrayLike<ArrayLike<SpeechRecognitionResult>>;

interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
  readonly resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
}

// Window augmentation: vendor-prefixed WebkitSpeechRecognition shares the
// same shape, so we re-use the same constructor type.
interface Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}
