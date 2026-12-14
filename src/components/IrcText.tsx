import { Fragment, memo } from 'react';
import type { CSSProperties } from 'react';
import { splitVideoInvitations, videoInvitationHref } from '@/lib/chat/chatVideo';
import { ircColorOnTheme, parseIrcText } from '@/lib/chat/ircFormatting';
import type { IrcTextRun } from '@/lib/chat/ircFormatting';

type IrcCssProperties = CSSProperties & {
  '--irc-light-color'?: string;
  '--irc-dark-color'?: string;
};

function runStyle(run: IrcTextRun): IrcCssProperties {
  const { foreground, background, reverse, bold, italic, monospace, underline, strikethrough } = run;
  const textDecorationLine = [underline && 'underline', strikethrough && 'line-through']
    .filter(Boolean).join(' ') || undefined;

  const themeColor = foreground && !background && !reverse ? ircColorOnTheme(foreground) : undefined;

  return {
    '--irc-light-color': themeColor?.light,
    '--irc-dark-color': themeColor?.dark,
    color: reverse
      ? (background ? `#${background}` : 'var(--irc-default-background, var(--base))')
      : foreground && background ? `#${foreground}` : undefined,
    backgroundColor: reverse
      ? (foreground ? `#${foreground}` : 'var(--irc-default-foreground, var(--ink))')
      : background && `#${background}`,
    fontWeight: bold ? 700 : undefined,
    fontStyle: italic ? 'italic' : undefined,
    fontFamily: monospace ? 'var(--font-mono, monospace)' : undefined,
    textDecorationLine,
  };
}

export default memo(function IrcText({ text }: { text: string }) {
  return parseIrcText(text).map((run, index) => {
    const style = runStyle(run);
    const parts = splitVideoInvitations(run.text);
    const content = parts.length === 1 ? run.text : parts.map((part, partIndex) => (
      partIndex % 2 === 0
        ? part
        : <a className="irc-video-link" key={partIndex} href={videoInvitationHref(part)} target="_blank" rel="noopener noreferrer">Deschide apelul video</a>
    ));
    if (!Object.values(style).some(Boolean)) return <Fragment key={index}>{content}</Fragment>;
    const className = style['--irc-light-color'] ? 'irc-foreground' : undefined;
    return <span key={index} className={className} style={style}>{content}</span>;
  });
});
