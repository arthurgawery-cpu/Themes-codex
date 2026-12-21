import type { CalmBounds, RenderFxOptions, ThemePalette } from "../../types";
export interface AsciiSceneDrawer {
  (ctx: CanvasRenderingContext2D, width: number, height: number, theme: ThemePalette, seconds: number, strength?: number, calm?: CalmBounds | null, fx?: Partial<RenderFxOptions>): void;
  setCustomPalette: (pal: string[]) => void;
}
export const drawAsciiScene: AsciiSceneDrawer;
