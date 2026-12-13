"use client";

import { PrototypeStage, useControls } from "@/components/playground/controls";
import { SLUG, controls } from "./data";
import { CodeDialog } from "./code-dialog";
import { RippleCanvas } from "./ripple-canvas";

export function RippleField() {
  const api = useControls(SLUG, controls);
  return (
    <PrototypeStage api={api} extra={<CodeDialog params={api.values} />}>
      <RippleCanvas params={api.values} />
    </PrototypeStage>
  );
}
