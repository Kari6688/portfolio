import { MUSEUM_URL } from "@/lib/echoes";
import { AppDoor } from "./EchoesDoor";

/** Day 26 — Second Look, the museum in Echoes, live behind the same glass. */
export default function MuseumDoor() {
  return <AppDoor src={MUSEUM_URL} name="Second Look" />;
}
