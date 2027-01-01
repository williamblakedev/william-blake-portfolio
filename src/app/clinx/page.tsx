import type { Metadata } from "next";
import { Demo } from "@/components/Demo";

export const metadata: Metadata = { title: { absolute: "Clinx: lab report data extraction demo | William Blake" }, alternates: { canonical: "/clinx" } };

export default function ClinxPage() {
  return <Demo path="/clinx" title="Clinx demo" />;
}
