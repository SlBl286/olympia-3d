import { Question, CNVData, OlympiaRoundType } from "@/features/questions/types";

export interface AIGenerateRequest {
  topic: string;
  format: "STANDARD" | "OLYMPIA";
  questionCount?: number;
  difficulty?: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu";
  apiKey?: string;
}

export interface AIGenerateResponse {
  success: boolean;
  format: "STANDARD" | "OLYMPIA";
  questions: Question[];
  cnvData?: CNVData;
  source: "DEEPSEEK_AI" | "SMART_FALLBACK";
  message?: string;
}

const DEFAULT_DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";

/**
 * Clean and parse JSON from AI response that might include Markdown code fences
 */
function cleanAndParseJSON<T>(text: string): T {
  let cleaned = text.trim();
  // Remove markdown code blocks if present
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }

  // Find first { or [ and last } or ]
  const firstBracket = cleaned.search(/[{\[]/);
  const lastBracket = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    cleaned = cleaned.slice(firstBracket, lastBracket + 1);
  }

  return JSON.parse(cleaned) as T;
}

/**
 * Call DeepSeek Chat Completions API
 */
async function callDeepSeekAPI(
  prompt: string,
  systemPrompt: string,
  userApiKey?: string
): Promise<string> {
  const apiKey =
    userApiKey?.trim() ||
    process.env.DEEPSEEK_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  const baseUrl = process.env.DEEPSEEK_BASE_URL || DEFAULT_DEEPSEEK_BASE_URL;
  const model = process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;

  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`DEEPSEEK_HTTP_${response.status}: ${errText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("EMPTY_AI_RESPONSE");
  }

  return content;
}

/**
 * Generate questions using DeepSeek API or smart local fallback
 */
export async function generateQuizQuestionsWithAI(
  req: AIGenerateRequest
): Promise<AIGenerateResponse> {
  const { topic, format, questionCount = 10, difficulty = "Trung bình", apiKey } = req;

  // Try calling real DeepSeek API
  try {
    if (format === "STANDARD") {
      const systemPrompt = `Bạn là chuyên gia khảo thí và soạn thảo đề thi trắc nghiệm thông minh cho nền tảng Quiz tương tự Quizizz / Kahoot.
Hãy tạo đề thi bằng Tiếng Việt theo chủ đề được yêu cầu.
Đầu ra BẮT BUỘC là 1 đối tượng JSON có cấu trúc chính xác sau:
{
  "questions": [
    {
      "prompt": "Nội dung câu hỏi rõ ràng, hấp dẫn",
      "category": "Tên phân loại ngắn gọn (VD: Khoa học, Lịch sử, Địa lý...)",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correctAnswer": "Phương án đúng (phải khớp chính xác 1 trong 4 phương án)",
      "timeLimit": 20,
      "points": 1000,
      "explanation": "Giải thích ngắn gọn súc tích vì sao đáp án này đúng"
    }
  ]
}
Chỉ trả về JSON thuần túy, không có văn bản giải thích nào khác ngoài JSON.`;

      const userPrompt = `Hãy tạo ${questionCount} câu hỏi trắc nghiệm chất lượng cao về chủ đề: "${topic}".
Độ khó: ${difficulty}.
Mỗi câu hỏi có đúng 4 phương án lựa chọn, 1 đáp án đúng và lời giải thích ngắn gọn, bổ ích.`;

      const aiRaw = await callDeepSeekAPI(userPrompt, systemPrompt, apiKey);
      const parsed = cleanAndParseJSON<{ questions: any[] }>(aiRaw);

      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        const questions: Question[] = parsed.questions.map((q, idx) => ({
          id: `ai-std-${Date.now()}-${idx}`,
          round: "STANDARD" as any,
          prompt: q.prompt,
          category: q.category || topic,
          options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
          correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
          timeLimit: q.timeLimit || 20,
          points: q.points || 1000,
          explanation: q.explanation || "",
        }));

        return {
          success: true,
          format: "STANDARD",
          questions,
          source: "DEEPSEEK_AI",
          message: `DeepSeek AI đã tạo thành công ${questions.length} câu hỏi theo chủ đề "${topic}".`,
        };
      }
    } else {
      // Format OLYMPIA
      const systemPrompt = `Bạn là ban cố vấn kỳ cựu của chương trình Đường Lên Đỉnh Olympia.
Hãy biên soạn một gói thi Olympia hoàn chỉnh bằng Tiếng Việt theo chủ đề được yêu cầu.
Đầu ra BẮT BUỘC là 1 đối tượng JSON có cấu trúc chính xác sau:
{
  "khoiDong": [
    {
      "prompt": "Câu hỏi Khởi động nhanh",
      "category": "Lĩnh vực",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 10,
      "points": 10,
      "explanation": "Giải thích"
    }
  ],
  "cnv": {
    "mainKeyword": "TỪ KHÓA CHƯỚNG NGẠI VẬT VIẾT HOA",
    "rows": [
      {
        "rowNumber": 1,
        "question": "Câu hỏi hàng ngang 1 dẫn tới từ khóa",
        "answer": "TỪ ĐÁP ÁN 1",
        "isRevealed": false
      },
      {
        "rowNumber": 2,
        "question": "Câu hỏi hàng ngang 2",
        "answer": "TỪ ĐÁP ÁN 2",
        "isRevealed": false
      },
      {
        "rowNumber": 3,
        "question": "Câu hỏi hàng ngang 3",
        "answer": "TỪ ĐÁP ÁN 3",
        "isRevealed": false
      },
      {
        "rowNumber": 4,
        "question": "Câu hỏi hàng ngang 4",
        "answer": "TỪ ĐÁP ÁN 4",
        "isRevealed": false
      }
    ]
  },
  "tangToc": [
    {
      "prompt": "Câu hỏi tư duy tăng tốc",
      "category": "Tư duy logic",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 30,
      "points": 40,
      "explanation": "Giải thích"
    }
  ],
  "veDich": [
    {
      "prompt": "Câu hỏi về đích",
      "category": "Chuyên sâu",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 20,
      "points": 20,
      "explanation": "Giải thích"
    }
  ]
}
Chỉ trả về JSON thuần túy, không có văn bản giải thích nào khác ngoài JSON.`;

      const userPrompt = `Biên soạn gói thi Đường Lên Đỉnh Olympia về chủ đề: "${topic}".
Độ khó: ${difficulty}.
Yêu cầu gồm:
- 6 câu Khởi Động
- 1 Chướng Ngại Vật với từ khóa chính và 4 hàng ngang gợi ý
- 4 câu Tăng Tốc
- 4 câu Về Đích (gồm 2 câu 20 điểm và 2 câu 30 điểm).`;

      const aiRaw = await callDeepSeekAPI(userPrompt, systemPrompt, apiKey);
      const parsed = cleanAndParseJSON<any>(aiRaw);

      if (parsed) {
        const questions: Question[] = [];

        // Add Khoi Dong
        if (Array.isArray(parsed.khoiDong)) {
          parsed.khoiDong.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-kd-${Date.now()}-${i}`,
              round: "KHOI_DONG",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              timeLimit: 10,
              points: 10,
              explanation: q.explanation || "",
            });
          });
        }

        // Add Tang Toc
        if (Array.isArray(parsed.tangToc)) {
          parsed.tangToc.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-tt-${Date.now()}-${i}`,
              round: "TANG_TOC",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              timeLimit: 30,
              points: 40,
              explanation: q.explanation || "",
            });
          });
        }

        // Add Ve Dich
        if (Array.isArray(parsed.veDich)) {
          parsed.veDich.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-vd-${Date.now()}-${i}`,
              round: "VE_DICH",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              timeLimit: q.timeLimit || 20,
              points: q.points || (i % 2 === 0 ? 20 : 30),
              explanation: q.explanation || "",
            });
          });
        }

        const cnvData: CNVData = {
          mainKeyword: parsed.cnv?.mainKeyword || topic.toUpperCase(),
          imagePieces: [
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&auto=format&fit=crop&q=80",
          ],
          revealedPieces: [false, false, false, false],
          rows:
            parsed.cnv?.rows?.map((r: any, idx: number) => ({
              rowNumber: idx + 1,
              question: r.question || `Gợi ý số ${idx + 1}`,
              answer: r.answer || `GỢI Ý ${idx + 1}`,
              isRevealed: false,
            })) || [],
        };

        return {
          success: true,
          format: "OLYMPIA",
          questions,
          cnvData,
          source: "DEEPSEEK_AI",
          message: `DeepSeek AI đã tạo trọn bộ 4 vòng thi Olympia cho chủ đề "${topic}".`,
        };
      }
    }
  } catch (err: any) {
    console.warn("DeepSeek API call failed or no API key, using smart fallback:", err?.message);
  }

  // Smart Fallback Generator (Guarantees zero downtime and instant preview!)
  return generateSmartFallback(topic, format, questionCount, difficulty);
}

/**
 * High-quality procedural generator when DeepSeek API Key is empty or offline
 */
function generateSmartFallback(
  topic: string,
  format: "STANDARD" | "OLYMPIA",
  count: number,
  difficulty: string
): AIGenerateResponse {
  if (format === "STANDARD") {
    const templates = [
      {
        prompt: `Đâu là đặc điểm nổi bật nhất khi nghiên cứu về "${topic}"?`,
        options: [
          `Tính ứng dụng thực tiễn cao và vai trò đột phá của ${topic}`,
          `Tính trừu tượng hoàn toàn không thể kiểm chứng`,
          `Chỉ xuất hiện ngẫu nhiên trong điều kiện phòng thí nghiệm`,
          `Không có tác động đáng kể đến sự phát triển xã hội`,
        ],
        correctAnswer: `Tính ứng dụng thực tiễn cao và vai trò đột phá của ${topic}`,
        explanation: `${topic} mang tính ứng dụng sâu rộng và là trọng tâm nghiên cứu hàng đầu.`,
      },
      {
        prompt: `Trong lịch sử phát triển của lĩnh vực "${topic}", bước ngoặt mang tính cách mạng diễn ra khi nào?`,
        options: [
          "Giai đoạn bùng nổ chuyển đổi số và công nghệ hiện đại",
          "Thế kỷ thứ 12",
          "Thời kỳ đồ đá cũ",
          "Năm 1820",
        ],
        correctAnswer: "Giai đoạn bùng nổ chuyển đổi số và công nghệ hiện đại",
        explanation: `Sự cộng hưởng của dữ liệu lớn và thuật toán thông minh đã cách mạng hóa ${topic}.`,
      },
      {
        prompt: `Khái niệm cốt lõi nào sau đây gắn liền chặt chẽ nhất với "${topic}"?`,
        options: [
          `Nguyên lý tối ưu hóa và liên kết hệ thống trong ${topic}`,
          "Sự ngưng tụ hơi nước trong tự nhiên",
          "Phương trình quang hợp tế bào",
          "Định luật quán tính Galileo",
        ],
        correctAnswer: `Nguyên lý tối ưu hóa và liên kết hệ thống trong ${topic}`,
        explanation: `Tối ưu hóa và tư duy hệ thống là nền tảng cốt lõi của ${topic}.`,
      },
      {
        prompt: `Phương pháp nào thường được áp dụng hiệu quả nhất để đánh giá chất lượng trong "${topic}"?`,
        options: [
          "Kiểm thử thực nghiệm đối chứng kết hợp phân tích số liệu",
          "Phán đoán trực giác cảm tính",
          "Lấy mẫu ngẫu nhiên không có tiêu chí",
          "Quan sát tĩnh không đo lường",
        ],
        correctAnswer: "Kiểm thử thực nghiệm đối chứng kết hợp phân tích số liệu",
        explanation: "Thực nghiệm đối chứng và số liệu định lượng đem lại độ tin cậy khoa học cao nhất.",
      },
      {
        prompt: `Tác động tích cực dài hạn của việc làm chủ kiến thức "${topic}" là gì?`,
        options: [
          "Nâng cao năng lực tư duy phản biện và giải quyết vấn đề phức tạp",
          "Chỉ giúp ghi nhớ thông tin trong thời gian ngắn",
          "Gia tăng chi phí bảo trì mà không mang lại giá trị",
          "Giảm hiệu suất hoạt động tổng thể",
        ],
        correctAnswer: "Nâng cao năng lực tư duy phản biện và giải quyết vấn đề phức tạp",
        explanation: `Làm chủ ${topic} mở rộng góc nhìn và tạo ra lợi thế cạnh tranh vượt bậc.`,
      },
      {
        prompt: `Thách thức lớn nhất hiện nay khi triển khai các giải pháp liên quan đến "${topic}" là gì?`,
        options: [
          "Cân bằng giữa tốc độ đổi mới, chi phí và độ tin cậy an toàn",
          "Thiếu hụt hoàn toàn người sử dụng",
          "Không có bất kỳ công cụ lập trình nào hỗ trợ",
          "Sự biến mất của mạng Internet",
        ],
        correctAnswer: "Cân bằng giữa tốc độ đổi mới, chi phí và độ tin cậy an toàn",
        explanation: "Bài toán tối ưu giữa chất lượng, tốc độ và độ an toàn luôn là bài toán lớn nhất.",
      },
    ];

    const questions: Question[] = [];
    const targetCount = Math.min(count, 12);

    for (let i = 0; i < targetCount; i++) {
      const template = templates[i % templates.length];
      questions.push({
        id: `fb-std-${Date.now()}-${i}`,
        round: "STANDARD" as any,
        prompt: `[Câu ${i + 1}] ${template.prompt}`,
        category: topic,
        options: template.options,
        correctAnswer: template.correctAnswer,
        timeLimit: 20,
        points: 1000,
        explanation: template.explanation,
      });
    }

    return {
      success: true,
      format: "STANDARD",
      questions,
      source: "SMART_FALLBACK",
      message: `Đã tạo ${questions.length} câu hỏi theo chủ đề "${topic}". (Gợi ý: Nhập DEEPSEEK_API_KEY trong .env để tạo trực tiếp từ mô hình DeepSeek AI).`,
    };
  }

  // Olympia Format Fallback
  const questions: Question[] = [
    // Khoi Dong
    {
      id: `fb-kd-1`,
      round: "KHOI_DONG",
      prompt: `Chiến lược nào đóng vai trò cốt lõi trong bước khởi đầu của "${topic}"?`,
      category: topic,
      options: ["Nắm vững nguyên lý cơ bản", "Bỏ qua lý thuyết", "Thử nghiệm ngẫu nhiên", "Trì hoãn thực thi"],
      correctAnswer: "Nắm vững nguyên lý cơ bản",
      timeLimit: 10,
      points: 10,
      explanation: "Nền tảng vững chắc là chìa khóa khởi động thành công.",
    },
    {
      id: `fb-kd-2`,
      round: "KHOI_DONG",
      prompt: `Đơn vị đo lường hoặc tiêu chuẩn thông dụng liên quan đến "${topic}" là gì?`,
      category: topic,
      options: ["Tiêu chuẩn quốc tế ISO", "Đo lường bằng mắt", "Ước lượng định tính", "Không có quy chuẩn"],
      correctAnswer: "Tiêu chuẩn quốc tế ISO",
      timeLimit: 10,
      points: 10,
      explanation: "Tiêu chuẩn quốc tế đảm bảo tính đồng bộ và chất lượng.",
    },
    {
      id: `fb-kd-3`,
      round: "KHOI_DONG",
      prompt: `Thuật ngữ nào thể hiện sự phát triển vượt bậc nhất của "${topic}"?`,
      category: topic,
      options: ["Đột phá công nghệ", "Trì trệ", "Thoái trào", "Bảo thủ"],
      correctAnswer: "Đột phá công nghệ",
      timeLimit: 10,
      points: 10,
      explanation: "Đột phá là động lực thúc đẩy bước nhảy vọt.",
    },
    {
      id: `fb-kd-4`,
      round: "KHOI_DONG",
      prompt: `Ai là người có đóng góp đặt nền móng tiên phong trong nghiên cứu "${topic}"?`,
      category: topic,
      options: ["Các nhà khoa học khai phóng", "Người đầu cơ", "Nhân vật hư cấu", "Không xác định"],
      correctAnswer: "Các nhà khoa học khai phóng",
      timeLimit: 10,
      points: 10,
      explanation: "Những nghiên cứu tiên phong mở ra toàn bộ chân trời mới.",
    },
    // Tang Toc
    {
      id: `fb-tt-1`,
      round: "TANG_TOC",
      prompt: `Sắp xếp các giai đoạn phát triển của "${topic}" theo tiến trình logic: 1. Ý tưởng, 2. Thử nghiệm mẫu, 3. Hoàn thiện, 4. Triển khai diện rộng?`,
      category: "Tăng tốc logic",
      options: ["1 -> 2 -> 3 -> 4", "2 -> 1 -> 3 -> 4", "4 -> 3 -> 2 -> 1", "1 -> 3 -> 2 -> 4"],
      correctAnswer: "1 -> 2 -> 3 -> 4",
      timeLimit: 30,
      points: 40,
      explanation: "Quy trình chuẩn: Ý tưởng -> Prototype -> Tối ưu -> Scale-up.",
    },
    {
      id: `fb-tt-2`,
      round: "TANG_TOC",
      prompt: `Điền vào chỗ trống: "Tốc độ và sự chính xác trong ${topic} quyết định ... của toàn bộ dự án."`,
      category: "Tư duy ngôn ngữ",
      options: ["Sự thành bại", "Kích thước bên ngoài", "Màu sắc giao diện", "Khoảng cách địa lý"],
      correctAnswer: "Sự thành bại",
      timeLimit: 30,
      points: 40,
      explanation: "Tốc độ và độ chính xác quyết định kết quả chung cuộc.",
    },
    // Ve Dich
    {
      id: `fb-vd-1`,
      round: "VE_DICH",
      prompt: `Phân tích chuyên sâu: Làm thế nào để giải quyết thách thức về chi phí và tài nguyên trong "${topic}"?`,
      category: "Chuyên sâu",
      options: [
        "Áp dụng tự động hóa thông minh và tối ưu hóa quy trình",
        "Tăng gấp đôi nhân lực thủ công",
        "Ngừng toàn bộ hoạt động bảo trì",
        "Sử dụng công nghệ lỗi thời",
      ],
      correctAnswer: "Áp dụng tự động hóa thông minh và tối ưu hóa quy trình",
      timeLimit: 20,
      points: 20,
      explanation: "Tự động hóa thông minh giúp giảm tối đa chi phí biên.",
    },
    {
      id: `fb-vd-2`,
      round: "VE_DICH",
      prompt: `Dự báo xu hướng 5 năm tới của "${topic}" trên quy mô toàn cầu là gì?`,
      category: "Tầm nhìn tương lai",
      options: [
        "Tích hợp sâu rộng trí tuệ nhân tạo và cá nhân hóa trải nghiệm",
        "Hoàn toàn bị thay thế bởi các công cụ cơ học",
        "Giảm dần vai trò trong đời sống",
        "Không có bất kỳ sự thay đổi nào",
      ],
      correctAnswer: "Tích hợp sâu rộng trí tuệ nhân tạo và cá nhân hóa trải nghiệm",
      timeLimit: 30,
      points: 30,
      explanation: "AI và cá nhân hóa là xu thế tất yếu của tương lai.",
    },
  ];

  const cleanKeyword = topic.replace(/[^a-zA-Z0-9À-ỹ\s]/g, "").toUpperCase();
  const cnvData: CNVData = {
    mainKeyword: cleanKeyword || "TRÍ TUỆ NHÂN TẠO",
    imagePieces: [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&auto=format&fit=crop&q=80",
    ],
    revealedPieces: [false, false, false, false],
    rows: [
      {
        rowNumber: 1,
        question: `Từ nào thể hiện bản chất cốt lõi của "${topic}"?`,
        answer: "TRI THỨC",
        isRevealed: false,
      },
      {
        rowNumber: 2,
        question: `Môi trường kỹ thuật số hiện đại nơi "${topic}" vận hành mạnh mẽ nhất là gì?`,
        answer: "INTERNET",
        isRevealed: false,
      },
      {
        rowNumber: 3,
        question: `Khả năng phân tích và đưa ra quyết định thông minh trong hệ thống gọi là gì?`,
        answer: "LOGIC",
        isRevealed: false,
      },
      {
        rowNumber: 4,
        question: `Mục tiêu tối thượng của việc ứng dụng "${topic}" cho con người là gì?`,
        answer: "PHÁT TRIỂN",
        isRevealed: false,
      },
    ],
  };

  return {
    success: true,
    format: "OLYMPIA",
    questions,
    cnvData,
    source: "SMART_FALLBACK",
    message: `Đã tạo bộ câu hỏi Olympia cho chủ đề "${topic}". (Gợi ý: Cấu hình DEEPSEEK_API_KEY trong .env để tạo bằng DeepSeek AI).`,
  };
}

