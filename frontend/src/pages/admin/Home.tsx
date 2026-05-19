import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Home as HomeIcon } from "lucide-react";
import toast from "react-hot-toast";
import { adminSettingsApi } from "@/api/settings";
import SectionsBuilder from "@/components/admin/SectionsBuilder";
import type { HomeConfig, HomeSection } from "@/types";

const empty: HomeConfig = { sections: [] };

export default function AdminHome() {
  const qc = useQueryClient();
  const [cfg, setCfg] = useState<HomeConfig>(empty);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-home"],
    queryFn: adminSettingsApi.getHome,
  });

  useEffect(() => {
    if (data) setCfg(data);
  }, [data]);

  const saveM = useMutation({
    mutationFn: () => adminSettingsApi.updateHome(cfg),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-home"] });
      qc.invalidateQueries({ queryKey: ["home"] });
      toast.success("Home saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const setSections = (sections: HomeSection[]) =>
    setCfg((prev) => ({ ...prev, sections }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold text-navy-900 flex items-center gap-2">
          <HomeIcon className="w-7 h-7 text-cyan-accent" />
          Home page sections
        </h1>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="btn-secondary">
            <Eye className="w-4 h-4" /> Preview
          </a>
          <button
            onClick={() => saveM.mutate()}
            disabled={saveM.isPending}
            className="btn-primary"
          >
            {saveM.isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      <p className="text-sm text-silver-500 mb-5">
        Reorder sections with the arrows, toggle visibility, or click a section
        to edit its content. New sections render at the bottom of the page.
      </p>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <SectionsBuilder value={cfg.sections} onChange={setSections} />
      )}
    </div>
  );
}
