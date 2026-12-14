import { createIrcTransport } from './irc';

export type Conversation = { kind: 'channel' | 'private'; name: string };

export type ChatUser = {
  nickname: string;
  role: 'operator' | 'voice' | 'member';
};

export type ChatMessage = {
  id: string;
  conversation: Conversation;
  sender: string;
  timestamp: string;
  text: string;
  action?: boolean;
};

export type ChatEvent =
  | { type: 'message'; message: ChatMessage }
  | { type: 'channels'; channels: string[] }
  | { type: 'users'; channel: string; users: ChatUser[] }
  | { type: 'nickname'; nickname: string }
  | { type: 'notice'; text: string };

export type ChatCommand =
  | { type: 'join' | 'part'; channel: string }
  | { type: 'nick'; nickname: string }
  | { type: 'send' | 'action'; target: Conversation; text: string }
  | { type: 'raw'; name: string; arguments: string };

export interface ChatSession {
  execute(command: ChatCommand): Promise<void>;
  close(): void;
}

export interface ChatTransport {
  connect(options: {
    nickname: string;
    channels: readonly string[];
    signal: AbortSignal;
    onEvent(event: ChatEvent): void;
    onDisconnect(): void;
  }): Promise<ChatSession>;
}

const gatewayUrl = import.meta.env.PUBLIC_DESIRENET_GATEWAY_URL?.trim()
  || 'wss://chat.desirenet.org/webirc/websocket/';
const upstream = import.meta.env.PUBLIC_DESIRENET_IRC_SERVER?.trim() || 'irc.desirenet.org:7000';

export const desireNetTransport: ChatTransport | null = /^wss:\/\//iu.test(gatewayUrl)
  ? createIrcTransport(gatewayUrl, upstream)
  : null;
