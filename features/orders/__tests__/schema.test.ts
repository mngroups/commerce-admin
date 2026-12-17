import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { BOOKABLE, COD_ORDER, COURIER, ORDER, ORDER_RATES } from "@/test-utils/fixtures/order";
import {
  availableActions,
  formatAddress,
  orderListItemSchema,
  orderRatesSchema,
  orderSchema,
} from "../schema";

describe("order schemas mirror the API", () => {
  it("list item", () => {
    expect(Object.keys(orderListItemSchema.shape).sort()).toEqual(
      contractKeys("/v1/orders", "get", "items")
    );
  });
  it("detail", () => {
    expect(Object.keys(orderSchema.shape).sort()).toEqual(contractKeys("/v1/orders/{id}", "get"));
    expect(orderSchema.parse(ORDER)).toEqual(ORDER);
  });
  it("courier prices", () => {
    expect(Object.keys(orderRatesSchema.shape).sort()).toEqual(
      contractKeys("/v1/orders/{id}/courier/rates", "get")
    );
    expect(orderRatesSchema.parse(ORDER_RATES)).toEqual(ORDER_RATES);
  });
  it("reads an order from an API without couriers", () => {
    const { courier, can_book, ...older } = ORDER;
    expect(orderSchema.parse(older)).toEqual({ ...older, courier, can_book });
  });
  it("reads an order from an API without COD", () => {
    const { payment_method, buyer_history, ...older } = ORDER;
    expect(orderSchema.parse(older)).toMatchObject({ payment_method: "", buyer_history: null });
  });
});

describe("availableActions", () => {
  const at = (
    status: (typeof ORDER)["status"],
    type: (typeof ORDER)["channel"]["type"] = "own_store"
  ) => availableActions({ ...ORDER, status, channel: { ...ORDER.channel, type } });

  it.each([
    ["pending_payment", ["confirm", "cancel"]],
    ["expired", ["confirm"]],
    ["paid", ["ship", "cancel"]],
    ["processing", ["ship", "cancel"]],
    ["shipped", ["complete"]],
    ["completed", []],
    ["cancelled", []],
    ["refunded", []],
  ] as const)("direct channel, %s → %j", (status, expected) => {
    expect(at(status)).toEqual(expected);
    expect(at(status, "mall")).toEqual(expected);
  });

  it.each([
    ["pending_payment", []],
    ["paid", ["ship"]],
    ["processing", ["ship"]],
    ["shipped", []],
  ] as const)("marketplace channel, %s → %j", (status, expected) => {
    expect(at(status, "shopee")).toEqual(expected);
  });
});

describe("availableActions for a Xendit order", () => {
  const xendit = (status: (typeof ORDER)["status"]) =>
    availableActions({ ...ORDER, status, payment: { ...ORDER.payment, method: "xendit" } });

  it("pending order offers check and cancel, not confirm", () => {
    expect(xendit("pending_payment")).toEqual(["check", "cancel"]);
    expect(xendit("expired")).toEqual(["check"]);
    expect(xendit("paid")).toEqual(["ship", "cancel"]);
  });

  it("manual pending order still offers confirm", () => {
    expect(availableActions(ORDER)).toEqual(["confirm", "cancel"]);
  });
});

describe("availableActions with couriers", () => {
  const withCourier = (
    status: (typeof ORDER)["status"],
    courier: (typeof COURIER)["status"] | null,
    can_book = false
  ) =>
    availableActions({
      ...BOOKABLE,
      status,
      can_book,
      courier: courier && { ...COURIER, status: courier },
    });

  it.each([
    ["paid", null, true, ["book", "ship", "cancel"]],
    ["processing", "failed", true, ["book", "ship", "cancel"]],
    ["processing", "failed", false, ["ship", "cancel"]],
    ["paid", "booking", false, ["link_courier", "cancel_courier"]],
    ["processing", "pending", false, ["cancel_courier", "check_courier", "cancel"]],
    ["shipped", "in_transit", false, ["check_courier", "complete"]],
    ["shipped", "failed", false, ["complete"]],
    ["shipped", null, false, ["complete"]],
    ["returning", "returning", false, ["received"]],
    ["returned", "returned", false, ["refund"]],
    ["completed", "delivered", false, []],
  ] as const)("%s, courier %s, can book %s → %j", (status, courier, can, expected) => {
    expect(withCourier(status, courier, can)).toEqual(expected);
  });
});

describe("formatAddress", () => {
  it("lists the known parts in order and skips missing ones", () => {
    expect(formatAddress(ORDER.address)).toEqual([
      "Budi Santoso",
      "0812****7890",
      "Jl. Mawar 1",
      "Tebet, Jakarta Selatan",
      "DKI Jakarta 12810",
    ]);
    expect(formatAddress({ recipient: "A", city: "Bogor", line2: 5 })).toEqual(["A", "Bogor"]);
    expect(formatAddress({})).toEqual([]);
  });
});

describe("availableActions for a COD order", () => {
  const cod = (
    status: (typeof ORDER)["status"],
    courier: (typeof COURIER)["status"] | null = null
  ) =>
    availableActions({
      ...COD_ORDER,
      status,
      can_book: status === "processing" && !courier,
      courier: courier && { ...COURIER, status: courier },
    });

  it.each([
    ["awaiting_confirmation", null, ["accept", "reject"]],
    ["processing", null, ["book", "cancel"]],
    ["processing", "pending", ["cancel_courier", "check_courier", "cancel"]],
    ["shipped", "in_transit", ["check_courier"]],
    ["shipped", null, []],
    ["returning", "returning", ["received"]],
    ["returned", "returned", []],
    ["completed", "delivered", []],
    ["cancelled", null, []],
  ] as const)(
    "offers the right actions for a COD order in %s (courier %s)",
    (status, courier, expected) => {
      expect(cod(status, courier)).toEqual(expected);
    }
  );
});
