import { isNickname, nicknameHint } from './channels';
import type { ChatCommand, ChatSession, ChatTransport, ChatUser, Conversation } from './transport';

const joinErrors = new Set(['403', '405', '442', '471', '473', '474', '475', '476', '477']);
const nickErrors = new Set(['431', '432', '433', '436', '437']);
const rawCommands = new Set(['AWAY', 'INVITE', 'KICK', 'LIST', 'MODE', 'NAMES', 'NOTICE', 'TOPIC', 'WHO', 'WHOIS', 'WHOWAS']);
const encoder = new TextEncoder();

export class IrcRegistrationError extends Error {}

function parseLine(line: string) {
  const match = /^(?:@\S+ +)?(?::(\S+) +)?(\S+)(?: +(.*))?$/u.exec(line.trimEnd());
  if (!match) return null;
  const [, prefix = '', command = '', tail = ''] = match;
  const params: string[] = [];
  let rest = tail;
  while (rest) {
    if (rest.startsWith(':')) {
      params.push(rest.slice(1));
      break;
    }
    const space = rest.indexOf(' ');
    if (space === -1) {
      params.push(rest);
      break;
    }
    params.push(rest.slice(0, space));
    rest = rest.slice(space + 1).trimStart();
  }
  return { sender: prefix.split(/[!@]/u)[0] ?? '', command, params };
}

type Member = ChatUser & { marks: string };

function member(nickname: string, marks: string): Member {
  const role = /[~&@]/u.test(marks) ? 'operator' : marks.includes('+') ? 'voice' : 'member';
  return { nickname, marks, role };
}

type Channel = {
  name: string;
  users: Map<string, Member>;
  pendingNames: Map<string, Member> | null;
};

export function createIrcTransport(url: string, host: string): ChatTransport {
  return {
    async connect({ nickname, channels, signal, onEvent, onDisconnect }) {
      if (!isNickname(nickname)) {
        throw new IrcRegistrationError(nicknameHint);
      }
      if (signal.aborted) throw signal.reason;
      const socket = new WebSocket(url);
      socket.binaryType = 'arraybuffer';
      const decoder = new TextDecoder();
      const joined = new Map<string, Channel>();
      const commands = new Map<string, {
        resolve(): void;
        reject(error: Error): void;
      }>();
      let me = nickname;
      let registered = false;
      let closed = false;
      let sequence = 0;
      const messagePrefix = Date.now().toString(36);
      let resolveRegistration: (value: ChatSession) => void;
      let rejectRegistration: (reason: unknown) => void;
      const registration = new Promise<ChatSession>((resolve, reject) => {
        resolveRegistration = resolve;
        rejectRegistration = reject;
      });

      function send(line: string) {
        if (/[\r\n\p{Cc}]/u.test(line.replaceAll('\x01', '')) || encoder.encode(line).length > 510) {
          throw new Error('Comanda conține caractere nepermise sau mesajul este prea lung.');
        }
        if (socket.readyState !== WebSocket.OPEN) throw new Error('Conexiunea a fost întreruptă.');
        socket.send(line);
      }

      function close(error = new Error('Conexiunea a fost întreruptă.')) {
        if (closed) return;
        closed = true;
        clearTimeout(timeout);
        signal.removeEventListener('abort', abort);
        for (const command of commands.values()) command.reject(error);
        commands.clear();
        if (socket.readyState === WebSocket.OPEN && registered) socket.send('QUIT :Pagină închisă');
        if (socket.readyState < WebSocket.CLOSING) socket.close();
        if (!registered) rejectRegistration(error);
      }

      function abort() {
        close();
      }

      function emitUsers(channel: Channel) {
        const users = [...channel.users.values()]
          .sort((first, second) => first.nickname.localeCompare(second.nickname, 'ro'));
        onEvent({ type: 'users', channel: channel.name, users });
      }

      function emitChannels() {
        onEvent({ type: 'channels', channels: [...joined.values()].map(({ name }) => name) });
      }

      function emitMessage(conversation: Conversation, sender: string, payload: string) {
        const action = payload.startsWith('\x01ACTION ') && payload.endsWith('\x01');
        if (payload.startsWith('\x01') && !action) return;
        onEvent({
          type: 'message',
          message: {
            id: `${messagePrefix}-${++sequence}`,
            conversation,
            sender,
            timestamp: new Date().toISOString(),
            text: action ? payload.slice(8, -1) : payload,
            action,
          },
        });
      }

      function updateMembers(change: (users: Map<string, Member>) => boolean, channel?: Channel) {
        for (const room of channel ? [channel] : joined.values()) {
          if (room.pendingNames) change(room.pendingNames);
          if (change(room.users)) emitUsers(room);
        }
      }

      function settle(key: string, error?: Error) {
        const command = commands.get(key);
        if (!command) return false;
        if (error) command.reject(error);
        else command.resolve();
        return true;
      }

      function confirm(key: string, line: string) {
        if (commands.has(key)) return Promise.reject(new Error('Comanda este deja în curs.'));
        return new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            commands.delete(key);
            reject(new Error('Serverul nu a confirmat comanda.'));
          }, 12000);
          function finish() {
            clearTimeout(timer);
            commands.delete(key);
          }
          commands.set(key, {
            resolve() { finish(); resolve(); },
            reject(error) { finish(); reject(error); },
          });
          try { send(line); } catch (error) { finish(); reject(error); }
        });
      }

      async function execute(command: ChatCommand) {
        switch (command.type) {
          case 'join':
          case 'part': {
            const type = command.type;
            const channel = command.channel;
            const key = channel.toLowerCase();
            if (type === 'join' && joined.has(key)) return;
            await confirm(`${type}:${key}`, `${type.toUpperCase()} ${channel}`);
            return;
          }
          case 'nick':
            if (!isNickname(command.nickname)) throw new Error('Nickname-ul nu este valid pe IRC.');
            if (command.nickname !== me) await confirm('nick', `NICK ${command.nickname}`);
            return;
          case 'send':
          case 'action': {
            const payload = command.type === 'action' ? `\x01ACTION ${command.text}\x01` : command.text;
            send(`PRIVMSG ${command.target.name} :${payload}`);
            emitMessage(command.target, me, payload);
            return;
          }
          case 'raw': {
            const name = command.name.toUpperCase();
            if (!rawCommands.has(name)) throw new Error('Comandă IRC indisponibilă.');
            send(command.arguments ? `${name} ${command.arguments}` : name);
          }
        }
      }

      function receive(line: string) {
        const parsed = parseLine(line);
        if (!parsed) return;
        const { sender, command, params } = parsed;
        const [first = '', second = '', third = '', fourth = ''] = params;
        const own = sender.toLowerCase() === me.toLowerCase();
        const key = first.toLowerCase();
        const channel = joined.get(key);
        const reason = params.at(-1) ?? '';

        if (nickErrors.has(command)) {
          const message = command === '433'
            ? 'Nickname-ul este deja folosit. Alege altul și conectează-te din nou.'
            : 'Serverul IRC nu acceptă acest nickname. Alege altul.';
          if (!registered) close(new IrcRegistrationError(message));
          else if (!settle('nick', new Error(message))) onEvent({ type: 'notice', text: message });
          return;
        }
        if (joinErrors.has(command)) {
          const channelKey = second.toLowerCase();
          const message = `Serverul nu a permis accesul sau ieșirea de pe ${second}.`;
          if (!settle(`join:${channelKey}`, new Error(message)) && !settle(`part:${channelKey}`, new Error(message))) {
            onEvent({ type: 'notice', text: message });
          }
          return;
        }

        switch (command) {
          case 'PING':
            send(`PONG :${first}`);
            break;
          case '001':
            if (registered) break;
            registered = true;
            clearTimeout(timeout);
            me = first || me;
            onEvent({ type: 'nickname', nickname: me });
            resolveRegistration({ execute, close });
            for (const name of channels) send(`JOIN ${name}`);
            break;
          case 'JOIN':
            if (own) {
              joined.set(key, { name: first, users: new Map(), pendingNames: null });
              emitChannels();
              settle(`join:${key}`);
            } else if (channel) {
              updateMembers((users) => {
                const senderKey = sender.toLowerCase();
                if (users.has(senderKey)) return false;
                users.set(senderKey, member(sender, ''));
                return true;
              }, channel);
            }
            break;
          case '353': {
            const room = joined.get(third.toLowerCase());
            if (!room) break;
            room.pendingNames ??= new Map();
            for (const entry of fourth.split(' ')) {
              if (!entry) continue;
              const marks = /^[~&@%+]*/u.exec(entry)?.[0] ?? '';
              const name = entry.slice(marks.length).split('!')[0] ?? '';
              if (name) room.pendingNames.set(name.toLowerCase(), member(name, marks));
            }
            break;
          }
          case '366': {
            const room = joined.get(second.toLowerCase());
            if (!room?.pendingNames) break;
            room.users = room.pendingNames;
            room.pendingNames = null;
            emitUsers(room);
            break;
          }
          case 'PART':
          case 'KICK': {
            const name = command === 'KICK' ? second : sender;
            if (name.toLowerCase() === me.toLowerCase()) {
              joined.delete(key);
              onEvent({ type: 'users', channel: first, users: [] });
              emitChannels();
              settle(`part:${key}`);
            } else if (channel) {
              updateMembers((users) => users.delete(name.toLowerCase()), channel);
            }
            break;
          }
          case 'QUIT':
            updateMembers((users) => users.delete(sender.toLowerCase()));
            break;
          case 'NICK':
            updateMembers((users) => {
              const oldKey = sender.toLowerCase();
              const prior = users.get(oldKey);
              if (!prior) return false;
              users.delete(oldKey);
              users.set(key, member(first, prior.marks));
              return true;
            });
            if (own) {
              me = first;
              onEvent({ type: 'nickname', nickname: first });
              settle('nick');
            }
            break;
          case 'MODE':
            if (channel && /[qaohv]/u.test(second)) send(`NAMES ${channel.name}`);
            break;
          case 'PRIVMSG':
            if (sender && second) {
              const kind = /^[#&]/u.test(first) ? 'channel' : 'private';
              emitMessage({ kind, name: kind === 'channel' || own ? channel?.name ?? first : sender }, sender, second);
            }
            break;
          case 'NOTICE':
            if (registered && second && !sender.includes('.')) onEvent({ type: 'notice', text: second });
            break;
          case '401':
          case '404':
          case '421':
          case '482':
            if (registered) onEvent({ type: 'notice', text: reason });
            break;
          case '464':
          case '465':
            if (!registered) close(new IrcRegistrationError('Serverul IRC a refuzat conexiunea.'));
            break;
          case 'ERROR':
            if (registered) {
              close();
              onDisconnect();
            } else close(new IrcRegistrationError(reason || 'Serverul IRC a închis conexiunea.'));
        }
      }

      const timeout = setTimeout(() => close(new Error('Serverul IRC nu a răspuns la timp.')), 12000);
      signal.addEventListener('abort', abort, { once: true });
      socket.addEventListener('open', () => {
        try {
          send(`HOST ${host}`);
          send(`NICK ${me}`);
          send('USER desirenet 0 * :DesireNET Webchat');
        } catch {
          close();
        }
      });
      socket.addEventListener('message', ({ data }: MessageEvent<string | ArrayBuffer>) => {
        if (closed) return;
        const text = typeof data === 'string' ? data : decoder.decode(data);
        try {
          for (const line of text.split(/\r?\n/u)) receive(line);
        } catch {
          close();
          if (registered) onDisconnect();
        }
      });
      socket.addEventListener('close', () => {
        if (closed) return;
        close();
        if (registered) onDisconnect();
      });

      return registration;
    },
  };
}
