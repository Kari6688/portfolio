import { NextResponse } from "next/server";

/** Answers here are about one person's list, so nothing in between keeps them. */
export const give = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
export const say = (error: string, status: number) => give({ error }, status);

export const line = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
