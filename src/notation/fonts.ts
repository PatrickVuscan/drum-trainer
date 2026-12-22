import { Font, VexFlow } from "vexflow/core";
import bravuraUrl from "@vexflow-fonts/bravura/bravura.woff2?url";

let readiness: Promise<void> | undefined;

// Reuse in-flight/successful work; a failed request can be retried.
export function prepareNotation(): Promise<void> {
  readiness ??= Font.load("Bravura", bravuraUrl)
    .then(() => {
      VexFlow.setFonts("Bravura");
    })
    .catch((error: unknown) => {
      readiness = undefined;
      throw error;
    });
  return readiness;
}
