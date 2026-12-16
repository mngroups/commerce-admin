import { StatusLabel } from "@mono/ui";

import type { StaffMember } from "../schema";

export const StaffStatus = ({ member }: { member: StaffMember }) =>
  member.active ? (
    <StatusLabel tone="success">Aktif</StatusLabel>
  ) : (
    <StatusLabel>Nonaktif</StatusLabel>
  );
