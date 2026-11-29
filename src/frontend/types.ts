export interface Message {
  id: string;
  sender: "doctor" | "patient";
  text: string;
  timestamp: Date;
  isMock?: boolean;
}

export interface WebVoice {
  name: string;
  lang: string;
}
