export type IpodGameAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "select"
  | "pause";

export interface IpodGameHandle {
  sendInput: (action: IpodGameAction) => void;
}
