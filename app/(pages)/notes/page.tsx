import type { Metadata } from "next";
import NotesClient from "./NotesClient";
import { getWritingPosts } from "@/lib/getWritingPosts";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Notes",
};

export default async function NotesPage() {
  const posts = await getWritingPosts(20);

  return <NotesClient posts={posts} />;
}
