import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject, SubmitEvent } from 'react';
import ChatEmoji from '@/components/ChatEmoji';
import ChatVideo from '@/components/ChatVideo';
import IrcText from '@/components/IrcText';
import { createVideoRoom } from '@/lib/chat/chatVideo';
import { isChannel, isNickname, nicknameHint, startingChannels } from '@/lib/chat/channels';
import { commandHelp, parseInput } from '@/lib/chat/commands';
import type { ChatUser, Conversation } from '@/lib/chat/transport';
import { conversationKey, useChat } from '@/lib/chat/useChat';

const statuses = {
  unavailable: 'Conexiune neconfigurată',
  idle: 'Deconectat',
  connecting: 'Se conectează…',
  reconnecting: 'Se reconectează…',
  connected: 'Conectat',
};

const roles = {
  operator: { mark: '@', label: 'Operator' },
  voice: { mark: '+', label: 'Voice' },
  member: { mark: '●', label: 'Membru' },
};

const formatTime = new Intl.DateTimeFormat('ro-RO', { hour: '2-digit', minute: '2-digit' });

function roleMark(role: ChatUser['role']) {
  return <span className={`role-mark role-${role}`} aria-label={roles[role].label}>{roles[role].mark}</span>;
}

function MobilePanel({ label, children, panelRef }: {
  label: string;
  children: ReactNode;
  panelRef: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <dialog ref={panelRef} className="chat-dialog" aria-label={label}>
      <div className="dialog-heading">
        <h2>{label}</h2>
        <form method="dialog"><button type="submit" aria-label="Închide panoul">×</button></form>
      </div>
      {children}
    </dialog>
  );
}

export default function ChatWorkspace() {
  const chat = useChat();
  const [selected, setSelected] = useState<Conversation>({ kind: 'channel', name: '#trivia' });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [joinChannel, setJoinChannel] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [privateOverview, setPrivateOverview] = useState(false);
  const [videoRoom, setVideoRoom] = useState('');
  const emojiPanel = useRef<HTMLDialogElement>(null);
  const videoPanel = useRef<HTMLDialogElement>(null);
  const channelsPanel = useRef<HTMLDialogElement>(null);
  const usersPanel = useRef<HTMLDialogElement>(null);
  const messagePane = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const connected = chat.status === 'connected';
  const selectedName = selected.name.toLowerCase();
  const canSend = connected && (selected.kind === 'private'
    || chat.channels.some((channel) => channel.toLowerCase() === selectedName));
  const activeUsers = selected.kind === 'channel' ? chat.users[selectedName] ?? [] : [];
  const thread = chat.messages[conversationKey(selected)] ?? [];
  const details = startingChannels.find(({ name }) => name === selectedName);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('canal');
    const channel = startingChannels.find(({ name }) => name.slice(1) === requested);
    if (channel) setSelected({ kind: 'channel', name: channel.name });
  }, []);

  useEffect(() => {
    const panel = messagePane.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [selected, thread.length]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const style = document.body.style;

    function resizeChat() {
      const panel = messagePane.current;
      const atBottom = panel && panel.scrollHeight - panel.clientHeight - panel.scrollTop < 24;
      if (viewport?.scale === 1) {
        style.setProperty('--chat-viewport-height', `${viewport.height}px`);
      } else {
        style.removeProperty('--chat-viewport-height');
      }
      if (atBottom && panel) panel.scrollTop = panel.scrollHeight;
    }

    resizeChat();
    viewport.addEventListener('resize', resizeChat);
    return () => {
      viewport.removeEventListener('resize', resizeChat);
      style.removeProperty('--chat-viewport-height');
    };
  }, []);

  function select(target: Conversation) {
    setSelected(target);
    setPrivateOverview(false);
    setDraft('');
    channelsPanel.current?.close();
    usersPanel.current?.close();
    emojiPanel.current?.close();
    videoPanel.current?.close();
  }

  function openPrivate(name: string) {
    chat.openPrivate(name);
    select({ kind: 'private', name });
  }

  async function submitMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = chat.session.current;
    const text = draft.trim();
    if (!session || !text || busy) return;
    const action = parseInput(text, selected);
    if ('error' in action) {
      chat.setNotice(action.error);
      return;
    }
    if ('local' in action) {
      if (action.local === 'quit') chat.stop();
      else chat.setNotice(commandHelp);
      setDraft('');
      return;
    }

    setBusy(true);
    try {
      chat.setNotice('');
      if ('command' in action) await session.execute(action.command);
      if ('open' in action && action.open) {
        if (action.open.kind === 'private') openPrivate(action.open.name);
        else select(action.open);
      }
      setDraft('');
    } catch (error) {
      chat.setNotice(error instanceof Error ? error.message : 'Comanda sau mesajul nu a putut fi trimis. Încearcă din nou.');
    } finally {
      setBusy(false);
      composer.current?.focus();
    }
  }

  async function submitJoin(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = chat.session.current;
    const input = joinChannel.trim();
    const channel = input.startsWith('#') ? input : `#${input}`;
    if (!session || busy) return;
    if (!isChannel(channel)) {
      chat.setNotice('Scrie numele canalului fără spații.');
      channelsPanel.current?.close();
      return;
    }

    setBusy(true);
    try {
      await session.execute({ type: 'join', channel });
      setJoinChannel('');
      setShowJoin(false);
      chat.setNotice('');
      select({ kind: 'channel', name: channel });
    } catch {
      chat.setNotice('Nu ai putut intra pe canal. Încearcă din nou.');
      channelsPanel.current?.close();
    } finally {
      setBusy(false);
    }
  }

  async function leaveChannel() {
    const session = chat.session.current;
    if (!session || selected.kind !== 'channel' || busy) return;
    setBusy(true);
    try {
      await session.execute({ type: 'part', channel: selected.name });
      chat.setNotice(`Ai părăsit canalul ${selected.name}.`);
    } catch {
      chat.setNotice('Nu ai putut părăsi canalul. Încearcă din nou.');
    } finally {
      setBusy(false);
    }
  }

  function start(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const nickname = new FormData(event.currentTarget).get('nickname')?.toString().trim() ?? '';
    if (!isNickname(nickname)) {
      chat.setNotice(nicknameHint);
      return;
    }
    chat.start(nickname);
  }

  function insertEmoji(value: string) {
    const input = composer.current;
    emojiPanel.current?.close();
    if (!input || !canSend) return;

    const start = input.selectionStart ?? draft.length;
    const end = input.selectionEnd ?? start;
    const next = draft.slice(0, start) + value + draft.slice(end);
    if (next.length > input.maxLength) {
      chat.setNotice('Mesajul este prea lung pentru încă un emoji.');
      input.focus();
      return;
    }

    setDraft(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + value.length, start + value.length);
    });
  }

  function openVideo() {
    try {
      setVideoRoom(createVideoRoom());
      videoPanel.current?.showModal();
    } catch {
      chat.setNotice('Apelurile video necesită deschiderea site-ului prin HTTPS.');
    }
  }

  async function sendVideoInvite() {
    const session = chat.session.current;
    if (!session || !canSend || !videoRoom) throw new Error('Conectează-te la conversație înainte de a trimite invitația.');
    await session.execute({
      type: 'send',
      target: selected,
      text: videoRoom,
    });
  }

  function channelList() {
    return (
      <>
        <ul className="conversation-list" aria-label="Canale">
          {chat.channels.map((channel) => (
            <li key={channel}>
              <button type="button" aria-pressed={!privateOverview && selected.kind === 'channel' && selectedName === channel.toLowerCase()} onClick={() => select({ kind: 'channel', name: channel })}>
                <span className="channel-hash" aria-hidden="true">#</span>{channel.slice(1)}
              </button>
            </li>
          ))}
        </ul>
        {showJoin ? (
          <form className="join-form" onSubmit={submitJoin}>
            <input aria-label="Numele canalului" value={joinChannel} onChange={(event) => setJoinChannel(event.target.value)} placeholder="#canal" required />
            <button type="submit" disabled={!connected || busy}>Intră</button>
          </form>
        ) : (
          <button type="button" className="rail-action" disabled={!connected} onClick={() => setShowJoin(true)}><span aria-hidden="true">+</span> Alătură-te unui canal</button>
        )}
        {connected && !privateOverview && canSend && selected.kind === 'channel' && (
          <button type="button" className="rail-action mobile-leave" onClick={leaveChannel} disabled={busy}>Părăsește {selected.name}</button>
        )}
        <button type="button" className="private-heading" aria-pressed={privateOverview} onClick={() => { setPrivateOverview(true); channelsPanel.current?.close(); }}>
          <span className="mini-bubble" aria-hidden="true"></span> Mesaje private
        </button>
        <ul className="conversation-list" aria-label="Conversații private">
          {chat.privateChats.map((name) => (
            <li key={name}><button type="button" aria-pressed={!privateOverview && selected.kind === 'private' && selectedName === name.toLowerCase()} onClick={() => openPrivate(name)}>{name}</button></li>
          ))}
        </ul>
      </>
    );
  }

  function userList() {
    return (
      <>
        {activeUsers.length > 0 ? (
          <ul className="conversation-list user-list" aria-label="Membri online">
            {activeUsers.map((user) => (
              <li key={user.nickname}><button type="button" disabled={!connected} onClick={() => openPrivate(user.nickname)}>{roleMark(user.role)} {user.nickname}</button></li>
            ))}
          </ul>
        ) : <p className="rail-empty">{connected ? 'Momentan nu sunt membri afișați aici.' : 'Membrii apar după conectare.'}</p>}
        <div className="role-guide" aria-label="Roluri pe canal">
          {(['operator', 'voice', 'member'] as const).map((role) => (
            <span key={role}><span aria-hidden="true" className={`role-mark role-${role}`}>{roles[role].mark}</span>{roles[role].label}</span>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="workspace-title">
        <h1>Conversații</h1>
        <span className={`connection-status status-${chat.status}`} role="status">{statuses[chat.status]}</span>
      </div>
      <div className="workspace-grid">
        <aside className="chat-rail channel-rail" aria-label="Canale și mesaje private">
          <h2>Canale</h2>
          {channelList()}
          {chat.nickname && <p className="rail-identity"><span aria-hidden="true">@</span> {chat.nickname}</p>}
        </aside>
        <section className="chat-center" aria-labelledby="active-conversation">
          <div className="conversation-header">
            <button type="button" className="mobile-panel-button" onClick={() => channelsPanel.current?.showModal()}>Canale</button>
            <div className="conversation-title">
              <h2 id="active-conversation">{privateOverview ? 'Mesaje private' : selected.name}</h2>
              {!privateOverview && selected.kind === 'channel' && details && <p>{details.description}</p>}
              {!privateOverview && selected.kind === 'private' && <p>Conversație privată</p>}
            </div>
            <button type="button" className="mobile-panel-button" onClick={() => usersPanel.current?.showModal()}>Membri</button>
            {connected && !privateOverview && canSend && selected.kind === 'channel' && <button className="leave-button" type="button" onClick={leaveChannel} disabled={busy}>Părăsește</button>}
          </div>
          <div ref={messagePane} className="message-pane" aria-live="polite" aria-relevant="additions">
            {privateOverview ? (
              <div className="chat-empty">
                <span className="empty-mark" aria-hidden="true"><span className="mini-bubble"></span></span>
                <h3>Conversațiile tale private</h3>
                <p>{connected ? 'Alege un membru din lista canalului sau folosește comanda /query nickname.' : 'După conectare, poți deschide o conversație privată alegând un nickname din lista membrilor.'}</p>
              </div>
            ) : chat.status !== 'idle' && thread.length > 0 ? (
              <ol className="message-list">
                {thread.map((message) => {
                  const time = new Date(message.timestamp);
                  return <li key={message.id}>
                    <div><strong>{message.sender}</strong>{!Number.isNaN(time.getTime()) && <time dateTime={message.timestamp}>{formatTime.format(time)}</time>}</div>
                    <p className={message.action ? 'message-action' : undefined}><IrcText text={message.text} /></p>
                  </li>;
                })}
              </ol>
            ) : (
              <div className="chat-empty">
                <span className="empty-mark" aria-hidden="true"><span className="mini-bubble"></span></span>
                <h3>{chat.status === 'unavailable' ? 'Chatul live este indisponibil' : connected ? 'Niciun mesaj în această conversație' : chat.status === 'idle' ? 'Alege un nickname ca să intri în chat' : statuses[chat.status]}</h3>
                {chat.status === 'unavailable' && <p>Conexiunea la rețeaua DesireNET nu este încă configurată. Poți explora canalele și schimba tema.</p>}
                {chat.status === 'idle' && <form className="chat-entry-form" action="/conversatii/" method="get" onSubmit={start}>
                  <label className="sr-only" htmlFor="chat-nickname">Nickname</label>
                  {selected.kind === 'channel' && details && <input type="hidden" name="canal" value={details.name.slice(1)} />}
                  <input id="chat-nickname" name="nickname" placeholder="Nickname-ul tău" defaultValue={chat.nickname} autoComplete="nickname" spellCheck={false} maxLength={32} required />
                  <button type="submit" className="primary-button">Conectează-te</button>
                </form>}
              </div>
            )}
          </div>
          <div className="composer-area">
            {chat.notice && <p className="chat-notice" role="status"><IrcText text={chat.notice} /></p>}
            {!privateOverview && (
              <form className="composer" onSubmit={submitMessage}>
                <label className="sr-only" htmlFor="chat-message">Mesaj sau comandă</label>
                <input ref={composer} id="chat-message" value={draft} onChange={(event) => setDraft(event.target.value)} enterKeyHint="send" autoComplete="off" maxLength={1000} placeholder={connected ? (canSend ? `Scrie către ${selected.name}…` : 'Scrie o comandă…') : 'Scrie un mesaj după conectare…'} disabled={!connected} />
                <button type="button" className="composer-tool" aria-label="Emoji și emoticoane" title="Emoji și emoticoane" aria-haspopup="dialog" aria-controls="emoji-picker" disabled={!canSend} onClick={() => emojiPanel.current?.showModal()}><span aria-hidden="true">☺</span></button>
                <button type="button" className="composer-tool" aria-label="Pornește un apel video" title="Apel video" aria-haspopup="dialog" aria-controls="video-call" disabled={!canSend} onClick={openVideo}><span className="camera-icon" aria-hidden="true"></span></button>
                <button className="primary-button" aria-label="Trimite" type="submit" disabled={!connected || !draft.trim() || busy || (!canSend && !draft.startsWith('/'))}><span aria-hidden="true">↑</span></button>
              </form>
            )}
          </div>
        </section>
        <aside className="chat-rail user-rail" aria-label="Membri online">
          <h2>Membri online</h2>
          {userList()}
        </aside>
      </div>
      <ChatEmoji panel={emojiPanel} onInsert={insertEmoji} />
      <dialog ref={videoPanel} id="video-call" className="composer-dialog video-dialog" aria-labelledby="video-title" onClose={() => setVideoRoom('')}>
        <div className="dialog-heading">
          <h2 id="video-title">Apel video</h2>
          <form method="dialog"><button type="submit" aria-label="Închide apelul">×</button></form>
        </div>
        {videoRoom && <ChatVideo room={videoRoom} nickname={chat.nickname} onInvite={sendVideoInvite} />}
      </dialog>
      <MobilePanel label="Canale și mesaje private" panelRef={channelsPanel}>{channelList()}</MobilePanel>
      <MobilePanel label="Membri online" panelRef={usersPanel}>{userList()}</MobilePanel>
    </>
  );
}
