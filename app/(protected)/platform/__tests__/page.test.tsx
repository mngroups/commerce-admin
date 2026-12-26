import { redirect } from "next/navigation";
import { describe, expect, it } from "vitest";

import Page from "../page";

describe("/platform", () => {
  it("sends the old address to the Dashboard Platform", () => {
    Page();
    expect(redirect).toHaveBeenCalledWith("/platform/dashboard");
  });
});
