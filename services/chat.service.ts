import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  HandoverInput,
  LogBehaviorInput,
  SendMessageInput,
  SupportActionInput,
} from "@/validations/chat.schema";

interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  stockQuantity: number;
  brand: string;
  warrantyMonths: number;
  isFeatured: boolean;
  category: { name: string; slug: string };
  specifications: { specKey: string; specValue: string }[];
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}

// Bỏ dấu tiếng Việt để so khớp từ khóa linh hoạt (VD: "dien thoai" khớp "Điện thoại")
function normalizeText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export class ChatService {
  // Kiểm tra quyền ADMIN hoặc SUPPORT
  private async assertSupportRole(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user || (user.role !== "ADMIN" && user.role !== "SUPPORT")) {
      throw new Error("FORBIDDEN");
    }

    return user;
  }

  // Lấy danh sách sản phẩm thật từ PostgreSQL làm ngữ cảnh cho AI
  private async getCatalogContext(): Promise<CatalogProduct[]> {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: { select: { name: true, slug: true } },
        specifications: { select: { specKey: true, specValue: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    });

    return products.map((p) => ({
      ...p,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
    }));
  }

  // Gọi Google Gemini API (nếu có GEMINI_API_KEY trong .env)
  private async callGeminiAi(
    userMessage: string,
    history: { sender: string; content: string }[],
    products: CatalogProduct[],
    recentBehaviors: string[]
  ): Promise<string | null> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;

    const catalogText = products
      .map((p) => {
        const specsText = p.specifications
          .slice(0, 4)
          .map((s) => `${s.specKey}: ${s.specValue}`)
          .join(", ");
        return `- ${p.name} | Danh mục: ${p.category.name} | Hãng: ${p.brand} | Giá: ${formatVnd(p.price)} | Tồn kho: ${p.stockQuantity} | Bảo hành: ${p.warrantyMonths} tháng | Thông số: ${specsText} | Link: /products/${p.slug}`;
      })
      .join("\n");

    const behaviorText =
      recentBehaviors.length > 0
        ? `Hành vi gần đây của khách: ${recentBehaviors.join("; ")}`
        : "Khách mới ghé thăm.";

    const systemPrompt = `Bạn là Trợ lý AI bán hàng thân thiện, hiểu biết sâu về phần cứng công nghệ của cửa hàng ElectroStore.
Quy tắc bắt buộc:
1. Chỉ tư vấn dựa trên danh sách sản phẩm CÓ THẬT của cửa hàng dưới đây, tuyệt đối không bịa ra sản phẩm hoặc giá không có.
2. Khi gợi ý sản phẩm, hãy đính kèm đường link dạng markdown: [Tên sản phẩm](/products/slug) để khách bấm xem trực tiếp.
3. Chính sách cửa hàng: Bảo hành chính hãng 12-24 tháng, 1 đổi 1 trong 30 ngày nếu lỗi NSX, miễn phí vận chuyển toàn quốc, hỗ trợ thanh toán COD và chuyển khoản QR Code (VietQR MB Bank).
4. Trả lời ngắn gọn, súc tích, dễ đọc bằng tiếng Việt.

DANH SÁCH SẢN PHẨM HIỆN CÓ TRONG KHO:
${catalogText}

${behaviorText}`;

    // Chuẩn hóa lịch sử hội thoại theo cặp luân phiên user -> model chuẩn Gemini
    const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
    for (const msg of history.slice(-6)) {
      const role = msg.sender === "USER" ? "user" : "model";
      if (contents.length === 0 && role === "model") continue;
      const prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text += `\n${msg.content}`;
      } else {
        contents.push({ role, parts: [{ text: msg.content }] });
      }
    }

    const lastMsg = contents[contents.length - 1];
    if (lastMsg && lastMsg.role === "user") {
      lastMsg.parts[0].text += `\n${userMessage}`;
    } else {
      contents.push({ role: "user", parts: [{ text: userMessage }] });
    }

    const modelConfigs: Array<{
      name: string;
      timeoutMs: number;
      thinkingLevel?: "low";
    }> = [
      { name: "gemini-3.8-flash", timeoutMs: 8000, thinkingLevel: "low" },
      { name: "gemini-4-hydrogen", timeoutMs: 8000, thinkingLevel: "low" },
      { name: "gemini-3.5-flash-lite", timeoutMs: 7000 },
      { name: "gemini-3.6-flash", timeoutMs: 6000, thinkingLevel: "low" },
    ];
    const deadlineAt = Date.now() + 26000;

    for (const modelCfg of modelConfigs) {
      const remainingMs = deadlineAt - Date.now();
      if (remainingMs < 2500) return null;

      const startedAt = Date.now();
      const generationConfig: Record<string, unknown> = {
        temperature: 0.5,
        maxOutputTokens: 2048,
      };
      if (modelCfg.thinkingLevel) {
        generationConfig.thinkingConfig = {
          thinkingLevel: modelCfg.thinkingLevel,
        };
      }

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelCfg.name}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal: AbortSignal.timeout(Math.min(modelCfg.timeoutMs, remainingMs)),
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemPrompt }],
              },
              contents,
              generationConfig,
            }),
          }
        );

        const elapsedMs = Date.now() - startedAt;

        if (response.ok) {
          const data = await response.json();
          const parts: Array<{ text?: string; thought?: boolean }> =
            data?.candidates?.[0]?.content?.parts ?? [];
          const reply = parts
            .filter((part) => !part.thought && typeof part.text === "string")
            .map((part) => part.text)
            .join("")
            .trim();

          if (reply) {
            console.log(
              `✅ Gemini AI (${modelCfg.name}) đã trả lời thành công trong ${elapsedMs}ms!`
            );
            return reply;
          }
          console.warn(
            `Gemini (${modelCfg.name}) trả về rỗng sau ${elapsedMs}ms:`,
            JSON.stringify(data)
          );
          continue;
        }

        const errText = await response.text().catch(() => "");
        console.warn(
          `Gemini (${modelCfg.name}) HTTP ${response.status} (${elapsedMs}ms):`,
          errText
        );
      } catch (err) {
        const elapsedMs = Date.now() - startedAt;
        console.warn(`Lỗi kết nối Gemini (${modelCfg.name}) sau ${elapsedMs}ms:`, err);
      }
    }

    return null;
  }

  // Bộ tư vấn thông minh đọc DB thật (dự phòng khi chưa cấu hình GEMINI_API_KEY)
  private buildSmartLocalReply(
    userMessage: string,
    products: CatalogProduct[],
    recentBehaviors: string[]
  ): string {
    const norm = normalizeText(userMessage);

    // 1. Chào hỏi
    if (
      /^(xin chao|chao|hello|hi|alo|shop oi|ad oi)\b/.test(norm) &&
      norm.length < 30
    ) {
      const featured = products.filter((p) => p.isFeatured).slice(0, 3);
      const list = featured
        .map((p) => `• [${p.name}](/products/${p.slug}) — **${formatVnd(p.price)}**`)
        .join("\n");

      return `Chào bạn! Mình là **Trợ lý AI của ElectroStore** 🤖.\n\nBạn đang tìm Laptop, Điện thoại, Tai nghe hay Bàn phím cơ trong tầm giá nào để mình tư vấn chuẩn nhất ạ?\n\nMột số sản phẩm đang hot tại shop:\n${list}`;
    }

    // 2. Hỏi về chính sách bảo hành / thanh toán / giao hàng
    if (
      /(bao hanh|doi tra|giao hang|ship|thanh toan|vietqr|qr|cod|chuyen khoan)/.test(norm)
    ) {
      return `Thông tin chính sách tại **ElectroStore**:\n• **Bảo hành:** Chính hãng **12–24 tháng**, hỗ trợ **1 đổi 1 trong 30 ngày** nếu có lỗi từ nhà sản xuất.\n• **Vận chuyển:** **Miễn phí giao hàng toàn quốc**, giao nhanh 2h trong nội thành.\n• **Thanh toán:** Hỗ trợ trả tiền mặt khi nhận hàng (**COD**) hoặc **Quét mã VietQR (MB Bank)** cực tiện lợi.`;
    }

    // 3. Phân tích ngân sách (VD: "dưới 30 triệu", "tầm 20tr", "duoi 10 trieu")
    let maxBudget: number | null = null;
    let minBudget: number | null = null;
    const budgetMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr|cu)\b/);
    if (budgetMatch) {
      const millions = parseFloat(budgetMatch[1].replace(",", "."));
      const vnd = millions * 1_000_000;
      if (/(tren|tu)\s*\d/.test(norm)) {
        minBudget = vnd;
      } else {
        maxBudget = vnd * 1.05; // Nới nhẹ 5% để không sót máy sát giá
      }
    }

    // 4. Chấm điểm sản phẩm phù hợp với từ khóa của khách
    const keywords = norm.split(/\s+/).filter((w) => w.length >= 2);
    const scored = products
      .filter((p) => {
        if (maxBudget !== null && p.price > maxBudget) return false;
        if (minBudget !== null && p.price < minBudget) return false;
        return true;
      })
      .map((p) => {
        const haystack = normalizeText(
          `${p.name} ${p.brand} ${p.category.name} ${p.description} ${p.specifications
            .map((s) => `${s.specKey} ${s.specValue}`)
            .join(" ")}`
        );

        let score = 0;
        for (const kw of keywords) {
          if (haystack.includes(kw)) score += 2;
        }
        if (norm.includes("gaming") && haystack.includes("gaming")) score += 5;
        if (norm.includes("van phong") && (haystack.includes("macbook") || haystack.includes("mong nhe"))) {
          score += 4;
        }
        if (norm.includes("re") && p.price < 10_000_000) score += 3;
        if (p.stockQuantity > 0) score += 1;

        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

    const matched = scored.filter((s) => s.score > 1).slice(0, 3).map((s) => s.product);

    // 4b. Nếu khách yêu cầu so sánh và tìm được từ 2 sản phẩm trở lên -> So sánh chi tiết
    const isCompareQuery = /(so sanh|\bvs\b|khac nhau|nen chon|hay la)/.test(norm);
    if (isCompareQuery && matched.length >= 2) {
      const [p1, p2] = matched;
      const diff = Math.abs(p1.price - p2.price);
      const cheaper = p1.price <= p2.price ? p1 : p2;
      const priceSummary =
        diff > 0
          ? `**${cheaper.name}** đang có giá tiết kiệm hơn **${formatVnd(diff)}**.`
          : "Hai mẫu đang có mức giá ngang nhau.";

      const formatSpecs = (p: CatalogProduct) =>
        p.specifications.map((s) => `  - ${s.specKey}: ${s.specValue}`).join("\n");

      return `So sánh nhanh giữa **${p1.name}** và **${p2.name}**:\n\n1. [${p1.name}](/products/${p1.slug}) (${p1.brand})\n  - Giá bán: **${formatVnd(p1.price)}** (Còn ${p1.stockQuantity} máy • BH ${p1.warrantyMonths} tháng)\n${formatSpecs(p1)}\n\n2. [${p2.name}](/products/${p2.slug}) (${p2.brand})\n  - Giá bán: **${formatVnd(p2.price)}** (Còn ${p2.stockQuantity} máy • BH ${p2.warrantyMonths} tháng)\n${formatSpecs(p2)}\n\n**Nhận xét nhanh:** ${priceSummary} Bạn có thể bấm vào từng tên sản phẩm để xem chi tiết hoặc nhắn thêm tiêu chí (chơi game, chụp ảnh, pin, ngân sách...) để mình tư vấn sát hơn nhé!`;
    }

    if (matched.length > 0) {
      const itemsText = matched
        .map((p) => {
          const topSpecs = p.specifications
            .slice(0, 2)
            .map((s) => s.specValue)
            .join(" • ");
          const stockText = p.stockQuantity > 0 ? `Còn ${p.stockQuantity} máy` : "Tạm hết hàng";
          return `• [${p.name}](/products/${p.slug})\n  Giá: **${formatVnd(p.price)}** (${stockText} • BH ${p.warrantyMonths} tháng)\n  Cấu hình: ${topSpecs}`;
        })
        .join("\n\n");

      return `Dựa trên nhu cầu của bạn, mình gợi ý các mẫu phù hợp nhất đang có sẵn:\n\n${itemsText}\n\nBạn có thể bấm trực tiếp vào tên sản phẩm để xem chi tiết thông số, hoặc bấm **"Gặp nhân viên"** nếu cần tư vấn chuyên sâu hơn nhé!`;
    }

    // 5. Nếu có hành vi xem sản phẩm gần đây nhưng câu hỏi chung chung
    if (recentBehaviors.length > 0) {
      return `Mình thấy bạn vừa quan tâm đến: **${recentBehaviors[0]}**.\n\nHiện kho ElectroStore đang có sẵn các dòng Laptop, Điện thoại, Tai nghe và Bàn phím cơ chính hãng. Bạn muốn mình so sánh cấu hình hay tìm máy trong tầm giá bao nhiêu triệu ạ?`;
    }

    // 6. Không khớp rõ từ khóa -> Gợi ý sản phẩm nổi bật + hướng dẫn hỏi
    const topProducts = products.slice(0, 3);
    const topText = topProducts
      .map((p) => `• [${p.name}](/products/${p.slug}) — **${formatVnd(p.price)}**`)
      .join("\n");

    return `Mình chưa nắm rõ mẫu máy bạn cần tìm. Bạn có thể hỏi mình theo gợi ý như:\n- *"Tư vấn laptop gaming dưới 40 triệu"*\n- *"Điện thoại Samsung hoặc iPhone chụp ảnh đẹp"*\n- *"Chính sách bảo hành & thanh toán VietQR"*\n\nHoặc xem nhanh các mẫu bán chạy:\n${topText}`;
  }

  // 1. Lấy hoặc tạo mới phiên trò chuyện cho khách
  async getOrCreateSession(sessionId?: string, userId?: string) {
    if (sessionId) {
      const existing = await prisma.chatSession.findUnique({
        where: { id: sessionId },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
        },
      });

      if (existing) {
        // Nếu khách vừa đăng nhập mà phiên cũ chưa gắn userId thì gắn vào luôn
        if (userId && !existing.userId) {
          return await prisma.chatSession.update({
            where: { id: existing.id },
            data: { userId },
            include: { messages: { orderBy: { createdAt: "asc" } } },
          });
        }
        return existing;
      }
    }

    // Nếu user đã đăng nhập, kiểm tra xem có phiên chat đang mở gần nhất không
    if (userId) {
      const activeSession = await prisma.chatSession.findFirst({
        where: {
          userId,
          status: { not: "CLOSED" },
        },
        orderBy: { updatedAt: "desc" },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
        },
      });

      if (activeSession) return activeSession;
    }

    // Tạo phiên mới kèm lời chào mở đầu của AI
    return await prisma.chatSession.create({
      data: {
        userId: userId || null,
        status: "BOT_ACTIVE",
        messages: {
          create: {
            sender: "AI",
            content:
              "Xin chào! Mình là **Trợ lý AI của ElectroStore** 🤖. Bạn cần tư vấn Laptop, Điện thoại, Tai nghe hay Bàn phím cơ tầm giá nào để mình gợi ý chuẩn nhất ạ?",
          },
        },
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  // 2. Khách hàng gửi tin nhắn & nhận phản hồi AI (nếu BOT_ACTIVE)
  async sendMessage(input: SendMessageInput) {
    const { sessionId, userId, content } = input;

    let session = await this.getOrCreateSession(sessionId, userId);

    // Nếu phiên trước đó đã đóng, mở lại phiên mới ở chế độ BOT_ACTIVE
    if (session.status === "CLOSED") {
      session = await this.getOrCreateSession(undefined, userId);
    }

    // Lưu tin nhắn của Khách hàng
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "USER",
        content,
      },
    });

    // Nếu AI đang trực (`BOT_ACTIVE`) -> Sinh câu trả lời từ Gemini hoặc Smart Local Advisor
    if (session.status === "BOT_ACTIVE") {
      const products = await this.getCatalogContext();

      // Lấy hành vi gần đây nếu có userId
      let recentBehaviors: string[] = [];
      if (userId || session.userId) {
        const logs = await prisma.customerBehaviorLog.findMany({
          where: { userId: userId || session.userId || undefined },
          orderBy: { createdAt: "desc" },
          take: 5,
        });
        recentBehaviors = logs
          .map((l) => {
            const details = l.details as Record<string, unknown> | null;
            return details?.productName
              ? String(details.productName)
              : details?.keyword
              ? `Tìm "${String(details.keyword)}"`
              : l.action;
          })
          .filter(Boolean);
      }

      const geminiReply = await this.callGeminiAi(
        content,
        session.messages,
        products,
        recentBehaviors
      );

      const finalReply =
        geminiReply || this.buildSmartLocalReply(content, products, recentBehaviors);

      await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          sender: "AI",
          content: finalReply,
        },
      });
    }

    // Trả về toàn bộ phiên chat cập nhật mới nhất
    return await prisma.chatSession.findUnique({
      where: { id: session.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  // 3. Khách hàng yêu cầu gặp Nhân viên CSKH thật
  async requestHandover(input: HandoverInput) {
    const { sessionId, userId } = input;

    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new Error("SESSION_NOT_FOUND");
    }

    if (session.status === "HANDOVER_PENDING" || session.status === "SUPPORT_ACTIVE") {
      return await prisma.chatSession.findUnique({
        where: { id: session.id },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    }

    return await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        userId: userId || session.userId,
        status: "HANDOVER_PENDING",
        messages: {
          create: {
            sender: "AI",
            content:
              "🔔 Yêu cầu của bạn đã được chuyển tới **Nhân viên CSKH**. Bạn vui lòng chờ trong giây lát, nhân viên sẽ trực tiếp phản hồi tại đây ạ!",
          },
        },
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  // 4. Nhân viên CSKH / Admin lấy danh sách toàn bộ phiên trò chuyện
  async getAdminSessions(supportUserId: string) {
    await this.assertSupportRole(supportUserId);

    return await prisma.chatSession.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  // 5. Nhân viên CSKH / Admin trả lời khách hoặc đổi trạng thái phiên
  async handleSupportAction(input: SupportActionInput) {
    const { supportUserId, sessionId, action, content } = input;
    const supportUser = await this.assertSupportRole(supportUserId);

    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new Error("SESSION_NOT_FOUND");
    }

    if (action === "REPLY") {
      if (!content || !content.trim()) {
        throw new Error("EMPTY_REPLY");
      }

      return await prisma.chatSession.update({
        where: { id: session.id },
        data: {
          status: "SUPPORT_ACTIVE",
          assignedSupportId: supportUser.id,
          messages: {
            create: {
              sender: "SUPPORT_AGENT",
              content: content.trim(),
            },
          },
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          messages: { orderBy: { createdAt: "asc" } },
        },
      });
    }

    if (action === "RETURN_TO_BOT") {
      return await prisma.chatSession.update({
        where: { id: session.id },
        data: {
          status: "BOT_ACTIVE",
          assignedSupportId: null,
          messages: {
            create: {
              sender: "AI",
              content: "Trợ lý AI đã tiếp nhận lại cuộc trò chuyện để tiếp tục hỗ trợ bạn!",
            },
          },
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          messages: { orderBy: { createdAt: "asc" } },
        },
      });
    }

    // action === "CLOSE"
    return await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        status: "CLOSED",
        messages: {
          create: {
            sender: "SUPPORT_AGENT",
            content: "Phiên hỗ trợ đã kết thúc. Cảm ơn bạn đã liên hệ ElectroStore!",
          },
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  // 6. Ghi nhận hành vi khách hàng vào bảng nhat_ky_khach_hang
  async logBehavior(input: LogBehaviorInput) {
    return await prisma.customerBehaviorLog.create({
      data: {
        userId: input.userId || null,
        action: input.action,
        details: (input.details as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      },
    });
  }
}

export const chatService = new ChatService();
