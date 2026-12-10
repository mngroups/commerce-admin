import { Button } from "@mono/ui";
import { ExternalLink } from "lucide-react";

import { SettingsCard } from "./settings-card";

/** Staff and roles live in monexa-auth; this only points there. */
export function StaffSection({ portalUrl }: { portalUrl: string | null }) {
  return (
    <SettingsCard id="settings-staff" title="Staf">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Kelola staf dan perannya di Monexa Auth</p>
        {portalUrl && (
          <Button asChild variant="outline" className="min-h-10">
            <a href={portalUrl} target="_blank" rel="noopener">
              Buka Monexa Auth
              <ExternalLink />
            </a>
          </Button>
        )}
      </div>
    </SettingsCard>
  );
}
