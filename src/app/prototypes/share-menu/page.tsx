import type { Metadata } from "next";
import Harness from "./Harness";

export const metadata: Metadata = {
  title: "Prototype: share menu",
  robots: { index: false, follow: false },
};

/* Prototype surface. Nothing outside this folder imports from it, and it
   goes once a version is picked. */
export default function ShareMenuPrototype() {
  return <Harness />;
}
