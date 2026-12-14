# DesireNET Website

Romanian webchat for the DesireNET network, built with statically rendered Astro pages and one React island for the chat workspace.

- **Bun venit** lets members choose a nickname and view the three starting channels, #trivia, #modele, and #scrabble.
- **Conversații** shows channels, chat, private conversations, and member roles. On mobile the channel and member lists open in dialogs. The composer inserts Unicode emoji and text emoticons.
- **Preferințe** sets the dark or light theme and controls whether the browser remembers the nickname between visits.

## Connecting DesireNET

The browser connects to the existing DesireNET IRC network through its secure WebIRC gateway. The default gateway is `wss://chat.desirenet.org/webirc/websocket/` and the IRC target is `irc.desirenet.org:7000`. Successful IRC registration starts autojoin for #trivia, #modele, and #scrabble. Membership, messages, and user roles come from IRC.

To change the endpoint, set `PUBLIC_DESIRENET_GATEWAY_URL` to a browser-accessible secure WebSocket URL and `PUBLIC_DESIRENET_IRC_SERVER` to the gateway's IRC target in host:port form. Set overrides in Draftbit for the environments that need them. Keep any secrets out of browser-visible settings.

## Video calls

The composer opens a room accessible by invitation link on the existing Jitsi installation at `https://web.desirenet.org`. Members can send the room invitation to the current IRC conversation. Camera and microphone permissions are handled by the browser and the video service. Use HTTPS for the site and open the video room in its own tab when an embedded preview cannot provide camera access.

## Static web hosting

The compiled hosting archive contains the three HTML pages and their browser assets. Extract its contents to the domain's public document root (usually `public_html`) and keep the directory structure. Use HTTPS on the public domain. A static web server that serves directory indexes is sufficient. The browser connects directly to DesireNET's existing WebIRC gateway. The archive uses domain-relative canonical URLs. The sitemap and its robots.txt entry are emitted when Astro receives the public site URL, such as in Draftbit Publishing.

For maintainers, set `DESIRENET_STANDALONE_BUILD=1` when running the Astro build to exclude Draftbit's preview integrations from the archive. Keep the default build for Draftbit Publishing.
