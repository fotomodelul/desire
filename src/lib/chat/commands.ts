import { isChannel, isNickname } from './channels';
import type { ChatCommand, Conversation } from './transport';

type InputAction =
  | { command: ChatCommand; open?: Conversation }
  | { open: Conversation }
  | { local: 'help' | 'quit' }
  | { error: string };

export const commandHelp =
  '/join #canal · /part [#canal] · /nick nickname · /msg nickname mesaj · /query nickname · /me acțiune · /quit';

export function parseInput(text: string, target: Conversation): InputAction {
  if (!text.startsWith('/')) return { command: { type: 'send', target, text } };

  const [command = '', ...words] = text.slice(1).split(/\s+/u);
  const argument = words.join(' ');
  const name = command.toLowerCase();

  switch (name) {
    case 'help':
    case 'quit':
      return { local: name };
    case 'join':
    case 'part': {
      const channel = argument || (name === 'part' && target.kind === 'channel' ? target.name : '');
      if (!isChannel(channel)) return { error: `Scrie /${name} #canal.` };
      return name === 'join'
        ? { command: { type: 'join', channel }, open: { kind: 'channel', name: channel } }
        : { command: { type: 'part', channel } };
    }
    case 'nick':
      return isNickname(argument)
        ? { command: { type: 'nick', nickname: argument } }
        : { error: 'Scrie /nick urmat de un nickname fără spații.' };
    case 'msg':
    case 'query': {
      const [nickname = '', ...message] = words;
      if (!isNickname(nickname) || (name === 'msg' && message.length === 0)) {
        return { error: name === 'msg' ? 'Scrie /msg nickname mesaj.' : 'Scrie /query nickname.' };
      }
      const open: Conversation = { kind: 'private', name: nickname };
      return name === 'query'
        ? { open }
        : { command: { type: 'send', target: open, text: message.join(' ') }, open };
    }
    case 'me':
      return argument
        ? { command: { type: 'action', target, text: argument } }
        : { error: 'Scrie /me urmat de o acțiune.' };
    default:
      return /^[a-z]+$/u.test(name)
        ? { command: { type: 'raw', name, arguments: argument } }
        : { error: 'Scrie /help pentru lista de comenzi.' };
  }
}
