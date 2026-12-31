import { notFound } from "next/navigation";
import { site } from "@/content/site";
import { formatDate, getPost, posts } from "@/content/writing";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `A post by ${site.name}`;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export default async function PostImage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return shareImage({ kicker: `Writing · ${formatDate(post.published)}`, title: post.title, line: `${site.name} · williamblake.dev` });
}
