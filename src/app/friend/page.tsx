import type { Metadata } from "next";
import FriendWidget from "@/components/friend/FriendWidget";
import { share } from "@/lib/meta";

/* A note rides after the link's `#`, which never reaches the server, so
   the preview is the same whether there is one or not. */
export const metadata: Metadata = share(
  "A widget for two",
  "Draw or write something and it lands on a friend’s widget, in their time zone. Then find an hour to call.",
);

export default function FriendPage() {
  return <FriendWidget />;
}
