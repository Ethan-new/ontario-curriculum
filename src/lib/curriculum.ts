import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import indexJson from "@/data/index.json";
import type { Course, Index } from "./types";

export const index = indexJson as Index;

export const getSubject = (slug: string) => index.subjects.find((s) => s.slug === slug);

export async function getCourse(subject: string, course: string): Promise<Course | null> {
  "use cache";
  // Only slugs listed in the index ever reach the filesystem.
  const ref = getSubject(subject)?.courses.find((c) => c.slug === course);
  if (!ref?.count) return null;
  const file = path.join(process.cwd(), "public/data/courses", subject, `${course}.json`);
  return JSON.parse(await readFile(file, "utf8")) as Course;
}
