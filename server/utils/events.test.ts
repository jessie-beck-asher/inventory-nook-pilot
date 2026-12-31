import { describe, expect, it } from "vitest";
import { countByOrder, countSold, splitEvents, toEvent, type SquareEvent } from "./events";

const change = (from_state: string, to_state: string, quantity: string) => ({
  adjustment: { catalog_object_id: "ticket", from_state, to_state, quantity },
});
const item = (id: string, start_at?: string, end_at?: string): SquareEvent => ({
  id,
  item_data: {
    name: "Club night",
    image_ids: ["picture-1", "picture-2"],
    event: { start_at, end_at, event_location_time_zone: "America/Chicago" },
    variations: [{ id: "ticket" }, { id: "ticket-with-book" }],
  },
});

describe("countSold", () => {
  it("adds up sales, and ignores seats being added", () => {
    const changes = [
      change("NONE", "IN_STOCK", "10"),
      change("IN_STOCK", "SOLD", "1"),
      change("IN_STOCK", "SOLD", "2"),
    ];
    expect(countSold(changes).get("ticket")).toBe(3);
  });

  it("takes returned tickets off", () => {
    const changes = [
      change("IN_STOCK", "SOLD", "2"),
      change("SOLD", "RETURNED_BY_CUSTOMER", "1"),
      change("RETURNED_BY_CUSTOMER", "IN_STOCK", "1"),
    ];
    expect(countSold(changes).get("ticket")).toBe(1);
  });
});

describe("toEvent", () => {
  it("adds up every kind of ticket", () => {
    const stock = new Map([["ticket", 4], ["ticket-with-book", 3]]);
    const sold = new Map([["ticket", 2], ["ticket-with-book", 1]]);
    expect(toEvent(item("a"), stock, sold, new Map())).toMatchObject({ sold: 3, left: 7, total: 10 });
  });

  it("uses the first picture, or none", () => {
    const pictures = new Map([["picture-1", "https://example.com/club.jpg"]]);
    expect(toEvent(item("a"), new Map(), new Map(), pictures).pictureUrl).toBe("https://example.com/club.jpg");
    expect(toEvent(item("a"), new Map(), new Map(), new Map()).pictureUrl).toBeNull();
  });

  it("knows full from not counted", () => {
    const full = toEvent(item("a"), new Map([["ticket", 0]]), new Map([["ticket", 8]]), new Map());
    expect(full).toMatchObject({ sold: 8, left: 0, total: 8 });
    const notCounted = toEvent(item("a"), new Map(), new Map([["ticket", 8]]), new Map());
    expect(notCounted).toMatchObject({ sold: 8, left: null, total: null });
  });
});

describe("splitEvents", () => {
  it("puts the soonest first, then the most recent past one first", () => {
    const events = [
      item("no-date"),
      item("later", "2027-03-01T00:00:00Z", "2027-03-01T02:00:00Z"),
      item("happening-now", "2027-01-31T23:00:00Z", "2027-02-01T01:00:00Z"),
      item("long-ago", "2026-11-01T00:00:00Z", "2026-11-01T02:00:00Z"),
      item("last-month", "2027-01-01T00:00:00Z"),
    ].map((event) => toEvent(event, new Map(), new Map(), new Map()));
    const { upcoming, past } = splitEvents(events, Date.parse("2027-02-01T00:00:00Z"));
    expect(upcoming.map(({ id }) => id)).toEqual(["happening-now", "later", "no-date"]);
    expect(past.map(({ id }) => id)).toEqual(["last-month", "long-ago"]);
  });
});

describe("countByOrder", () => {
  const sale = (from_state: string, to_state: string, quantity: string, transaction_id: string) => ({
    adjustment: { from_state, to_state, quantity, transaction_id },
  });

  it("counts each order's tickets", () => {
    const changes = [
      { adjustment: { from_state: "NONE", to_state: "IN_STOCK", quantity: "10" } },
      sale("IN_STOCK", "SOLD", "2", "ana"),
      sale("IN_STOCK", "SOLD", "1", "sam"),
    ];
    expect([...countByOrder(changes, [])]).toEqual([["ana", 2], ["sam", 1]]);
  });

  it("takes refunds off, whichever order Square files them under", () => {
    const changes = [
      sale("IN_STOCK", "SOLD", "2", "ana"),
      sale("SOLD", "RETURNED_BY_CUSTOMER", "1", "ana"),
      sale("IN_STOCK", "SOLD", "1", "sam"),
      sale("SOLD", "RETURNED_BY_CUSTOMER", "1", "sam-refund"),
      sale("RETURNED_BY_CUSTOMER", "IN_STOCK", "1", "sam-refund"),
    ];
    const orders = [{ id: "sam-refund", returns: [{ source_order_id: "sam" }] }];
    expect([...countByOrder(changes, orders)]).toEqual([["ana", 1]]);
  });
});
