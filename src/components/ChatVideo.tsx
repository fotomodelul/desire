import { useState } from 'react';
import { videoRoomForGuest } from '@/lib/chat/chatVideo';

export default function ChatVideo({ room, nickname, onInvite }: {
  room: string;
  nickname: string;
  onInvite(): Promise<void>;
}) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState('');
  const joinUrl = videoRoomForGuest(room, nickname);

  async function sendInvite() {
    setSending(true);
    setNotice('');
    try {
      await onInvite();
      setSent(true);
      setNotice('Invitația a fost trimisă în conversație.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Invitația nu a putut fi trimisă.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <p className="video-help">Permite accesul la cameră când browserul îl solicită. Video-ul pornește automat în camera de apel; microfonul rămâne oprit până îl activezi.</p>
      <div className="video-actions">
        <button className="primary-button" type="button" disabled={sending || sent} onClick={sendInvite}>{sending ? 'Se trimite…' : 'Trimite invitația'}</button>
        <a className="primary-button" href={joinUrl} target="_blank" rel="noopener noreferrer">Pornește webcam-ul</a>
      </div>
      {notice && <p className="video-notice" role="status">{notice}</p>}
    </>
  );
}
