import {
  ACORN_ASSET_PATH,
  ANIMATION_REGISTRY,
  buildFrameRelativePath,
} from "@squirrel/assets";
import type { AnimationDefinition } from "@squirrel/shared-types";

export class SpriteCache {
  private readonly images = new Map<string, HTMLImageElement>();
  private loaded = false;

  async preload(
    definitions: readonly AnimationDefinition[] = ANIMATION_REGISTRY
  ): Promise<{ loaded: number; failed: number }> {
    const paths: string[] = [];

    for (const anim of definitions) {
      for (const dir of anim.directions) {
        for (let i = 0; i < anim.frameCount; i++) {
          paths.push(buildFrameRelativePath(anim.id, dir, i));
        }
      }
    }
    paths.push(ACORN_ASSET_PATH);

    const tasks = paths.map((relPath) => {
      if (this.images.has(relPath)) return Promise.resolve(true);
      return new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(relPath, img);
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = `./${relPath}`;
      });
    });

    const results = await Promise.all(tasks);
    this.loaded = true;
    const loaded = results.filter(Boolean).length;
    return { loaded, failed: results.length - loaded };
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  getFrame(relPath: string): HTMLImageElement | undefined {
    return this.images.get(relPath);
  }
}
