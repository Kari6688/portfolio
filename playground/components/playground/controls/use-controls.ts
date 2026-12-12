"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { defaults, randomize, sanitize, type Schema, type Values } from "./schema";
import { readJSON, removeKey, storageKey, writeJSON } from "./storage";

export type ControlsApi<S extends Schema> = {
  schema: S;
  values: Values<S>;
  set: <K extends keyof S>(key: K, value: Values<S>[K]) => void;
  reset: () => void;
  randomize: () => void;
};

/**
 * Values for a control schema, persisted per prototype. Renders with the
 * defaults on the server and first paint, then loads stored values on mount.
 */
export function useControls<S extends Schema>(slug: string, schema: S): ControlsApi<S> {
  const key = storageKey(slug, "controls");
  const [values, setValues] = useState<Values<S>>(() => defaults(schema));
  const loaded = useRef(false);

  useEffect(() => {
    const stored = readJSON(key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load from storage once, after mount
    if (stored !== undefined) setValues(sanitize(schema, stored));
    loaded.current = true;
  }, [key, schema]);

  useEffect(() => {
    if (loaded.current) writeJSON(key, values);
  }, [key, values]);

  const set = useCallback(<K extends keyof S>(k: K, v: Values<S>[K]) => {
    setValues((prev) => ({ ...prev, [k]: v }));
  }, []);

  const reset = useCallback(() => {
    removeKey(key);
    setValues(defaults(schema));
  }, [key, schema]);

  const surprise = useCallback(() => setValues(randomize(schema)), [schema]);

  return { schema, values, set, reset, randomize: surprise };
}
