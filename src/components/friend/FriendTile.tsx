import NoteView from "./NoteView";
import { tileNote } from "./kit";
import styles from "./friend.module.css";

/** Day 30 on the wall: the two widgets, one at noon and one at night. */
export default function FriendTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={styles.widget} data-tone="night">
        <NoteView note={tileNote} />
        <p className={styles.time}>
          11:30 <small>PM</small>
        </p>
      </div>
      <div className={styles.widget} data-tone="day">
        <NoteView note={{ strokes: [], words: "Same moon, at least", picture: null }} />
        <p className={styles.time}>
          2:30 <small>PM</small>
        </p>
      </div>
    </div>
  );
}
