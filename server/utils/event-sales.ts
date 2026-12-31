/**
 * Who bought tickets, read from Square. Any file in server/ can use these without importing them.
 * Customer names and emails are only passed along to the page. Never save or log them.
 */

type ChangesAnswer = { changes?: StockChange[]; cursor?: string };

/**
 * Gets the stock history of these tickets: every sale and return. Quicker than orders, which can't be asked for by item.
 * 500: The most tickets Square takes in one request.
 * 1000: The most changes it sends back in one answer.
 * ADJUSTMENT: Sales, returns and added seats. Leaves out counts someone typed in.
 */
export async function getStockChanges(storeId: number, ticketIds: string[]) {
  const changes: StockChange[] = [];
  for (let start = 0; start < ticketIds.length; start += 500) {
    let cursor: string | undefined;
    do {
      const answer: ChangesAnswer = await callSquare<ChangesAnswer>(
        storeId,
        "/v2/inventory/changes/batch-retrieve",
        {
          method: "POST",
          body: {
            catalog_object_ids: ticketIds.slice(start, start + 500),
            types: ["ADJUSTMENT"],
            limit: 1000,
            cursor,
          },
        },
      );
      changes.push(...(answer.changes ?? []));
      cursor = answer.cursor;
    } while (cursor);
  }
  return changes;
}

type Payment = { customer_id?: string; buyer_email_address?: string };
type Customer = {
  given_name?: string;
  family_name?: string;
  company_name?: string;
  email_address?: string;
};

/**
 * Lists who has tickets, from the stock history of one event. Sorted by name, with the ones Square has no name for last.
 * tickets: How many that order still has, after refunds.
 * payment: Orders from a payment link don't say who the customer is, but the payment usually does.
 * name, email: Null when Square doesn't have them, such as a sale at the register.
 */
export async function getBuyers(storeId: number, changes: StockChange[]) {
  const orders = await getOrders(storeId, changes);
  const tickets = countByOrder(changes, orders);
  const sales = await inBatches(
    orders.filter(({ id }) => tickets.has(id)),
    10,
    (batch) => Promise.all(batch.map((order) => findCustomer(storeId, order))),
  );
  const customers = await getCustomers(
    storeId,
    sales.flatMap(({ customerId }) => customerId ?? []),
  );
  return sales
    .map(({ order, customerId, email }) => {
      const customer = customers.get(customerId ?? "");
      const name = [customer?.given_name, customer?.family_name]
        .filter(Boolean)
        .join(" ");
      return {
        orderId: order.id,
        name: name || customer?.company_name || null,
        email: customer?.email_address ?? email ?? null,
        tickets: tickets.get(order.id) ?? 0,
        boughtAt: order.created_at ?? null,
      };
    })
    .sort((a, b) =>
      a.name && b.name
        ? a.name.localeCompare(b.name)
        : Number(!a.name) - Number(!b.name),
    );
}

/**
 * Goes through a long list a few at a time, because Square limits how much one request can ask for.
 */
async function inBatches<Item, Result>(
  items: Item[],
  size: number,
  read: (batch: Item[]) => Promise<Result[]>,
) {
  const results: Result[] = [];
  for (let start = 0; start < items.length; start += size) {
    results.push(...(await read(items.slice(start, start + size))));
  }
  return results;
}

/**
 * Gets every order in the stock history, refunds included. 100 is the most Square takes in one request.
 */
function getOrders(storeId: number, changes: StockChange[]) {
  const ids = new Set(
    changes.flatMap(({ adjustment }) => adjustment?.transaction_id ?? []),
  );
  return inBatches([...ids], 100, async (order_ids) => {
    const answer = await callSquare<{ orders?: SquareOrder[] }>(
      storeId,
      "/v2/orders/batch-retrieve",
      { method: "POST", body: { order_ids } },
    );
    return answer.orders ?? [];
  });
}

/**
 * Finds an order's customer ID. Looks at the order first, and only asks for the payment if it isn't there.
 * catch: One payment Square doesn't have leaves that person without a name, instead of breaking the whole page. Any other
 *   problem is passed on, so the page keeps the names it already has.
 */
async function findCustomer(storeId: number, order: SquareOrder) {
  const tender = order.tenders?.[0];
  const customerId = order.customer_id ?? tender?.customer_id;
  if (customerId || !tender) return { order, customerId };
  const answer = await callSquare<{ payment?: Payment }>(
    storeId,
    `/v2/payments/${tender.payment_id ?? tender.id}`,
  ).catch((problem: { data?: { notFound?: boolean } }) => {
    if (problem.data?.notFound) return null;
    throw problem;
  });
  return {
    order,
    customerId: answer?.payment?.customer_id,
    email: answer?.payment?.buyer_email_address,
  };
}

/**
 * Gets customers by their Square ID. 100 is the most Square takes in one request.
 */
async function getCustomers(storeId: number, ids: string[]) {
  const found = await inBatches([...new Set(ids)], 100, async (customer_ids) => {
    const answer = await callSquare<{
      responses?: Record<string, { customer?: Customer }>;
    }>(storeId, "/v2/customers/bulk-retrieve", {
      method: "POST",
      body: { customer_ids },
    });
    return Object.entries(answer.responses ?? {});
  });
  return new Map(found.map(([id, { customer }]) => [id, customer]));
}
