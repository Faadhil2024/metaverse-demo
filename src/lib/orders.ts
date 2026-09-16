import { readCollection, writeCollection } from "@/lib/store";
import type { Order } from "@/lib/order-types";

export type { Order };

export async function listOrders() {
  const items = await readCollection<Order>("orders");
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listOrdersForSeller(sellerEmail: string) {
  const key = sellerEmail.toLowerCase();
  return (await listOrders()).filter((o) => o.sellerEmail.toLowerCase() === key);
}

export async function createOrder(input: Omit<Order, "id" | "reference" | "createdAt">) {
  const items = await readCollection<Order>("orders");
  const order: Order = {
    ...input,
    id: crypto.randomUUID(),
    reference: `MV-${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };
  await writeCollection("orders", [...items, order]);
  return order;
}
