import { Answers } from "@/components/conduction/Answers";
import { Background } from "@/components/conduction/Background";
import { Contact } from "@/components/conduction/Contact";
import { Grid } from "@/components/conduction/Grid";
import { Hero } from "@/components/conduction/Hero";
import { LatestWriting } from "@/components/conduction/LatestWriting";
import { MoreWork } from "@/components/conduction/MoreWork";
import { Nerve } from "@/components/conduction/Nerve";
import { ConductionRoot } from "@/components/conduction/Root";
import { Systems } from "@/components/conduction/Systems";
import { Thesis } from "@/components/conduction/Thesis";

export default function Home() {
  return (
    <ConductionRoot>
      <main id="main">
        <Hero />
        <Thesis />
        <Nerve />
        <Grid />
        <Systems />
        <MoreWork />
        <LatestWriting />
        <Background />
        <Answers />
        <Contact />
      </main>
    </ConductionRoot>
  );
}
