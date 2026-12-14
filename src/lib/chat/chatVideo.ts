const videoOrigin = 'https://web.desirenet.org';
const roomPrefix = '/desirenet-';

export function createVideoRoom() {
  return new URL(roomPrefix + crypto.randomUUID(), videoOrigin).href;
}

export function videoRoomForGuest(room: string, nickname: string) {
  const url = new URL(room);
  url.hash = new URLSearchParams({
    'config.startWithAudioMuted': 'true',
    'config.startWithVideoMuted': 'false',
    'userInfo.displayName': JSON.stringify(nickname),
  }).toString();
  return url.href;
}

export function splitVideoInvitations(text: string) {
  // The IRC server sometimes replaces the HTTPS scheme with its network name.
  return text.split(/((?:https|desirenets):\/\/web\.desirenet\.org\/desirenet-[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})(?![\w/-])/giu);
}

export function videoInvitationHref(invitation: string) {
  return new URL(invitation.slice(invitation.lastIndexOf('/')).toLowerCase(), videoOrigin).href;
}
