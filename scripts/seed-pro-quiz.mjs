import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const PRO_OLYMPIA_QUIZ = {
  id: "quiz-olympia-pro-2026-tinh-hoa",
  title: "Đường Lên Đỉnh Olympia 2026: Đấu Trường Tinh Hoa",
  topic: "Tổng hợp Olympia (Khoa học, Lịch sử, Địa lý, Quy luật, Video Đây là gì?)",
  format: "OLYMPIA",
  difficulty: "Khó",
  time_per_question: 20,
  is_public: true,
  cnv_data: {
    mainKeyword: "CON ĐƯỜNG TƠ LỤA",
    imageUrl:
      "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1000&auto=format&fit=crop&q=80",
    piecesCount: 6,
    imagePieces: [
      "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1000&auto=format&fit=crop&q=80",
    ],
    revealedPieces: [false, false, false, false, false, false],
    rows: [
      {
        rowNumber: 1,
        question:
          "Loài côn trùng trải qua 4 giai đoạn trứng - ấu trùng - nhộng - bướm, nổi tiếng với tập tính ăn lá dâu để nhả kén?",
        answer: "TẰM",
        isRevealed: false,
      },
      {
        rowNumber: 2,
        question:
          "Loài động vật có vú thích nghi tuyệt vời với vùng khí hậu khô hạn, có bướu dự trữ mô mỡ và hai hàng lông mi dài chắn cát?",
        answer: "LẠC ĐÀ",
        isRevealed: false,
      },
      {
        rowNumber: 3,
        question:
          "Tên kinh đô cổ lừng danh thời nhà Hán và nhà Đường ở Trung Quốc, nay là thành phố Tây An?",
        answer: "TRƯỜNG AN",
        isRevealed: false,
      },
      {
        rowNumber: 4,
        question:
          "Nhà thám hiểm và thương nhân người Venice (Ý) thế kỷ 13 nổi tiếng với cuốn du ký kể lại 24 năm khám phá phương Đông?",
        answer: "MARCO POLO",
        isRevealed: false,
      },
      {
        rowNumber: 5,
        question:
          "Hoạt động trao đổi, mua bán hàng hóa qua lại giữa các vùng miền hoặc giữa các quốc gia với nhau gọi là gì?",
        answer: "GIAO THƯƠNG",
        isRevealed: false,
      },
    ],
  },
  questions: [
    // ==================== VÒNG 1: KHỞI ĐỘNG (12 câu) ====================
    {
      id: "pro-kd-1",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Thiên văn học",
      prompt:
        "Vệ tinh tự nhiên nào của Sao Thổ là vệ tinh duy nhất trong Hệ Mặt Trời có bầu khí quyển dày đặc và các hồ methane lỏng trên bề mặt?",
      options: ["Europa", "Titan", "Ganymede", "Enceladus"],
      correctAnswer: "Titan",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Titan là vệ tinh lớn nhất của Sao Thổ, có khí quyển chủ yếu là nitơ và các hồ hydrocarbon lỏng.",
    },
    {
      id: "pro-kd-2",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Lịch sử Việt Nam",
      prompt:
        "Hội nghị Diên Hồng năm 1284 với tiếng hô đồng thanh 'Đánh!' của các bô lão diễn ra dưới triều đại vị vua nào?",
      options: ["Trần Thái Tông", "Trần Thánh Tông", "Trần Nhân Tông", "Trần Anh Tông"],
      correctAnswer: "Trần Nhân Tông",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Thượng hoàng Trần Thánh Tông triệu tập, nhưng đang ở ngôi hoàng đế lúc năm 1284 là vua Trần Nhân Tông.",
    },
    {
      id: "pro-kd-3",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Sinh học",
      prompt:
        "Bạch tuộc có bao nhiêu quả tim và máu của chúng có màu gì do chứa sắc tố hemocyanin giàu đồng?",
      options: ["2 tim - máu đỏ", "3 tim - máu xanh lam", "1 tim - máu tím", "4 tim - máu xanh lục"],
      correctAnswer: "3 tim - máu xanh lam",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Bạch tuộc có 2 tim mang bơm máu qua mang và 1 tim chính bơm máu đi khắp cơ thể; máu chứa đồng nên có màu xanh lam.",
    },
    {
      id: "pro-kd-4",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Địa lý",
      prompt: "Eo biển nào ngăn cách giữa lục địa châu Á (Nga) và lục địa Bắc Mỹ (bang Alaska, Hoa Kỳ)?",
      options: ["Eo biển Gibraltar", "Eo biển Malacca", "Eo biển Hormuz", "Eo biển Bering"],
      correctAnswer: "Eo biển Bering",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Eo biển Bering chỉ rộng khoảng 82 km ở điểm hẹp nhất, nối liền Bắc Băng Dương và Thái Bình Dương.",
    },
    {
      id: "pro-kd-5",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Hóa học",
      prompt:
        "Kim loại nào có nhiệt độ nóng chảy cao nhất trong tất cả các kim loại nguyên chất (khoảng 3.422°C), thường dùng làm dây tóc bóng đèn?",
      options: ["Vonfram (Tungsten)", "Bạch kim (Platinum)", "Titan", "Osmium"],
      correctAnswer: "Vonfram (Tungsten)",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Vonfram (ký hiệu W) có nhiệt độ nóng chảy 3.422°C, cao nhất trong các kim loại.",
    },
    {
      id: "pro-kd-6",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Văn học",
      prompt:
        "Tác phẩm 'Tây Tiến' với câu thơ 'Sông Mã xa rồi Tây Tiến ơi!' là sáng tác nổi tiếng của nhà thơ nào?",
      options: ["Tố Hữu", "Chính Hữu", "Quang Dũng", "Nguyễn Đình Thi"],
      correctAnswer: "Quang Dũng",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Quang Dũng sáng tác bài thơ 'Tây Tiến' năm 1948 tại Phù Lưu Chanh khi nhớ về đoàn quân Tây Tiến.",
    },
    {
      id: "pro-kd-7",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Kiến trúc & Di sản",
      prompt:
        "Thành phố cổ Petra nổi tiếng với những công trình chạm khắc thẳng vào vách đá sa thạch màu hồng nằm ở quốc gia nào?",
      options: ["Ai Cập", "Jordan", "Hy Lạp", "Thổ Nhĩ Kỳ"],
      correctAnswer: "Jordan",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Petra ở Jordan là kinh đô của vương quốc Nabataean cổ đại và là một trong Bảy kỳ quan thế giới mới.",
    },
    {
      id: "pro-kd-8",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Thể thao",
      prompt: "Môn thể thao nào là môn đầu tiên (và nổi tiếng nhất) từng được phi hành gia thực hiện cú đánh ngay trên bề mặt Mặt Trăng?",
      options: ["Bóng chày", "Quần vợt", "Golf", "Ném lao"],
      correctAnswer: "Golf",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Năm 1971, phi hành gia Alan Shepard của sứ mệnh Apollo 14 đã đánh 2 quả bóng golf trên Mặt Trăng.",
    },
    {
      id: "pro-kd-9",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Vật lý",
      prompt:
        "Hiện tượng tiếng còi xe cứu thương nghe cao hơn khi chạy lại gần và trầm hơn khi chạy ra xa được giải thích bởi hiệu ứng nào?",
      options: ["Hiệu ứng nhà kính", "Hiệu ứng quang điện", "Hiệu ứng Coriolis", "Hiệu ứng Doppler"],
      correctAnswer: "Hiệu ứng Doppler",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Hiệu ứng Doppler mô tả sự thay đổi tần số sóng (âm thanh, ánh sáng) khi nguồn phát và người quan sát chuyển động tương đối.",
    },
    {
      id: "pro-kd-10",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Âm nhạc",
      prompt: "Tổ khúc hòa tấu violin lừng danh 'Bốn mùa' (The Four Seasons) là kiệt tác của nhà soạn nhạc người Ý nào?",
      options: ["Wolfgang Amadeus Mozart", "Antonio Vivaldi", "Johann Sebastian Bach", "Ludwig van Beethoven"],
      correctAnswer: "Antonio Vivaldi",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Antonio Vivaldi sáng tác 'Le quattro stagioni' (Bốn mùa) vào khoảng năm 1718–1720.",
    },
    {
      id: "pro-kd-11",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Toán học",
      prompt: "Trong dãy Fibonacci (1, 1, 2, 3, 5, 8, 13...), tỷ số giữa hai số liên tiếp càng về sau càng tiến gần tới hằng số nào?",
      options: ["Số Pi (≈ 3,141)", "Số Euler e (≈ 2,718)", "Tỷ lệ vàng φ (≈ 1,618)", "Căn bậc hai của 2 (≈ 1,414)"],
      correctAnswer: "Tỷ lệ vàng φ (≈ 1,618)",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "Giới hạn của F(n+1)/F(n) khi n tiến ra vô cực chính là Tỷ lệ vàng φ = (1 + √5)/2 ≈ 1,6180339.",
    },
    {
      id: "pro-kd-12",
      round: "KHOI_DONG",
      type: "SINGLE",
      category: "Công nghệ",
      prompt: "Giao thức HTTPS sử dụng lớp bảo mật nào (kế thừa từ SSL) để mã hóa dữ liệu truyền giữa trình duyệt và máy chủ?",
      options: ["FTP", "TLS", "SMTP", "DHCP"],
      correctAnswer: "TLS",
      timeLimit: 20,
      points: 10,
      mediaType: "NONE",
      explanation: "TLS (Transport Layer Security) là giao thức mật mã kế nhiệm SSL, bảo vệ kết nối HTTPS hiện đại.",
    },

    // ==================== VÒNG 3: TĂNG TỐC (6 câu: Video Đây là gì?, Quy luật, Sắp xếp, Nhiều đáp án, Ước lượng) ====================
    {
      id: "pro-tt-1",
      round: "TANG_TOC",
      type: "TYPE_ANSWER",
      category: "Kỳ quan & Lịch sử",
      prompt: "ĐÂY LÀ GÌ? Quan sát video dữ kiện mở dần theo thời gian và gõ tên công trình nổi tiếng này!",
      mediaType: "CLUE_VIDEO",
      imageUrl:
        "https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?w=1000&auto=format&fit=crop&q=80",
      videoClues: [
        "Công trình này từng giữ kỷ lục kiến trúc nhân tạo cao nhất thế giới suốt hơn 3.800 năm.",
        "Ước tính được ghép từ khoảng 2,3 triệu khối đá vôi và đá granite nặng hàng tấn.",
        "Bốn cạnh đáy căn chỉnh gần như tuyệt đối theo 4 hướng Đông - Tây - Nam - Bắc.",
        "Là kỳ quan duy nhất trong Bảy kỳ quan thế giới cổ đại còn tồn tại đến ngày nay.",
        "Nằm ở ngoại ô thủ đô Cairo, gắn liền với Pharaoh Khufu của Ai Cập cổ đại.",
      ],
      correctAnswer: "Kim tự tháp Giza",
      acceptedAnswers: [
        "Kim tự tháp Giza",
        "Đại Kim tự tháp Giza",
        "Kim tự tháp Kheops",
        "Kim tự tháp Khufu",
        "Kim tự tháp",
      ],
      timeLimit: 30,
      points: 40,
      explanation: "Đại Kim tự tháp Giza (Kim tự tháp Kheops/Khufu) được xây dựng khoảng năm 2560 TCN tại Ai Cập.",
    },
    {
      id: "pro-tt-2",
      round: "TANG_TOC",
      type: "TYPE_ANSWER",
      category: "Đoán quy luật",
      prompt: "ĐOÁN QUY LUẬT: Tìm số tiếp theo điền vào dấu ? trong dãy số sau: 3, 7, 15, 31, 63, ?",
      mediaType: "NONE",
      correctAnswer: "127",
      acceptedAnswers: ["127"],
      timeLimit: 30,
      points: 40,
      explanation: "Quy luật: mỗi số sau bằng số trước nhân 2 rồi cộng 1 (hoặc 2^n - 1). 63 × 2 + 1 = 127.",
    },
    {
      id: "pro-tt-3",
      round: "TANG_TOC",
      type: "REORDER",
      category: "Thiên văn học",
      prompt: "Kéo thả để sắp xếp 4 hành tinh sau theo thứ tự khoảng cách TĂNG DẦN tính từ Mặt Trời:",
      options: ["Sao Mộc", "Sao Kim", "Sao Thiên Vương", "Sao Hỏa"],
      correctOrder: ["Sao Kim", "Sao Hỏa", "Sao Mộc", "Sao Thiên Vương"],
      correctAnswer: "Sao Kim → Sao Hỏa → Sao Mộc → Sao Thiên Vương",
      mediaType: "NONE",
      timeLimit: 30,
      points: 40,
      explanation: "Thứ tự 8 hành tinh từ Mặt Trời: Thủy - Kim - Trái Đất - Hỏa - Mộc - Thổ - Thiên Vương - Hải Vương.",
    },
    {
      id: "pro-tt-4",
      round: "TANG_TOC",
      type: "TYPE_ANSWER",
      category: "Đoán quy luật",
      prompt: "ĐOÁN QUY LUẬT CHỮ CÁI: Tìm 1 chữ cái tiếng Anh tiếp theo trong dãy: O, T, T, F, F, S, S, E, ?",
      mediaType: "NONE",
      correctAnswer: "N",
      acceptedAnswers: ["N", "n"],
      timeLimit: 30,
      points: 40,
      explanation: "Đó là chữ cái đầu của các số đếm tiếng Anh: One, Two, Three, Four, Five, Six, Seven, Eight, Nine (N)!",
    },
    {
      id: "pro-tt-5",
      round: "TANG_TOC",
      type: "MULTIPLE",
      category: "Địa lý thế giới",
      prompt: "Chọn TẤT CẢ các quốc gia có lãnh thổ nằm trên CẢ HAI châu lục châu Á và châu Âu:",
      options: ["Kazakhstan", "Ai Cập", "Thổ Nhĩ Kỳ", "Nga"],
      correctAnswers: ["Thổ Nhĩ Kỳ", "Nga", "Kazakhstan"],
      correctAnswer: "Thổ Nhĩ Kỳ, Nga, Kazakhstan",
      mediaType: "NONE",
      timeLimit: 30,
      points: 40,
      explanation: "Nga, Thổ Nhĩ Kỳ và Kazakhstan đều là quốc gia liên lục địa Á - Âu (Ai Cập nằm ở châu Phi và châu Á).",
    },
    {
      id: "pro-tt-6",
      round: "TANG_TOC",
      type: "RANGE",
      category: "Vật lý",
      prompt: "Tốc độ ánh sáng trong chân không xấp xỉ bao nhiêu NGHÌN km/giây? (VD: chọn 200 tương ứng 200.000 km/s)",
      rangeMin: 100,
      rangeMax: 500,
      rangeCorrect: 300,
      rangeTolerance: 10,
      correctAnswer: "300",
      mediaType: "NONE",
      timeLimit: 30,
      points: 40,
      explanation: "Tốc độ ánh sáng trong chân không chính xác là 299.792,458 km/s, xấp xỉ 300 nghìn km/s.",
    },

    // ==================== VÒNG 4: VỀ ĐÍCH (20 câu độc lập, xen kẽ 20đ & 30đ) ====================
    {
      id: "pro-vd-1",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Lịch sử Việt Nam",
      prompt: "Tác phẩm 'Đại Việt sử ký toàn thư' được nhà sử học nào biên soạn hoàn chỉnh vào thế kỷ 15 dưới triều Lê Thánh Tông?",
      options: ["Lê Văn Hưu", "Ngô Sĩ Liên", "Phan Phu Tiên", "Lê Quý Đôn"],
      correctAnswer: "Ngô Sĩ Liên",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Ngô Sĩ Liên hoàn thành bộ quốc sử 'Đại Việt sử ký toàn thư' năm 1479 dựa trên các bộ sử trước đó.",
    },
    {
      id: "pro-vd-2",
      round: "VE_DICH",
      type: "TYPE_ANSWER",
      category: "Khoa học",
      prompt: "Tên loại bức xạ điện từ có bước sóng ngắn hơn tia cực tím nhưng dài hơn tia gamma, được Wilhelm Röntgen phát hiện năm 1895?",
      correctAnswer: "Tia X",
      acceptedAnswers: ["Tia X", "Tia Rontgen", "Tia Roentgen", "X-ray"],
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Wilhelm Röntgen nhận giải Nobel Vật lý đầu tiên năm 1901 nhờ phát hiện ra tia X.",
    },
    {
      id: "pro-vd-3",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Địa lý Việt Nam",
      prompt: "Đỉnh núi nào cao thứ hai tại Việt Nam (sau Fansipan), nằm ở ranh giới hai tỉnh Lai Châu và Lào Cai?",
      options: ["Pu Si Lung", "Pu Ta Leng", "Bạch Mộc Lương Tử", "Ngọc Linh"],
      correctAnswer: "Pu Si Lung",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Pu Si Lung (Lai Châu) cao khoảng 3.083 m, đứng thứ 2 Việt Nam; Pu Ta Leng đứng thứ 3 (3.049 m).",
    },
    {
      id: "pro-vd-4",
      round: "VE_DICH",
      type: "REORDER",
      category: "Lịch sử thế giới",
      prompt: "Sắp xếp 4 sự kiện lịch sử thế giới sau theo trình tự thời gian TỪ SỚM ĐẾN MUỘN:",
      options: [
        "Con người đặt chân lên Mặt Trăng",
        "Cách mạng Pháp bùng nổ",
        "Chiến tranh Thế giới thứ nhất bắt đầu",
        "Phát minh máy in Gutenberg",
      ],
      correctOrder: [
        "Phát minh máy in Gutenberg",
        "Cách mạng Pháp bùng nổ",
        "Chiến tranh Thế giới thứ nhất bắt đầu",
        "Con người đặt chân lên Mặt Trăng",
      ],
      correctAnswer: "Gutenberg (1440) → Cách mạng Pháp (1789) → CTTG I (1914) → Mặt Trăng (1969)",
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Máy in Gutenberg (~1440), Cách mạng Pháp (1789), CTTG I (1914), Apollo 11 lên Mặt Trăng (1969).",
    },
    {
      id: "pro-vd-5",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Hóa học",
      prompt: "Khí nào chiếm khoảng 0,93% thể tích khí quyển Trái Đất, đứng thứ ba chỉ sau Nitơ và Oxy?",
      options: ["Carbon dioxide (CO2)", "Argon (Ar)", "Heli (He)", "Neon (Ne)"],
      correctAnswer: "Argon (Ar)",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Khí quyển Trái Đất gồm ~78% Nitơ, ~21% Oxy, ~0,93% Argon và ~0,04% CO2.",
    },
    {
      id: "pro-vd-6",
      round: "VE_DICH",
      type: "RANGE",
      category: "Địa lý & Văn hóa",
      prompt: "Quốc hội khóa I nước Việt Nam Dân chủ Cộng hòa tổ chức cuộc Tổng tuyển cử đầu tiên vào năm nào?",
      rangeMin: 1930,
      rangeMax: 1975,
      rangeCorrect: 1946,
      rangeTolerance: 1,
      correctAnswer: "1946",
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Ngày 6/1/1946 diễn ra cuộc Tổng tuyển cử đầu tiên bầu Quốc hội khóa I trên cả nước.",
    },
    {
      id: "pro-vd-7",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Sinh học",
      prompt: "Bào quan nào trong tế bào nhân thực được mệnh danh là 'nhà máy năng lượng' vì tổng hợp phần lớn ATP?",
      options: ["Ribosome", "Ti thể (Mitochondria)", "Bộ máy Golgi", "Lysosome"],
      correctAnswer: "Ti thể (Mitochondria)",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Ti thể thực hiện hô hấp tế bào, chuyển hóa năng lượng dinh dưỡng thành ATP cung cấp cho mọi hoạt động sống.",
    },
    {
      id: "pro-vd-8",
      round: "VE_DICH",
      type: "TYPE_ANSWER",
      category: "Văn học thế giới",
      prompt: "Ai là nhà văn người Colombia đoạt giải Nobel Văn học năm 1982, tác giả tiểu thuyết kinh điển 'Trăm năm cô đơn'?",
      correctAnswer: "Gabriel Garcia Marquez",
      acceptedAnswers: ["Gabriel Garcia Marquez", "Marquez", "Gabriel García Márquez"],
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Gabriel García Márquez là đại diện tiêu biểu nhất của chủ nghĩa hiện thực huyền ảo Mỹ Latinh.",
    },
    {
      id: "pro-vd-9",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Nghệ thuật",
      prompt: "Bức danh họa 'Đêm đầy sao' (The Starry Night) được Vincent van Gogh vẽ vào năm 1889 khi ông đang ở quốc gia nào?",
      options: ["Hà Lan", "Pháp", "Bỉ", "Ý"],
      correctAnswer: "Pháp",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Van Gogh vẽ 'The Starry Night' từ khung cửa sổ phòng bệnh viện tâm thần ở Saint-Rémy-de-Provence, miền Nam nước Pháp.",
    },
    {
      id: "pro-vd-10",
      round: "VE_DICH",
      type: "MULTIPLE",
      category: "Toán học",
      prompt: "Chọn TẤT CẢ các số nguyên tố trong 4 số dưới đây:",
      options: ["51", "53", "59", "57"],
      correctAnswers: ["53", "59"],
      correctAnswer: "53, 59",
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "51 = 3 × 17 và 57 = 3 × 19 là hợp số; chỉ có 53 và 59 là số nguyên tố.",
    },
    {
      id: "pro-vd-11",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Công nghệ",
      prompt: "Người phụ nữ thế kỷ 19 được lịch sử công nhận là lập trình viên máy tính đầu tiên nhờ viết thuật toán cho máy giải tích của Charles Babbage là ai?",
      options: ["Grace Hopper", "Ada Lovelace", "Margaret Hamilton", "Hedy Lamarr"],
      correctAnswer: "Ada Lovelace",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Ada Lovelace đã viết thuật toán tính dãy số Bernoulli cho Analytical Engine năm 1843.",
    },
    {
      id: "pro-vd-12",
      round: "VE_DICH",
      type: "TYPE_ANSWER",
      category: "Địa lý thế giới",
      prompt: "Thủ đô của Australia (Úc) có tên là gì? (Cẩn thận đừng nhầm với Sydney hay Melbourne!)",
      correctAnswer: "Canberra",
      acceptedAnswers: ["Canberra"],
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Canberra được chọn làm thủ đô Australia năm 1908 như một giải pháp dung hòa giữa Sydney và Melbourne.",
    },
    {
      id: "pro-vd-13",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Vật lý",
      prompt: "Đơn vị đo cường độ dòng điện trong hệ đo lường quốc tế SI là gì?",
      options: ["Volt (V)", "Ohm (Ω)", "Ampere (A)", "Watt (W)"],
      correctAnswer: "Ampere (A)",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Ampere (A) được đặt theo tên nhà vật lý người Pháp André-Marie Ampère.",
    },
    {
      id: "pro-vd-14",
      round: "VE_DICH",
      type: "RANGE",
      category: "Thiên văn học",
      prompt: "Ánh sáng từ Mặt Trời mất xấp xỉ bao nhiêu PHÚT để truyền tới Trái Đất?",
      rangeMin: 1,
      rangeMax: 20,
      rangeCorrect: 8,
      rangeTolerance: 1,
      correctAnswer: "8",
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Với khoảng cách ~150 triệu km và tốc độ ~300.000 km/s, ánh sáng Mặt Trời mất khoảng 8 phút 20 giây để đến Trái Đất.",
    },
    {
      id: "pro-vd-15",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Văn hóa Việt Nam",
      prompt: "Loại hình nghệ thuật sân khấu truyền thống nào của miền Bắc Việt Nam nổi tiếng với các nhân vật 'hề gậy', 'hề mồi' và sân khấu chiếu trải ngoài đình?",
      options: ["Tuồng", "Cải lương", "Chèo", "Ca trù"],
      correctAnswer: "Chèo",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Nghệ thuật Chèo phát triển mạnh ở đồng bằng sông Hồng với nét đặc trưng là tiếng trống chèo và các vai hề châm biếm.",
    },
    {
      id: "pro-vd-16",
      round: "VE_DICH",
      type: "TYPE_ANSWER",
      category: "Thể thao",
      prompt: "Thành phố nào là nơi đăng cai Thế vận hội Mùa hè (Olympic) năm 2028?",
      correctAnswer: "Los Angeles",
      acceptedAnswers: ["Los Angeles", "LA"],
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Los Angeles (Hoa Kỳ) sẽ đăng cai Olympic Mùa hè 2028 — lần thứ 3 thành phố này tổ chức Thế vận hội (sau 1932 và 1984).",
    },
    {
      id: "pro-vd-17",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Hóa học",
      prompt: "Nước cường toan (Aqua regia) có khả năng hòa tan được vàng là hỗn hợp của hai loại axit đặc nào?",
      options: ["HCl và H2SO4", "HCl và HNO3", "HNO3 và H2SO4", "HF và HCl"],
      correctAnswer: "HCl và HNO3",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Nước cường toan gồm 3 phần thể tích axit clohidric đặc (HCl) và 1 phần axit nitric đặc (HNO3).",
    },
    {
      id: "pro-vd-18",
      round: "VE_DICH",
      type: "REORDER",
      category: "Sinh học",
      prompt: "Sắp xếp 4 bậc phân loại sinh học sau theo thứ tự TỪ LỚN ĐẾN NHỎ (bao quát nhất đến cụ thể nhất):",
      options: ["Họ (Family)", "Bộ (Order)", "Lớp (Class)", "Chi (Genus)"],
      correctOrder: ["Lớp (Class)", "Bộ (Order)", "Họ (Family)", "Chi (Genus)"],
      correctAnswer: "Lớp → Bộ → Họ → Chi",
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Hệ thống phân loại sinh học chuẩn: Giới → Ngành → Lớp → Bộ → Họ → Chi → Loài.",
    },
    {
      id: "pro-vd-19",
      round: "VE_DICH",
      type: "SINGLE",
      category: "Kinh tế & Xã hội",
      prompt: "Chỉ số nào thường được dùng để đo lường mức độ bất bình đẳng thu nhập trong một quốc gia (từ 0 đến 1 hoặc 0 đến 100)?",
      options: ["Chỉ số CPI", "Hệ số Gini", "Chỉ số PMI", "Chỉ số HDI"],
      correctAnswer: "Hệ số Gini",
      timeLimit: 20,
      points: 20,
      mediaType: "NONE",
      explanation: "Hệ số Gini do nhà thống kê người Ý Corrado Gini đề xuất năm 1912; 0 là bình đẳng tuyệt đối, 1 là bất bình đẳng tuyệt đối.",
    },
    {
      id: "pro-vd-20",
      round: "VE_DICH",
      type: "TYPE_ANSWER",
      category: "Lịch sử Việt Nam",
      prompt: "Vị nữ tướng kiệt xuất thời Tây Sơn nổi tiếng với đội tượng binh hùng mạnh, được mệnh danh là 'Đô đốc Bùi Thị ...'?",
      correctAnswer: "Bùi Thị Xuân",
      acceptedAnswers: ["Bùi Thị Xuân", "Xuân"],
      timeLimit: 30,
      points: 30,
      mediaType: "NONE",
      explanation: "Nữ tướng Bùi Thị Xuân là một trong Tây Sơn ngũ phụng thư, nổi tiếng tài luyện voi chiến và lòng trung liệt.",
    },
  ],
};

async function main() {
  loadEnvFile();
  const cliTarget = process.argv[2];
  const targetUrl = (
    cliTarget ||
    process.env.DB_URL ||
    process.env.DATABASE_URL ||
    ""
  ).trim();

  if (!targetUrl) {
    console.error("❌ Thiếu chuỗi kết nối DB_URL / DATABASE_URL!");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: targetUrl });
  try {
    // Pick any existing user as owner, or null if no users yet
    let ownerId = null;
    try {
      const uRes = await pool.query("SELECT id FROM users ORDER BY created_at ASC LIMIT 1");
      if (uRes.rowCount > 0) ownerId = uRes.rows[0].id;
    } catch {}

    await pool.query(
      `INSERT INTO quizzes (id, user_id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         topic = EXCLUDED.topic,
         difficulty = EXCLUDED.difficulty,
         is_public = EXCLUDED.is_public,
         questions = EXCLUDED.questions,
         cnv_data = EXCLUDED.cnv_data`,
      [
        PRO_OLYMPIA_QUIZ.id,
        ownerId,
        PRO_OLYMPIA_QUIZ.title,
        PRO_OLYMPIA_QUIZ.topic,
        PRO_OLYMPIA_QUIZ.format,
        PRO_OLYMPIA_QUIZ.difficulty,
        PRO_OLYMPIA_QUIZ.time_per_question,
        PRO_OLYMPIA_QUIZ.is_public,
        JSON.stringify(PRO_OLYMPIA_QUIZ.questions),
        JSON.stringify(PRO_OLYMPIA_QUIZ.cnv_data),
      ]
    );

    console.log(
      `🎉 Đã nạp thành công bộ đề "${PRO_OLYMPIA_QUIZ.title}" (${PRO_OLYMPIA_QUIZ.questions.length} câu hỏi + 5 hàng ngang CNV "${PRO_OLYMPIA_QUIZ.cnv_data.mainKeyword}") vào Database!`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
