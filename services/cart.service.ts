import prisma from "@/lib/prisma";
import { AddToCartInput, UpdateCartItemInput } from "@/validations/cart.schema";

export class CartService {
  
  async getOrCreateCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
      });
    }

    return cart;
  }

  async getCart(userId: string) {
    
    const cart = await this.getOrCreateCart(userId);

    
    const fullCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                originalPrice: true,
                stockQuantity: true,
                images: true,
                brand: true,
                isActive: true,
              },
            },
          },
          orderBy: { id: "asc" },
        },
      },
    });

    if (!fullCart) {
      throw new Error("CART_NOT_FOUND");
    }

    
    let totalItems = 0;
    let totalPrice = 0;

    const formattedItems = fullCart.items.map((item) => {
      const priceNum = Number(item.product.price);
      const originalPriceNum = item.product.originalPrice ? Number(item.product.originalPrice) : null;
      const subtotal = priceNum * item.quantity; 

      totalItems += item.quantity;  
      totalPrice += subtotal;       

      return {
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        product: {
          ...item.product,
          price: priceNum,
          originalPrice: originalPriceNum,
        },
        subtotal,
      };
    });

    return {
      cartId: fullCart.id,
      userId: fullCart.userId,
      items: formattedItems,
      totalItems,
      totalPrice,
      updatedAt: fullCart.updatedAt,
    };
  }


  async addToCart(input: AddToCartInput) {
    const { userId, productId, quantity } = input;

    // Bước 1: Kiểm tra sản phẩm có tồn tại và còn kinh doanh không
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || !product.isActive) {
      throw new Error("PRODUCT_NOT_AVAILABLE");
    }

    if (product.stockQuantity < quantity) {
      throw new Error("OUT_OF_STOCK");
    }

    const cart = await this.getOrCreateCart(userId);

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (existingItem) {

      const newQuantity = existingItem.quantity + quantity;


      if (newQuantity > product.stockQuantity) {
        throw new Error("EXCEEDS_STOCK");
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {

      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
        },
      });
    }

    return await this.getCart(userId);
  }

  async updateItemQuantity(itemId: string, input: UpdateCartItemInput) {
    const { userId, quantity } = input;

    const cart = await this.getOrCreateCart(userId);

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { product: true },
    });

    if (!item || item.cartId !== cart.id) {
      throw new Error("ITEM_NOT_FOUND");
    }

    if (quantity > item.product.stockQuantity) {
      throw new Error("EXCEEDS_STOCK");
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return await this.getCart(userId);
  }

    // 5. Xóa 1 món hàng khỏi giỏ
  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.cartId !== cart.id) {
      throw new Error("ITEM_NOT_FOUND");
    }

    await prisma.cartItem.delete({
      where: { id: itemId },
    });

    return await this.getCart(userId);
  }

  // 6. Xóa trắng toàn bộ giỏ hàng
  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return await this.getCart(userId);
  }
}



export const cartService = new CartService();
