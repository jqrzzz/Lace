import { afterEach, describe, expect, it, vi } from "vitest";

const veil = {
  productId: "grace-veil", name: "Grace Veil", color: "Ivory", slug: "grace-veil",
  gradient: "", price: 49, stock: 3,
};

async function cart() {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
  const { useCart } = await import("./cart");
  useCart.getState().clearCart();
  return useCart.getState;
}

afterEach(() => vi.unstubAllGlobals());

describe("color and quantity limits in the bag", () => {
  it("merges a quick order into one line and enforces the same limit in the drawer", async () => {
    const state = await cart();
    state().addItem(veil, 2);
    state().addItem(veil);
    state().addItem(veil);
    state().updateQuantity(veil.productId, veil.color, 4);
    expect(state().items).toEqual([{ ...veil, quantity: 3 }]);
    state().addItem({ ...veil, color: "Pearl" });
    expect(state().totalItems()).toBe(4);
    state().updateQuantity(veil.productId, veil.color, 0);
    expect(state().items[0].color).toBe("Pearl");
  });

  it("blocks unavailable colors and caps old bags without a stock snapshot", async () => {
    const state = await cart();
    state().addItem({ ...veil, stock: 0 });
    state().addItem(veil, 1.5);
    expect(state().totalItems()).toBe(0);
    state().addItem({ ...veil, stock: undefined }, 20);
    state().updateQuantity(veil.productId, veil.color, 21);
    expect(state().totalItems()).toBe(20);
  });
});
