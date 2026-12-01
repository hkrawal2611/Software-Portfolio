import { cacheLife, cacheTag } from "next/cache";
import { getLiveProfile } from "@/lib/profile";
import { getAllProjects } from "@/lib/mdx";
import { PortfolioView } from "@/components/home/PortfolioView";

export default async function HomePage() {
  "use cache";
  cacheTag("projects", "profile");
  cacheLife("minutes");

  const [liveProfile, allProjects] = await Promise.all([
    getLiveProfile(),
    getAllProjects(),
  ]);
  const frontmatters = allProjects.map((p) => p.frontmatter);

  return (
    <PortfolioView
      identity={liveProfile.identity}
      experience={liveProfile.experience}
      linkedinHighlights={liveProfile.linkedinHighlights}
      techRadar={liveProfile.techRadar}
      projects={frontmatters}
    />
  );
}
