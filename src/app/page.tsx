import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import { StoryScene } from "@/components/StoryScene";
import { site } from "@/content/site";

export default function Home() {
  return (
    <main id="main">
      <StoryScene photo={site.hero.photo} />
      <Hero />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Contact />
    </main>
  );
}
