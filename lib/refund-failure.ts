/** Why a refund through the shop's payment gateway failed, in words a person can act on. */
const FAILURE_LABEL: Record<string, string> = {
  balance: "Saldo payment gateway tidak cukup",
  not_refundable: "Metode bayar ini tidak bisa direfund otomatis",
  keys: "Kunci payment gateway tidak tersedia",
  unanswered: "Payment gateway tidak menjawab",
  other: "Ditolak payment gateway",
};

/** A known code becomes its label; anything else is shown as the API sent it. */
export const refundFailureLabel = (code: string): string => FAILURE_LABEL[code] ?? code;
