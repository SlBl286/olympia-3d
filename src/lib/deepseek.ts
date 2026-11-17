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
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }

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
  const { topic, format, questionCount = 8, difficulty = "Trung bình", apiKey } = req;

  // Try calling real DeepSeek API
  try {
    if (format === "STANDARD") {
      const systemPrompt = `Bạn là chuyên gia khảo thí và soạn thảo đề thi tương tự Quiz.com / Quizizz.
Hãy tạo đề thi bằng Tiếng Việt theo chủ đề được yêu cầu. Hỗ trợ đa dạng các dạng câu hỏi:
- "SINGLE": Trắc nghiệm 1 đáp án đúng (4 options)
- "MULTIPLE": Chọn nhiều đáp án đúng (4 options, 2-3 đáp án đúng)
- "TYPE_ANSWER": Câu hỏi điền khuyết / gõ từ ngắn

Đầu ra BẮT BUỘC là 1 đối tượng JSON có cấu trúc chính xác sau:
{
  "questions": [
    {
      "prompt": "Nội dung câu hỏi rõ ràng, hấp dẫn",
      "category": "Tên phân loại ngắn gọn",
      "type": "SINGLE" hoặc "MULTIPLE" hoặc "TYPE_ANSWER",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correctAnswer": "Đáp án đúng",
      "correctAnswers": ["Phương án A", "Phương án B"],
      "acceptedAnswers": ["từ đồng nghĩa 1", "từ đồng nghĩa 2"],
      "timeLimit": 20,
      "points": 1000,
      "explanation": "Giải thích ngắn gọn súc tích vì sao đáp án này đúng"
    }
  ]
}
Chỉ trả về JSON thuần túy, không có văn bản giải thích nào khác ngoài JSON.`;

      const userPrompt = `Hãy tạo ${questionCount} câu hỏi đa dạng (gồm chọn 1 đáp án, chọn nhiều đáp án và gõ từ) về chủ đề: "${topic}".
Độ khó: ${difficulty}.`;

      const aiRaw = await callDeepSeekAPI(userPrompt, systemPrompt, apiKey);
      const parsed = cleanAndParseJSON<{ questions: any[] }>(aiRaw);

      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        const questions: Question[] = parsed.questions.map((q, idx) => {
          const type = q.type === "MULTIPLE" ? "MULTIPLE" : q.type === "TYPE_ANSWER" ? "TYPE_ANSWER" : "SINGLE";
          return {
            id: `ai-std-${Date.now()}-${idx}`,
            round: "STANDARD" as any,
            type,
            prompt: q.prompt,
            category: q.category || topic,
            options: type !== "TYPE_ANSWER" ? (Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"]) : undefined,
            correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
            correctAnswers: type === "MULTIPLE" ? (Array.isArray(q.correctAnswers) ? q.correctAnswers : [q.correctAnswer]) : undefined,
            acceptedAnswers: type === "TYPE_ANSWER" ? (Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [q.correctAnswer]) : undefined,
            timeLimit: q.timeLimit || 20,
            points: q.points || 1000,
            explanation: q.explanation || "",
          };
        });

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
      const systemPrompt = `Bạn là ban cố vấn của chương trình Đường Lên Đỉnh Olympia.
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
        "question": "Câu hỏi hàng ngang 1",
        "answer": "TỪ ĐÁP ÁN 1",
        "isRevealed": false
      }
    ]
  },
  "tangToc": [
    {
      "prompt": "Câu hỏi Tăng tốc quan sát tư duy",
      "category": "Lĩnh vực",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 30,
      "points": 40,
      "explanation": "Giải thích"
    }
  ],
  "veDich": [
    {
      "prompt": "Câu hỏi Về đích sâu sắc",
      "category": "Lĩnh vực",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 20,
      "points": 20,
      "explanation": "Giải thích"
    }
  ]
}
Chỉ trả về JSON thuần túy.`;

      const userPrompt = `Hãy tạo gói thi Olympia hoàn chỉnh cho chủ đề: "${topic}".
Độ khó: ${difficulty}.
Bao gồm:
- 6 câu Khởi Động
- 1 Chướng Ngại Vật với 4 hàng ngang và 1 từ khóa chính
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

  // Smart Fallback Generator
  return generateSmartFallback(topic, format, questionCount, difficulty);
}

/**
 * Procedural generator with multiple question types (Single, Multiple, Type answer) and images
 */
function generateSmartFallback(
  topic: string,
  format: "STANDARD" | "OLYMPIA",
  count: number,
  difficulty: string
): AIGenerateResponse {
  if (format === "STANDARD") {
    const templates: Question[] = [
      {
        id: "fb-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: `Đâu là đặc điểm nổi bật nhất khi nghiên cứu về "${topic}"?`,
        category: topic,
        imageUrl: "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80",
        options: [
          `Tính ứng dụng thực tiễn cao và vai trò đột phá của ${topic}`,
          "Tính trừu tượng hoàn toàn không thể kiểm chứng",
          "Chỉ xuất hiện ngẫu nhiên trong phòng thí nghiệm",
          "Không có tác động đến sự phát triển xã hội",
        ],
        correctAnswer: `Tính ứng dụng thực tiễn cao và vai trò đột phá của ${topic}`,
        timeLimit: 20,
        points: 1000,
        explanation: `${topic} mang tính ứng dụng sâu rộng và là trọng tâm nghiên cứu hàng đầu.`,
      },
      {
        id: "fb-2",
        round: "STANDARD" as any,
        type: "MULTIPLE",
        prompt: `Những yếu tố nào sau đây đóng vai trò nền tảng giúp làm chủ "${topic}"? (Chọn nhiều đáp án)`,
        category: topic,
        options: [
          "Tư duy logic và phân tích hệ thống",
          "Thực hành ứng dụng qua dự án thực tế",
          "Học thuộc lòng thụ động không suy nghĩ",
          "Cập nhật xu hướng công nghệ liên tục",
        ],
        correctAnswer: "Tư duy logic và phân tích hệ thống, Thực hành ứng dụng qua dự án thực tế, Cập nhật xu hướng công nghệ liên tục",
        correctAnswers: [
          "Tư duy logic và phân tích hệ thống",
          "Thực hành ứng dụng qua dự án thực tế",
          "Cập nhật xu hướng công nghệ liên tục",
        ],
        timeLimit: 25,
        points: 1500,
        explanation: "Để làm chủ kiến thức, cần kết hợp tư duy phân tích, thực hành dự án và cập nhật xu hướng mới.",
      },
      {
        id: "fb-3",
        round: "STANDARD" as any,
        type: "TYPE_ANSWER",
        prompt: `Tên gọi của mô hình AI tiên tiến nổi tiếng với khả năng suy luận mạnh mẽ là gì?`,
        category: "Công nghệ",
        correctAnswer: "DeepSeek",
        acceptedAnswers: ["DeepSeek", "deepseek", "Deep Seek"],
        timeLimit: 30,
        points: 1500,
        explanation: "DeepSeek là dòng mô hình ngôn ngữ lớn nổi tiếng với khả năng tính toán và suy luận vượt bậc.",
      },
      {
        id: "fb-4",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: `Phương pháp nào thường được áp dụng hiệu quả nhất để đánh giá chất lượng trong "${topic}"?`,
        category: topic,
        options: [
          "Kiểm thử thực nghiệm đối chứng kết hợp phân tích số liệu",
          "Phán đoán trực giác cảm tính",
          "Lấy mẫu ngẫu nhiên không có tiêu chí",
          "Quan sát tĩnh không đo lường",
        ],
        correctAnswer: "Kiểm thử thực nghiệm đối chứng kết hợp phân tích số liệu",
        timeLimit: 20,
        points: 1000,
        explanation: "Thực nghiệm đối chứng và số liệu định lượng đem lại độ tin cậy khoa học cao nhất.",
      },
      {
        id: "fb-5",
        round: "STANDARD" as any,
        type: "MULTIPLE",
        prompt: `Những lợi ích trực tiếp mà công nghệ và tri thức "${topic}" mang lại cho người học là gì?`,
        category: topic,
        options: [
          "Giải quyết các bài toán phức tạp trong thực tế",
          "Mở rộng cơ hội nghề nghiệp tương lai",
          "Hạn chế khả năng sáng tạo của bản thân",
          "Tự động hóa và nâng cao năng suất",
        ],
        correctAnswer: "Giải quyết các bài toán phức tạp trong thực tế, Mở rộng cơ hội nghề nghiệp tương lai, Tự động hóa và nâng cao năng suất",
        correctAnswers: [
          "Giải quyết các bài toán phức tạp trong thực tế",
          "Mở rộng cơ hội nghề nghiệp tương lai",
          "Tự động hóa và nâng cao năng suất",
        ],
        timeLimit: 25,
        points: 1500,
        explanation: "Làm chủ tri thức giúp giải quyết vấn đề, mở rộng cơ hội và tự động hóa công việc.",
      },
    ];

    const questions: Question[] = [];
    const targetCount = Math.min(count, 10);

    for (let i = 0; i < targetCount; i++) {
      const template = templates[i % templates.length];
      questions.push({
        ...template,
        id: `fb-std-${Date.now()}-${i}`,
        prompt: `[Câu ${i + 1}] ${template.prompt}`,
      });
    }

    return {
      success: true,
      format: "STANDARD",
      questions,
      source: "SMART_FALLBACK",
      message: `Đã tạo ${questions.length} câu hỏi đa dạng (chọn 1, chọn nhiều, gõ từ) theo chủ đề "${topic}".`,
    };
  }

  // Olympia Format Fallback
  const questions: Question[] = [
    {
      id: "fb-kd-1",
      round: "KHOI_DONG",
      prompt: `Chiến lược nào đóng vai trò cốt lõi trong bước khởi đầu của "${topic}"?`,
      category: topic,
      options: ["Nắm vững nguyên lý cơ bản", "Bỏ qua lý thuyết", "Thử nghiệm ngẫu nhiên", "Trì hoãn thực thi"],
      correctAnswer: "Nắm vững nguyên lý cơ bản",
      timeLimit: 10,
      points: 10,
      explanation: "Nền tảng vững chắc là yếu tố quyết định thành công.",
    },
    {
      id: "fb-kd-2",
      round: "KHOI_DONG",
      prompt: `Thuật ngữ nào thể hiện sự liên kết các thành phần trong "${topic}"?`,
      category: topic,
      options: ["Tích hợp hệ thống", "Phân rã đơn lẻ", "Đóng băng dữ liệu", "Phân cực cực đoan"],
      correctAnswer: "Tích hợp hệ thống",
      timeLimit: 10,
      points: 10,
      explanation: "Tích hợp hệ thống tạo ra sức mạnh tổng hợp.",
    },
    {
      id: "fb-tt-1",
      round: "TANG_TOC",
      prompt: `Sắp xếp các bước thực thi "${topic}" theo thứ tự chuẩn xác: 1. Thu thập dữ liệu, 2. Xử lý & Phân tích, 3. Đánh giá kết quả, 4. Ứng dụng.`,
      category: topic,
      options: ["1 - 2 - 3 - 4", "4 - 3 - 2 - 1", "2 - 1 - 4 - 3", "1 - 3 - 2 - 4"],
      correctAnswer: "1 - 2 - 3 - 4",
      timeLimit: 30,
      points: 40,
      explanation: "Quy trình tuần tự từ thu thập, xử lý, đánh giá đến ứng dụng.",
    },
    {
      id: "fb-vd-1",
      round: "VE_DICH",
      prompt: `Để xây dựng một giải pháp bền vững trong "${topic}", đâu là tiêu chuẩn kỹ thuật quan trọng nhất cần tuân thủ?`,
      category: topic,
      options: ["Khả năng mở rộng và tính bảo mật cao", "Chỉ cần giao diện đẹp", "Tập trung chi phí thấp nhất", "Bỏ qua kiểm thử"],
      correctAnswer: "Khả năng mở rộng và tính bảo mật cao",
      timeLimit: 20,
      points: 20,
      explanation: "Khả năng mở rộng và an toàn bảo mật là sống còn.",
    },
  ];

  const cnvData: CNVData = {
    mainKeyword: topic.toUpperCase(),
    imagePieces: [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&auto=format&fit=crop&q=80",
    ],
    revealedPieces: [false, false, false, false],
    rows: [
      { rowNumber: 1, question: `Nguyên lý cơ bản đầu tiên của ${topic}?`, answer: "NGUYÊN LÝ", isRevealed: false },
      { rowNumber: 2, question: `Yếu tố liên kết dữ liệu trong ${topic}?`, answer: "KẾT NỐI", isRevealed: false },
      { rowNumber: 3, question: `Mục tiêu hướng tới của ${topic}?`, answer: "TỐI ƯU", isRevealed: false },
      { rowNumber: 4, question: `Giá trị cốt lõi mang lại?`, answer: "ĐỘT PHÁ", isRevealed: false },
    ],
  };

  return {
    success: true,
    format: "OLYMPIA",
    questions,
    cnvData,
    source: "SMART_FALLBACK",
    message: `Đã tạo bộ đề Olympia cho chủ đề "${topic}".`,
  };
}
