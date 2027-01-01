import type { Metadata } from "next";
import { Demo } from "@/components/Demo";

export const metadata: Metadata = { title: { absolute: "ISNCSCI calculator for education | William Blake" }, alternates: { canonical: "/isncsci" } };

export default function IsncsciPage() {
  return <Demo path="/isncsci" title="ISNCSCI exam demo" />;
}
