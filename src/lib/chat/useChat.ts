import { useEffect, useRef, useState } from 'react';
import { isNickname, startingChannels } from './channels';
import { IrcRegistrationError } from './irc';
import { readNickname, storeNickname } from './preferences';
import { desireNetTransport } from './transport';
import type { ChatEvent, ChatMessage, ChatSession, ChatUser, Conversation } from './transport';

export type ConnectionStatus = 'unavailable' | 'idle' | 'connecting' | 'reconnecting' | 'connected';

const defaultChannels = startingChannels.map(({ name }) => name);

export function conversationKey(conversation: Conversation) {
  return `${conversation.kind}:${conversation.name.toLowerCase()}`;
}

export function useChat() {
  const [nickname, setNickname] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>(desireNetTransport ? 'idle' : 'unavailable');
  const [channels, setChannels] = useState<string[]>(defaultChannels);
  const [privateChats, setPrivateChats] = useState<string[]>([]);
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});
  const [users, setUsers] = useState<Record<string, ChatUser[]>>({});
  const [notice, setNotice] = useState('');
  const session = useRef<ChatSession | null>(null);
  const lastNickname = useRef('');
  const lastChannels = useRef<readonly string[]>(defaultChannels);

  useEffect(() => {
    const url = new URL(window.location.href);
    const fromForm = url.searchParams.get('nickname')?.trim() ?? '';
    const saved = isNickname(fromForm) ? fromForm : readNickname();
    if (url.searchParams.has('nickname')) {
      url.searchParams.delete('nickname');
      try {
        history.replaceState(history.state, '', url);
      } catch {
        // Access to browser history can be restricted in an embedded preview.
      }
    }
    if (isNickname(saved)) {
      lastNickname.current = saved;
      setNickname(saved);
      if (isNickname(fromForm)) storeNickname(saved);
      setEnabled(true);
    }
  }, []);

  useEffect(() => {
    const transport = desireNetTransport;
    if (!enabled || !transport) return;

    let retry: number | undefined;
    let failures = 0;
    let active = true;
    let controller: AbortController | undefined;

    function receive(event: ChatEvent) {
      switch (event.type) {
        case 'channels':
          lastChannels.current = event.channels;
          setChannels(event.channels);
          break;
        case 'nickname':
          lastNickname.current = event.nickname;
          setNickname(event.nickname);
          storeNickname(event.nickname);
          break;
        case 'users':
          setUsers((current) => ({ ...current, [event.channel.toLowerCase()]: event.users }));
          break;
        case 'notice':
          setNotice(event.text);
          break;
        case 'message': {
          const { message } = event;
          if (message.conversation.kind === 'private') openPrivate(message.conversation.name);
          const key = conversationKey(message.conversation);
          setMessages((current) => {
            const thread = current[key] ?? [];
            if (thread.some(({ id }) => id === message.id)) return current;
            return { ...current, [key]: [...thread, message].slice(-500) };
          });
          break;
        }
      }
    }

    function scheduleReconnect(attempt: AbortController) {
      if (!active || attempt.signal.aborted || retry !== undefined) return;
      attempt.abort();
      const previousSession = session.current;
      session.current = null;
      previousSession?.close();
      setUsers({});
      setStatus('reconnecting');
      const delay = Math.min(1000 * 2 ** Math.min(failures, 5), 30_000);
      failures += 1;
      retry = window.setTimeout(() => {
        retry = undefined;
        void connect();
      }, delay);
    }

    async function connect() {
      if (!transport) return;
      const attempt = new AbortController();
      controller = attempt;
      try {
        const connectedSession = await transport.connect({
          nickname: lastNickname.current,
          channels: lastChannels.current,
          signal: attempt.signal,
          onEvent: (event) => {
            if (active && !attempt.signal.aborted) receive(event);
          },
          onDisconnect: () => scheduleReconnect(attempt),
        });
        if (!active || attempt.signal.aborted) {
          connectedSession.close();
          return;
        }
        session.current = connectedSession;
        failures = 0;
        setNotice('');
        setStatus('connected');
      } catch (error) {
        if (!active || attempt.signal.aborted) return;
        if (error instanceof IrcRegistrationError) {
          setEnabled(false);
          setStatus('idle');
          setNotice(error.message);
          return;
        }
        setNotice('Conexiunea la serverul IRC a fost întreruptă. Încercăm din nou automat.');
        scheduleReconnect(attempt);
      }
    }

    setStatus('connecting');
    void connect();

    return () => {
      active = false;
      controller?.abort();
      window.clearTimeout(retry);
      const previousSession = session.current;
      session.current = null;
      previousSession?.close();
    };
  }, [enabled]);

  function openPrivate(name: string) {
    setPrivateChats((current) =>
      current.some((entry) => entry.toLowerCase() === name.toLowerCase()) ? current : [...current, name],
    );
  }

  function start(value: string) {
    lastNickname.current = value;
    setNotice('');
    setNickname(value);
    storeNickname(value);
    setEnabled(true);
  }

  function stop() {
    setEnabled(false);
    setUsers({});
    setStatus('idle');
    setNotice('Te-ai deconectat de la DesireNET.');
  }

  return { status, nickname, channels, privateChats, messages, users, notice, setNotice, session, openPrivate, start, stop };
}
