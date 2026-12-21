import KnowledgeTile from "@/components/knowledge/KnowledgeTile";

/** Day 21 on the wall: a photo beside the note-taking card it is about. */
export default function KnowledgePhotoTile() {
  return <KnowledgeTile kinds={["link", "quote", "photo"]} focus={["seed-inspo-yihui-hu", "seed-photo-archive"]} />;
}
