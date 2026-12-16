"use client";

import { Button, Checkbox, Label, Skeleton } from "@mono/ui";

import { useStaffRoles } from "../hooks/use-staff";

/** The roles of one person, ticked from what the seller may give. */
export function RolePicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (roleIds: string[]) => void;
}) {
  const { data: roles, isPending, isError, refetch } = useStaffRoles(true);

  let body: React.ReactNode;
  if (isPending) {
    body = <Skeleton className="h-16 w-full" />;
  } else if (isError) {
    body = (
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Gagal memuat peran
        <Button type="button" variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else {
    body = (
      <ul className="space-y-1">
        {roles.map((role) => (
          <li key={role.id} className="flex min-w-0 items-start gap-3 py-1.5">
            <Checkbox
              id={`role-${role.id}`}
              className="mt-0.5"
              checked={value.includes(role.id)}
              aria-describedby={role.description ? `role-${role.id}-about` : undefined}
              onCheckedChange={(on) =>
                onChange(on ? [...value, role.id] : value.filter((id) => id !== role.id))
              }
            />
            <div className="min-w-0 space-y-0.5">
              <Label htmlFor={`role-${role.id}`} className="font-normal break-words">
                {role.name}
              </Label>
              {role.description && (
                <p
                  id={`role-${role.id}-about`}
                  className="text-xs break-words text-muted-foreground"
                >
                  {role.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">Peran</legend>
      {body}
    </fieldset>
  );
}
