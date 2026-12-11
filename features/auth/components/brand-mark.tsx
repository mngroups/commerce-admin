import { AppLogo } from "@/features/brand/components/app-logo";

/** The logo at the top of the auth card: the company's when there is one, else Omza's. */
export function BrandMark({ logoUrl }: { logoUrl: string | null }) {
  return (
    <div className="mb-6 flex justify-center">
      <AppLogo
        companyLogoUrl={logoUrl}
        className="h-auto max-h-22 w-auto max-w-[min(280px,100%)] object-contain"
      />
    </div>
  );
}
