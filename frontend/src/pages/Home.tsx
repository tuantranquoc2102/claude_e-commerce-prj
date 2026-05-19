import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "@/api/settings";
import { SECTION_REGISTRY } from "@/components/sections";
import type { HomeConfig } from "@/types";

export default function Home() {
  const { data: cfg } = useQuery<HomeConfig>({
    queryKey: ["home"],
    queryFn: settingsApi.getHome,
    staleTime: 5 * 60 * 1000,
  });

  const sections = (cfg?.sections ?? []).filter((s) => s.enabled);

  return (
    <div>
      {sections.map((s) => {
        const Renderer = SECTION_REGISTRY[s.kind];
        if (!Renderer) return null;
        return <Renderer key={s.id} config={s.config} />;
      })}
    </div>
  );
}
