export interface ScreenPaintInterface {
  whenPainted(): Promise<void>;
  whenSaved(): Promise<void>;
}
