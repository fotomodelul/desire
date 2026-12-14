import type { RefObject } from 'react';

const emojis = [
  ['😀', 'Zâmbet'], ['😂', 'Râs cu lacrimi'], ['😉', 'Cu ochiul'], ['😍', 'Inimi'],
  ['😎', 'Ochelari de soare'], ['😊', 'Zâmbet timid'], ['🤣', 'Râs în hohote'], ['🤔', 'Pe gânduri'],
  ['😢', 'Tristețe'], ['😮', 'Surpriză'], ['😅', 'Ușurare'], ['🙃', 'Zâmbet cu capul în jos'],
  ['👋', 'Salut'], ['👍', 'Îmi place'], ['👏', 'Aplauze'], ['🙌', 'Mâini ridicate'],
  ['❤️', 'Inimă roșie'], ['🔥', 'Foc'], ['🎉', 'Sărbătoare'], ['💬', 'Conversație'],
] as const;

const emoticons = [':-)', ':-D', ';-)', ':-P', ':-(', ':-O', ':-/', '<3'];

export default function ChatEmoji({ panel, onInsert }: {
  panel: RefObject<HTMLDialogElement | null>;
  onInsert(value: string): void;
}) {
  return (
    <dialog ref={panel} className="composer-dialog emoji-dialog" id="emoji-picker" aria-labelledby="emoji-title">
      <div className="dialog-heading">
        <h2 id="emoji-title">Emoji și emoticoane</h2>
        <form method="dialog"><button type="submit" aria-label="Închide selectorul">×</button></form>
      </div>
      <div className="emoji-grid" aria-label="Emoji">
        {emojis.map(([value, label]) => (
          <button key={value} type="button" aria-label={label} title={label} onClick={() => onInsert(value)}>{value}</button>
        ))}
      </div>
      <h3>Emoticoane IRC</h3>
      <div className="emoji-grid emoticon-grid">
        {emoticons.map((value) => (
          <button key={value} type="button" onClick={() => onInsert(value)}>{value}</button>
        ))}
      </div>
    </dialog>
  );
}
