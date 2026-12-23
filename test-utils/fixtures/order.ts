import type { Order, OrderCourier, OrderRates } from "@/features/orders/schema";

export const ORDER: Order = {
  id: "o1",
  number: "INV/261210/0001",
  status: "pending_payment",
  channel: { id: "ch1", type: "own_store", name: "Toko" },
  buyer_name: "Budi Santoso",
  total: 235500,
  payment_method: "manual_transfer",
  created_at: "2026-12-10T02:00:00Z",
  external_order_id: null,
  buyer_history: null,
  buyer: { email: "budi@contoh.id", name: "Budi Santoso", phone: "081234567890" },
  address: {
    recipient: "Budi Santoso",
    phone: "0812****7890",
    line1: "Jl. Mawar 1",
    district: "Tebet",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    postal_code: "12810",
  },
  subtotal: 245000,
  discount_amount: 24500,
  voucher_code: "HEMAT10",
  shipping_cost: 15000,
  tax_amount: 0,
  payment: { method: "manual_transfer", expires_at: "2026-12-11T02:00:00Z", paid_at: null },
  shipment: { courier: "Flat", service: "Reguler", tracking_number: null },
  courier: null,
  can_book: false,
  can_ship_manually: true,
  ship_deadline_at: null,
  buyer_protected: false,
  refund: null,
  lines: [
    {
      variant_id: "v1",
      product_name: "Kaos Polos",
      variant_label: "M",
      sku: "KAOS-M",
      unit_price: 75000,
      qty: 2,
      line_total: 150000,
    },
  ],
  history: [
    {
      from_status: "pending_payment",
      to_status: "pending_payment",
      source: "buyer",
      actor: "budi@contoh.id",
      note: "Pesanan dibuat",
      created_at: "2026-12-10T02:00:00Z",
    },
  ],
  ledger: [],
};

export const COURIER: OrderCourier = {
  status: "pending",
  courier_code: "jne",
  service_code: "reg",
  cost: 18500,
  tracking_url: "https://track.biteship.com/1",
  failure: null,
  mode: "live",
};

/** A paid order the seller can book a courier for; the buyer paid Rp 15.000 shipping. */
export const BOOKABLE: Order = {
  ...ORDER,
  status: "paid",
  can_book: true,
  shipment: { courier: "JNE", service: "Reguler", tracking_number: null },
};

/** A COD order of Rp 168.500 waiting for the seller; its buyer completed 3 and refused 1. */
export const COD_ORDER: Order = {
  ...ORDER,
  status: "awaiting_confirmation",
  total: 168500,
  payment_method: "cod",
  payment: { method: "cod", expires_at: "2026-12-11T02:00:00Z", paid_at: null },
  buyer: { email: "budi@contoh.id", name: "Budi Santoso", phone: "+6281234567890" },
  buyer_history: { completed: 3, refused: 1 },
};

export const ORDER_RATES: OrderRates = {
  rates: [
    {
      courier_code: "sicepat",
      courier: "SiCepat",
      service_code: "reg",
      service: "Reguler",
      cost: 15000,
      etd_days: "2-3",
      cod: false,
    },
    {
      courier_code: "jne",
      courier: "JNE",
      service_code: "reg",
      service: "Reguler",
      cost: 17000,
      etd_days: "1-2",
      cod: true,
    },
  ],
  chosen: { courier_code: "jne", service_code: "reg" },
  pickup: {
    name: "Gudang Toko",
    phone: "081234567890",
    address: "Jl. Gudang 5, Makassar",
    postal_code: "90231",
  },
};
