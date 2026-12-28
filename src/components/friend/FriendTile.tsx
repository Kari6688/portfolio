import NoteView, { paperStyle } from "./NoteView";
import { tileNotes } from "./kit";
import styles from "./friend.module.css";

/** Its tile, for when it has a day on the wall: a doodle on one widget, a few words on the other. */
export default function FriendTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      {tileNotes.map((n, i) => (
        <div key={i} className={styles.widget} style={paperStyle(n.paper)}>
          <NoteView note={n} />
        </div>
      ))}
    </div>
  );
}
