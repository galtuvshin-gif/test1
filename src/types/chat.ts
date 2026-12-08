import { Timestamp } from 'firebase/firestore';
import { StaffRole } from './access';

export type ChatChannel = 'bug' | 'feedback' | 'general';

export type ChatMessageStatus = 'open' | 'resolved';

export interface ChatChannelMeta {
  id: ChatChannel;
  label: string;
  description: string;
  placeholder: string;
}

export const CHAT_CHANNELS: ChatChannelMeta[] = [
  {
    id: 'general',
    label: 'Энгийн чат',
    description: 'Ажлын явц, хөрөнгө бүртгэлийн талаарх шуурхай харилцаа',
    placeholder: 'Мессеж бичих... (Enter дарж илгээнэ)',
  },
  {
    id: 'bug',
    label: 'Алдаа',
    description: 'Системийн гацалт, буруу дүн эсвэл техникийн алдаа мэдээлэх',
    placeholder: 'Илэрсэн алдаа, аль хэсэгт гарсныг товч бичнэ үү...',
  },
  {
    id: 'feedback',
    label: 'Санал гомдол',
    description: 'Сайжруулах санал, хүсэлт болон гомдол илгээх',
    placeholder: 'Санал, гомдол болон сайжруулах хүсэлтээ бичнэ үү...',
  },
];

export interface ChatMessage {
  messageId: string;
  channel: ChatChannel;
  senderUid: string;
  senderName: string;
  senderDepartment: string;
  senderRole: StaffRole;
  text: string;
  status: ChatMessageStatus;
  createdAt?: Timestamp;
}

export interface LiveChatMessengerConfig {
  settingId: 'liveChat';
  messengerUrl: string;
  messengerLabel?: string;
  updatedByUid: string;
  updatedAt?: Timestamp;
}
