import type {
  AcornTrackFrame,
  AnimationDefinition,
  Direction,
  GrabAnchor,
} from "@squirrel/shared-types";
import registryJson from "../registry.json" with { type: "json" };

export const SPRITE_SIZE: number = registryJson.spriteSize;

export const ANIMATION_REGISTRY: readonly AnimationDefinition[] =
  registryJson.animations as readonly AnimationDefinition[];

export const GRAB_ANCHORS: Readonly<Record<Direction, GrabAnchor>> =
  registryJson.grabAnchors as Readonly<Record<Direction, GrabAnchor>>;

export const ACORN_ASSET_PATH: string = registryJson.objects.acorn;

export const EAT_ACORN_TRACK: Readonly<
  Record<Direction, readonly [number, number, boolean][]>
> = registryJson.eatAcornTrack as unknown as Readonly<
  Record<Direction, readonly [number, number, boolean][]>
>;

export const M1_ANIMATION_IDS = ["idle", "walk", "wave"] as const;
export const M2_GRAB_ANIMATION_IDS = ["grab", "fall", "floor-fall"] as const;

export function getGrabAnchor(direction: Direction): GrabAnchor {
  return GRAB_ANCHORS[direction] ?? GRAB_ANCHORS.front;
}

export function getEatAcornFrame(
  direction: Direction,
  frameIndex: number
): AcornTrackFrame {
  const track = EAT_ACORN_TRACK[direction] ?? EAT_ACORN_TRACK.front;
  const entry = track[frameIndex] ?? [0, 0, false];
  return { x: entry[0], y: entry[1], visible: entry[2] };
}

export function getAnimationDefinition(
  id: string
): AnimationDefinition | undefined {
  return ANIMATION_REGISTRY.find((anim) => anim.id === id);
}

export function buildFrameRelativePath(
  animationId: string,
  direction: Direction,
  frameIndex: number
): string {
  const padded = String(frameIndex + 1).padStart(2, "0");
  return `${animationId}/${direction}/frame_${padded}.png`;
}

export function listAnimationFramePaths(
  animations: readonly AnimationDefinition[] = ANIMATION_REGISTRY
): string[] {
  const paths: string[] = [];
  for (const anim of animations) {
    for (const dir of anim.directions) {
      for (let i = 0; i < anim.frameCount; i++) {
        paths.push(buildFrameRelativePath(anim.id, dir, i));
      }
    }
  }
  return paths;
}
