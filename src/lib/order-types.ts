// Client-safe order types.
export type PaymentMethod = "visa" | "mastercard" | "paypal";

export type Order = {
  id: string;
  reference: string; // e.g. MV-7K3Q9A
  showcaseId: string;
  showcaseTitle: string;
  showcaseImage: string;
  sellerEmail: string;
  sellerName: string;
  buyerEmail: string;
  buyerName: string;
  price: number;
  fee: number;
  sellerReceives: number;
  method: PaymentMethod;
  cardLast4: string | null;
  createdAt: string;
};
