import { StatusLabel } from "@mono/ui";

import { PURCHASE_STATUS_LABELS, type PurchaseStatus, purchaseTone } from "../schema";

export function PurchaseStatusLabel({ status }: { status: PurchaseStatus }) {
  return <StatusLabel tone={purchaseTone(status)}>{PURCHASE_STATUS_LABELS[status]}</StatusLabel>;
}
