import type { SquirrelIpcApi } from "@squirrel/shared-types";

declare global {
  interface Window {
    squirrelDesktop?: SquirrelIpcApi;
  }
}

export {};
