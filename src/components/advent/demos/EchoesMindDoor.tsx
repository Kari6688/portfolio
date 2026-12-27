import { MIND_MAP_URL } from "@/lib/echoes";
import { AppDoor } from "./EchoesDoor";

/** Day 24 — the mind map in Echoes: the live app, opened on the map. */
export default function EchoesMindDoor() {
  return <AppDoor src={MIND_MAP_URL} name="the mind map" />;
}
