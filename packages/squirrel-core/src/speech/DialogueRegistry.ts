import type { SpeechContext } from "@squirrel/shared-types";

export interface DialogueGroup {
  cooldownMs: number;
  messages: readonly string[];
}

export const DIALOGUE_REGISTRY: Readonly<Record<SpeechContext, DialogueGroup>> =
  {
    idle: {
      cooldownMs: 12_000,
      messages: [
        "What should I do now?",
        "It's quiet today!",
        "Hmm...",
        "Any acorns around?",
      ],
    },
    walk: {
      cooldownMs: 10_000,
      messages: [
        "Time for a little adventure!",
        "Let's explore!",
        "Where should I go?",
        "Patrolling the desktop!",
      ],
    },
    run: {
      cooldownMs: 12_000,
      messages: ["Catch me if you can!", "Wheee!", "Zoom zoom!"],
    },
    look: {
      cooldownMs: 12_000,
      messages: [
        "Did something move?",
        "Just checking the coast!",
        "Over there!",
      ],
    },
    curious: {
      cooldownMs: 14_000,
      messages: [
        "What's that?",
        "Hmm... interesting.",
        "Ooh, what is this?",
      ],
    },
    jump: {
      cooldownMs: 12_000,
      messages: ["Boing!", "Up we go!", "Hop!"],
    },
    happy: {
      cooldownMs: 12_000,
      messages: ["Yay!", "Today is great!", "So happy!"],
    },
    laugh: {
      cooldownMs: 12_000,
      messages: ["Hehe!", "Haha, that tickles!", "Giggle!"],
    },
    wave: {
      cooldownMs: 8_000,
      messages: ["Hi there!", "Hello!", "Good to see you!"],
    },
    sit: {
      cooldownMs: 14_000,
      messages: [
        "Taking a little breather.",
        "Nice and cozy here.",
        "Just resting my paws.",
      ],
    },
    sleep: {
      cooldownMs: 25_000,
      messages: ["Just five more minutes...", "Zzz...", "So sleepy..."],
    },
    eat: {
      cooldownMs: 18_000,
      messages: [
        "Yum! My favourite!",
        "That was delicious!",
        "Crunchy acorn time!",
      ],
    },
    proximity: {
      cooldownMs: 10_000,
      messages: [
        "Oh! Is that your cursor?",
        "Hey! You're close!",
        "Hello! Need something?",
      ],
    },
    click: {
      cooldownMs: 6_000,
      messages: ["Hey! You found me!", "Hello there!", "Hi friend!"],
    },
    grab: {
      cooldownMs: 5_000,
      messages: ["Whoa! Hold on!", "Hey, careful!", "Eek! Up I go!"],
    },
    hang: {
      cooldownMs: 7_000,
      messages: [
        "Hanging tight!",
        "Where are we going?",
        "Don't drop me!",
      ],
    },
    release: {
      cooldownMs: 5_000,
      messages: ["Whoa—!", "Falling!!", "Here I go!"],
    },
    land: {
      cooldownMs: 5_000,
      messages: ["Oof!", "Soft landing!", "Bonk!"],
    },
    recovery: {
      cooldownMs: 6_000,
      messages: ["I'm okay!", "That was fun!", "Dusting myself off!"],
    },
  };
