export const startingChannels = [
  { name: '#trivia', description: 'Întrebări și răspunsuri în comunitate.' },
  { name: '#modele', description: 'Un loc de întâlnire pentru comunitate.' },
  { name: '#scrabble', description: 'Cuvinte și joc de litere cu ceilalți membri.' },
] as const;

export function isChannel(value: string) {
  return /^#[^\s,\p{Cc}]+$/u.test(value);
}

const nicknamePattern = /^[A-Za-z[\]\\`_^{|}][A-Za-z0-9[\]\\`_^{|}-]*$/u;

export const nicknameHint = 'Folosește un nickname IRC de cel mult 32 de caractere, fără spații sau diacritice.';

export function isNickname(value: string) {
  return value.length <= 32 && nicknamePattern.test(value);
}
