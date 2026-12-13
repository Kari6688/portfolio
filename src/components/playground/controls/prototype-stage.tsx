"use client";

import type { Schema } from "./schema";
import type { ControlsApi } from "./use-controls";
import { ControlPanelAside, ControlPanelSheet } from "./control-panel";

/**
 * Layout for a prototype with a control panel: the subject fills the space,
 * the panel sits beside it on desktop and in a bottom sheet on mobile.
 */
export function PrototypeStage<S extends Schema>({
  api,
  extra,
  children,
}: {
  api: ControlsApi<S>;
  /** Extra panel content under Reset / Randomize. */
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1">
      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>
      <ControlPanelAside api={api} extra={extra} />
      <ControlPanelSheet api={api} extra={extra} />
    </div>
  );
}
