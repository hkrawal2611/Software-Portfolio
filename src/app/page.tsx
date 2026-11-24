import { profile } from "@/data/profile";
import { getAllProjects } from "@/lib/mdx";
import { PortfolioView } from "@/components/home/PortfolioView";

export default async function HomePage() {
  "use cache";
  const allProjects = await getAllProjects();
  const frontmatters = allProjects.map((p) => p.frontmatter);

  return (
    <PortfolioView
      identity={profile.identity}
      experience={profile.experience}
      techRadar={profile.techRadar}
      projects={frontmatters}
    />
  );
}
