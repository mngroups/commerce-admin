import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { ORDER } from "@/test-utils/fixtures/order";
import { availableActions, formatAddress, orderListItemSchema, orderSchema } from "../schema";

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
