export {
  AnimationPlayer,
  type AnimationFrameChange,
  type AnimationPlayerState,
  type FrameLoopRange,
} from "./animation/AnimationPlayer.js";

export { CursorGrabStateMachine } from "./behaviour/CursorGrabStateMachine.js";
export {
  DEFAULT_AUTONOMOUS_CONFIG,
  type AutonomousConfig,
  type BehaviourWeightConfig,
  type RandomFn,
} from "./behaviour/BehaviourConfig.js";
export { BehaviourScheduler } from "./behaviour/BehaviourScheduler.js";
export {
  AutonomousController,
  type AutonomousTickResult,
} from "./behaviour/AutonomousController.js";
export {
  DEFAULT_SQUIRREL_SETTINGS,
  buildAutonomousConfig,
  isValidSettingPatch,
  validateSquirrelSettings,
} from "./behaviour/PersonalityConfig.js";
export {
  ProximityReactionController,
  type ProximityOptions,
  type ProximityReactionDecision,
} from "./behaviour/ProximityReactionController.js";
export {
  DIALOGUE_REGISTRY,
  type DialogueGroup,
} from "./speech/DialogueRegistry.js";
export {
  SpeechBubbleController,
  type SpeechControllerOptions,
} from "./speech/SpeechBubbleController.js";
export {
  chooseSafeDestination,
  clampPositionToWorkArea,
  pickDirectionForDelta,
  stepTowardDestination,
  type DestinationOptions,
  type MovementStepResult,
} from "./movement/MovementController.js";
