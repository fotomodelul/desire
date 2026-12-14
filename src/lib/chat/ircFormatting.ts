// mIRC's base colors and the extended palette described by Modern IRC.
const palette = [
  'ffffff', '000000', '00007f', '009300', 'ff0000', '7f0000', '9c009c', 'fc7f00',
  'ffff00', '00fc00', '009393', '00ffff', '0000fc', 'ff00ff', '7f7f7f', 'd2d2d2',
  '470000', '472100', '474700', '324700', '004700', '00472c', '004747', '002747', '000047', '2e0047', '470047', '47002a',
  '740000', '743a00', '747400', '517400', '007400', '007449', '007474', '004074', '000074', '4b0074', '740074', '740045',
  'b50000', 'b56300', 'b5b500', '7db500', '00b500', '00b571', '00b5b5', '0063b5', '0000b5', '7500b5', 'b500b5', 'b5006b',
  'ff0000', 'ff8c00', 'ffff00', 'b2ff00', '00ff00', '00ffa0', '00ffff', '008cff', '0000ff', 'a500ff', 'ff00ff', 'ff0098',
  'ff5959', 'ffb459', 'ffff71', 'cfff60', '6fff6f', '65ffc9', '6dffff', '59b4ff', '5959ff', 'c459ff', 'ff66ff', 'ff59bc',
  'ff9c9c', 'ffd39c', 'ffff9c', 'e2ff9c', '9cff9c', '9cffdb', '9cffff', '9cd3ff', '9c9cff', 'dc9cff', 'ff9cff', 'ff94d3',
  '000000', '131313', '282828', '363636', '4d4d4d', '656565', '818181', '9f9f9f', 'bcbcbc', 'e2e2e2', 'ffffff',
];

const toggles = {
  '\x02': 'bold',
  '\x11': 'monospace',
  '\x16': 'reverse',
  '\x1d': 'italic',
  '\x1e': 'strikethrough',
  '\x1f': 'underline',
} as const;

type Toggle = (typeof toggles)[keyof typeof toggles];

type IrcStyle = Partial<Record<Toggle, boolean>> & {
  foreground?: string;
  background?: string;
};

export type IrcTextRun = IrcStyle & { text: string };

export function parseIrcText(message: string): IrcTextRun[] {
  const runs: IrcTextRun[] = [];
  let style: IrcStyle = {};
  let text = '';

  function flush() {
    if (text) runs.push({ ...style, text });
    text = '';
  }

  for (let index = 0; index < message.length; index += 1) {
    const character = message.charAt(index);
    const toggle = toggles[character as keyof typeof toggles];

    if (toggle) {
      flush();
      style[toggle] = !style[toggle];
    } else if (character === '\x0f') {
      flush();
      style = {};
    } else if (character === '\x03' || character === '\x04') {
      flush();
      const hexadecimal = character === '\x04';
      const pattern = hexadecimal ? /^([\da-f]{6})(?:,([\da-f]{6}))?/iu : /^(\d{1,2})(?:,(\d{1,2}))?/u;
      const colors = pattern.exec(message.slice(index + 1));

      if (colors?.[1]) {
        const [, foreground, background] = colors;
        const toHex = (value: string) => hexadecimal ? value : palette[Number(value)];
        style.foreground = toHex(foreground);
        if (background !== undefined) style.background = toHex(background);
        index += colors[0].length;
      } else {
        style.foreground = undefined;
        style.background = undefined;
      }
    } else if (character === '\t' || character === '\n' || !/\p{Cc}/u.test(character)) {
      text += character;
    }
  }

  flush();
  return runs;
}

function luminance(rgb: number[]) {
  const weights = [0.2126, 0.7152, 0.0722];
  return rgb.reduce((total, channel, index) => {
    const value = channel / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return total + linear * (weights[index] ?? 0);
  }, 0);
}

export function ircColorOnTheme(color: string) {
  const rgb = [0, 2, 4].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16));
  const original = luminance(rgb);

  // Leave colors as sent when they are already readable on the chat surfaces.
  function adjust(toward: number, readable: (value: number) => boolean) {
    if (readable(original)) return color;
    for (let step = 1; step < 10; step += 1) {
      const blended = rgb.map((component) => Math.round(component + (toward - component) * step / 10));
      if (readable(luminance(blended))) {
        return blended.map((component) => component.toString(16).padStart(2, '0')).join('');
      }
    }
    return toward === 0 ? '000000' : 'ffffff';
  }

  const light = adjust(0, (value) => value <= 0.16);
  const dark = adjust(255, (value) => value >= 0.23);
  return { light: `#${light}`, dark: `#${dark}` };
}
