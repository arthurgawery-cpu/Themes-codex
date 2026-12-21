import { drawAsciiScene } from '../themes/scenes/engine.js';
import type { CalmBounds, CustomPaletteOverride, RenderFxOptions, ThemePalette } from '../types';

export function applyCustomPaletteToScene(pal: CustomPaletteOverride): void {
  if (pal.colors && pal.colors.length >= 2) {
    drawAsciiScene.setCustomPalette(pal.colors);
  }
}

export function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ThemePalette,
  seconds: number,
  strength: number,
  calm: CalmBounds | null,
  fx: Partial<RenderFxOptions>
): void {
  drawAsciiScene(ctx, width, height, theme, seconds, strength, calm, fx);
}
