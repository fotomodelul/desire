const themeKey = 'desirenet:theme';
const rememberKey = 'desirenet:remember-nickname';
const nicknameKey = 'desirenet:nickname';

export function nicknamePreference() {
  try {
    return localStorage.getItem(rememberKey) !== 'no';
  } catch {
    return true;
  }
}

export function readNickname() {
  try {
    return sessionStorage.getItem(nicknameKey) ?? localStorage.getItem(nicknameKey) ?? '';
  } catch {
    return '';
  }
}

export function storeNickname(nickname: string) {
  try {
    sessionStorage.setItem(nicknameKey, nickname);
  } catch {
    // Keep the current in-memory value when browser storage is unavailable.
  }
  try {
    if (nicknamePreference()) localStorage.setItem(nicknameKey, nickname);
  } catch {
    // Storage is optional.
  }
}

export function setNicknamePreference(remember: boolean) {
  try {
    localStorage.setItem(rememberKey, remember ? 'yes' : 'no');
    if (!remember) localStorage.removeItem(nicknameKey);
    const nickname = readNickname();
    if (remember && nickname) localStorage.setItem(nicknameKey, nickname);
    return true;
  } catch {
    return false;
  }
}

export function setTheme(theme: 'dark' | 'light') {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(themeKey, theme);
    return true;
  } catch {
    return false;
  }
}
