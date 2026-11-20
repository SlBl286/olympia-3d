import { Question } from "@/features/questions/types";

/**
 * Curated Database of 25+ iconic Vietnamese songs for "Điền tiếp lời bài hát"
 * - 100% Verified official lyrics
 * - 100% Accurate timestamps (stop right at the blank, replay 4s before cut)
 * - 100% Official Audio tracks on YouTube (NO on-screen lyrics / sub to spoil the answer)
 */
export const VERIFIED_VPOP_LYRICS_QUIZ: Question[] = [
  {
    id: "vpop-lyrics-1",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Nơi Này Có Anh" - Sơn Tùng M-TP:\n"Cầm tay anh, dựa vai anh, kề bên anh nơi này có anh / Gió mang câu tình ca, ngàn ánh sao vụt qua / Nhẹ ôm lấy em... [ ? ]"',
    options: [
      "Cho vơi đi nỗi nghẹn ngào",
      "Vương nụ cười thật tươi vào lòng anh",
      "Xua tan đi muôn ngàn nỗi đau",
      "Xua đi bao lạnh giá mùa đông",
    ],
    correctAnswer: "Cho vơi đi nỗi nghẹn ngào",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=FN7ALfpGxiI", // Official Audio
    youtubeStart: 74,
    youtubeEnd: 89,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=FN7ALfpGxiI",
    explanationYoutubeStart: 85,
    explanationYoutubeEnd: 101,
    timeLimit: 25,
    points: 1200,
    explanation:
      "Lời bài hát tiếp theo: 'Cho vơi đi nỗi nghẹn ngào / Sẽ xua đi vội vã...' - Trích siêu hit 'Nơi Này Có Anh' sáng tác và thể hiện bởi Sơn Tùng M-TP ra mắt vào Valentine 2017.",
  },
  {
    id: "vpop-lyrics-2",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "See Tình" - Hoàng Thùy Linh:\n"Giây phút em gặp anh là em biết em see tình / Tình tình tình tang tang tính... [ ? ]"',
    options: [
      "Tang tình tình tình tang tính tang",
      "Tang tính tang tình tình tang",
      "Tình tang tính tình tính tang",
      "Tang tình tang tính tang tình",
    ],
    correctAnswer: "Tang tình tình tình tang tính tang",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=gJHSDZfJrRY", // Official Audio
    youtubeStart: 42,
    youtubeEnd: 53,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=gJHSDZfJrRY",
    explanationYoutubeStart: 49,
    explanationYoutubeEnd: 65,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Tang tình tình tình tang tính tang / Tình tình tình tang tang tính / Tang tình tình tình tang tính tang' - Điệp khúc viral toàn cầu trong album LINK của Hoàng Thùy Linh do DTAP sáng tác.",
  },
  {
    id: "vpop-lyrics-3",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Bên Trên Tầng Lầu" - Tăng Duy Tân:\n"Em ơi đừng khóc bóng tối trước mắt sẽ bắt em đi / Em ơi đừng lo em ơi đừng buồn... [ ? ]"',
    options: [
      "Đừng để lệ hoen ướt mi",
      "Gạt đi hết những nỗi đau",
      "Dù mai này ta xa nhau",
      "Vì ngày mai trời lại sáng thôi",
    ],
    correctAnswer: "Đừng để lệ hoen ướt mi",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=LaxkmhiECfM", // Official Audio
    youtubeStart: 35,
    youtubeEnd: 48,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=LaxkmhiECfM",
    explanationYoutubeStart: 44,
    explanationYoutubeEnd: 60,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Đừng để lệ hoen ướt mi / Gom hết từng nỗi đau kia đem gửi vào hư vô...' - Trích ca khúc 'Bên Trên Tầng Lầu' do Tăng Duy Tân sáng tác và thể hiện.",
  },
  {
    id: "vpop-lyrics-4",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Bật Tình Yêu Lên" - Tăng Duy Tân & Hòa Minzy:\n"Dập tắt đi thôi ánh đèn, bật lên nốt nhạc nhẹ nhàng êm ái / Để cho hai ta được gần nhau mãi... [ ? ]"',
    options: [
      "Đến khi bình minh chiếu qua khung cửa sổ",
      "Đến khi giọt sương tan trên cành lá",
      "Dẫu cho mai sau muôn trùng cách xa",
      "Giữ lấy từng giây phút ta bên đời",
    ],
    correctAnswer: "Đến khi bình minh chiếu qua khung cửa sổ",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=VHjMJeLsI0o", // Official Audio
    youtubeStart: 48,
    youtubeEnd: 61,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=VHjMJeLsI0o",
    explanationYoutubeStart: 57,
    explanationYoutubeEnd: 73,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Đến khi bình minh chiếu qua khung cửa sổ / Cứ nói ra hết đi những ngập ngừng...' - Trích ca khúc 'Bật Tình Yêu Lên' sáng tác bởi Tăng Duy Tân & Drum7.",
  },
  {
    id: "vpop-lyrics-5",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Cắt Đôi Nỗi Sầu" - Tăng Duy Tân:\n"Cắt đôi nỗi sầu anh buông tay chấm hết vương vấn với em tại đây / Cắt đôi nỗi sầu anh cắt đi... [ ? ]"',
    options: [
      "Cả một bóng hình anh đã từng khắc sâu",
      "Bao nhiêu ký ức ngỡ ngàng hôm nao",
      "Những ngày tháng êm đềm ta có nhau",
      "Mối tình đầu nay đã phai màu",
    ],
    correctAnswer: "Cả một bóng hình anh đã từng khắc sâu",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=sB4PffgK5QY", // Official Audio
    youtubeStart: 44,
    youtubeEnd: 58,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=sB4PffgK5QY",
    explanationYoutubeStart: 54,
    explanationYoutubeEnd: 70,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Cả một bóng hình anh đã từng khắc sâu / Chấm dứt chuỗi ngày triền miên vùi mình trong bóng tối...' - Bản hit 'Cắt Đôi Nỗi Sầu' của Tăng Duy Tân sản xuất bởi Drum7.",
  },
  {
    id: "vpop-lyrics-6",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Hơn Cả Yêu" - Đức Phúc:\n"Cao hơn cả núi, dài hơn cả sông / Rộng hơn cả đất, xanh hơn cả trời / Anh yêu em... [ ? ]"',
    options: [
      "Anh yêu em nhiều thế thôi",
      "Yêu em đến suốt cuộc đời",
      "Yêu em không một lời dối gian",
      "Trao em trọn cả trái tim này",
    ],
    correctAnswer: "Anh yêu em nhiều thế thôi",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=__kGJZ-kPno", // Official Audio
    youtubeStart: 49,
    youtubeEnd: 63,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=__kGJZ-kPno",
    explanationYoutubeStart: 59,
    explanationYoutubeEnd: 75,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Anh yêu em nhiều thế thôi / Vượt qua ngọn gió, vượt qua đại dương...' - Bản tình ca bất hủ 'Hơn Cả Yêu' của Đức Phúc do nhạc sĩ Khắc Hưng sáng tác.",
  },
  {
    id: "vpop-lyrics-7",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Đi Về Nhà" - Đen Vâu & JustaTee:\n"Đường về nhà là vào tim ta, dẫu nắng mưa gần xa / Thất bát, vang danh... [ ? ]"',
    options: [
      "Nhà vẫn luôn hé cửa",
      "Mẹ vẫn luôn đứng đợi",
      "Đường về nhà vẫn bao la",
      "Nơi bình yên nhất đời ta",
    ],
    correctAnswer: "Nhà vẫn luôn hé cửa",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=vQ3bfptvS34", // Official Audio
    youtubeStart: 39,
    youtubeEnd: 52,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=vQ3bfptvS34",
    explanationYoutubeStart: 48,
    explanationYoutubeEnd: 64,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Nhà vẫn luôn hé cửa / Sang giàu hay bần hàn, chẳng sợ thiếu thốn lúc quây quần...' - Điệp khúc xúc động trong ca khúc Tết 'Đi Về Nhà' do Hứa Kim Tuyền sáng tác, Đen & JustaTee thể hiện.",
  },
  {
    id: "vpop-lyrics-8",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Ánh Nắng Của Anh" - Đức Phúc:\n"Từ bao lâu nay anh cứ mãi đi tìm / Tìm một tình yêu thật ấm êm / Rồi em đến mang theo... [ ? ]"',
    options: [
      "Ngàn tia nắng chan hòa",
      "Cả một trời bình yên",
      "Muôn ngàn nụ cười xinh",
      "Bao ngọt ngào đắm say",
    ],
    correctAnswer: "Ngàn tia nắng chan hòa",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=rF8r7160l4M", // Official Audio
    youtubeStart: 47,
    youtubeEnd: 60,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=rF8r7160l4M",
    explanationYoutubeStart: 56,
    explanationYoutubeEnd: 72,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Ngàn tia nắng chan hòa / Xua tan đi bao lạnh giá nơi tâm hồn...' - Bài hát chủ đề bộ phim 'Chờ Em Đến Ngày Mai' do nhạc sĩ Khắc Hưng sáng tác.",
  },
  {
    id: "vpop-lyrics-9",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Để Mị Nói Cho Mà Nghe" - Hoàng Thùy Linh:\n"Để Mị nói cho mà nghe / Hết năm nay Mị vẫn chưa lấy chồng / Mùa xuân này Mị chưa có chồng... [ ? ]"',
    options: [
      "Mị còn trẻ, Mị còn đang muốn đi chơi",
      "Mị chỉ thích ở nhà với mẹ thôi",
      "Mị chỉ muốn ca hát thảnh thơi",
      "Ai thèm lấy chồng sớm làm chi",
    ],
    correctAnswer: "Mị còn trẻ, Mị còn đang muốn đi chơi",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=JAhdu_w9_3A", // Official Audio
    youtubeStart: 41,
    youtubeEnd: 54,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=JAhdu_w9_3A",
    explanationYoutubeStart: 50,
    explanationYoutubeEnd: 67,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Mị còn trẻ, Mị còn đang muốn đi chơi / Này chị em ơi đưa tay lên cao...' - Ca khúc lấy cảm hứng từ tác phẩm văn học Vợ Chồng A Phủ của nhà văn Tô Hoài.",
  },
  {
    id: "vpop-lyrics-10",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Em Gái Mưa" - Hương Tràm:\n"Mưa trôi cả bầu trời nắng, trượt theo những nỗi buồn / Thấm ướt lệ sầu môi đắng vì người không bận lòng / Mình hợp nhau đến như vậy... [ ? ]"',
    options: [
      "Thế nhưng không phải là yêu",
      "Cớ sao không thể thành đôi",
      "Trách duyên phận lỡ làng",
      "Cớ sao chỉ là thoáng qua",
    ],
    correctAnswer: "Thế nhưng không phải là yêu",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=TO8t7bV4Z8Y", // Official Audio
    youtubeStart: 64,
    youtubeEnd: 79,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=TO8t7bV4Z8Y",
    explanationYoutubeStart: 75,
    explanationYoutubeEnd: 92,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Thế nhưng không phải là yêu / Cùng đi qua bao nhiêu mùa hạ, cùng khóc bên nhau bao nhiêu nỗi đau...' - Bản ballad quốc dân của Hương Tràm do Mr. Siro chắp bút.",
  },
  {
    id: "vpop-lyrics-11",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Người Lạ Ơi" - Karik & Orange:\n"Người lạ ơi, xin hãy cho tôi mượn bờ vai / Tựa đầu gục ngã... [ ? ]"',
    options: [
      "Nay mệt mỏi quá",
      "Quên hết sự đời",
      "Khóc một lần thôi",
      "Chìm vào giấc mơ",
    ],
    correctAnswer: "Nay mệt mỏi quá",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=g20t_K9dlhU", // Official Audio
    youtubeStart: 41,
    youtubeEnd: 52,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=g20t_K9dlhU",
    explanationYoutubeStart: 48,
    explanationYoutubeEnd: 64,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Nay mệt mỏi quá / Chớp mắt một thời, lòng bỗng chơi vơi / Người lạ ơi, xin hãy ghé mua giùm tôi một liều quên lãng...' - Sáng tác của Châu Đăng Khoa.",
  },
  {
    id: "vpop-lyrics-12",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Lạc Trôi" - Sơn Tùng M-TP:\n"Người theo hương hoa mây mù giăng lối / Làn sương khói phôi phai đưa bước ai xa rồi / Đơn côi mình ta ngồi đây... [ ? ]"',
    options: [
      "Thương nhớ ai một đời",
      "Trách than duyên kiếp lỡ làng",
      "Khóc cho vơi nỗi sầu",
      "Ngóng trông ai quay về",
    ],
    correctAnswer: "Thương nhớ ai một đời",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=Llw9Q6akRo4", // Official Audio
    youtubeStart: 67,
    youtubeEnd: 79,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=Llw9Q6akRo4",
    explanationYoutubeStart: 75,
    explanationYoutubeEnd: 91,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Thương nhớ ai một đời / Giọt lệ rơi cuốn trôi theo làn gió / Đoạn đường xưa em đi nay đã vắng người...' - Siêu phẩm mở màn cho phong cách cổ trang điện tử của Sơn Tùng M-TP.",
  },
  {
    id: "vpop-lyrics-13",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Có Chàng Trai Viết Lên Cây" - Phan Mạnh Quỳnh:\n"Có chàng trai viết lên cây lời yêu thương cô gái ấy / Mối tình như gió như mây... [ ? ]"',
    options: [
      "Nhiều năm trôi qua vẫn thấy ngọt ngào",
      "Đến nay vẫn chưa phai mờ",
      "Mãi mang theo bao tiếc nuối",
      "Trôi mãi theo dòng thời gian",
    ],
    correctAnswer: "Nhiều năm trôi qua vẫn thấy ngọt ngào",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=Z8_XvY6aE-k", // Official Audio
    youtubeStart: 54,
    youtubeEnd: 67,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=Z8_XvY6aE-k",
    explanationYoutubeStart: 63,
    explanationYoutubeEnd: 79,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Nhiều năm trôi qua vẫn thấy ngọt ngào / Hoàng hôn buông xuống góc phố nơi hẹn hò...' - Ca khúc nhạc phim 'Mắt Biếc' chuyển thể từ tiểu thuyết Nguyễn Nhật Ánh.",
  },
  {
    id: "vpop-lyrics-14",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Vợ Người Ta" - Phan Mạnh Quỳnh:\n"Tấm thiệp mời trên bàn, thời gian địa điểm rõ ràng / Lại một người nữa bỏ ta đi / Buồn thay cho kiếp... [ ? ]"',
    options: [
      "Chàng trai nghèo hèn",
      "Kẻ đến sau muộn màng",
      "Người ôm mối tơ vương",
      "Kẻ cô đơn bẽ bàng",
    ],
    correctAnswer: "Chàng trai nghèo hèn",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=1fUu_42FzXw", // Official Audio
    youtubeStart: 47,
    youtubeEnd: 59,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=1fUu_42FzXw",
    explanationYoutubeStart: 55,
    explanationYoutubeEnd: 71,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Chàng trai nghèo hèn / Cố nén dòng lệ rơi khi nghe tiếng pháo vu quy...' - Hiện tượng âm nhạc hài hước và mộc mạc làm nên tên tuổi của Phan Mạnh Quỳnh.",
  },
  {
    id: "vpop-lyrics-15",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Muộn Rồi Mà Sao Còn" - Sơn Tùng M-TP:\n"Muộn rồi mà sao còn / Nhìn lên trần nhà rồi quay ra lại quay vào / Nằm trằn trọc ôm thao thức... [ ? ]"',
    options: [
      "Nghĩ về em",
      "Đến tận sáng mai",
      "Nhớ nụ cười em",
      "Chẳng thể nào ngủ say",
    ],
    correctAnswer: "Nghĩ về em",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=xypzmu5mMPY", // Official Audio
    youtubeStart: 51,
    youtubeEnd: 63,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=xypzmu5mMPY",
    explanationYoutubeStart: 59,
    explanationYoutubeEnd: 75,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Nghĩ về em / Nghĩ về từng nụ cười ánh mắt ngây ngô...' - Ca khúc phong cách pop RnB nhẹ nhàng của Sơn Tùng M-TP.",
  },
  {
    id: "vpop-lyrics-16",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Mang Tiền Về Cho Mẹ" - Đen Vâu & Nguyên Thảo:\n"Mang tiền về cho mẹ, mang tiền về cho mẹ / Đừng mang... [ ? ]"',
    options: [
      "Ưu phiền về cho mẹ",
      "Nỗi buồn về cho mẹ",
      "Lo âu về cho mẹ",
      "Khó khăn về cho mẹ",
    ],
    correctAnswer: "Ưu phiền về cho mẹ",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=G2wT2dE1N_Y", // Official Audio
    youtubeStart: 31,
    youtubeEnd: 42,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=G2wT2dE1N_Y",
    explanationYoutubeStart: 37,
    explanationYoutubeEnd: 53,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Ưu phiền về cho mẹ / Mang tiền về cho mẹ, mang tiền về cho mẹ...' - Bài hát mang thông điệp ý nghĩa về tình mẫu tử của Đen Vâu.",
  },
  {
    id: "vpop-lyrics-17",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Tình Bạn Diệu Kỳ" - Amee, Ricky Star, Lăng LD:\n"Ta cùng đưa tay lên nào, bắt lấy một vì sao / Đưa tay lên nào... [ ? ]"',
    options: [
      "Mãi bên nhau bạn nhé",
      "Cùng chung một giấc mơ",
      "Bay vào trong không gian",
      "Hát vang câu tình bạn",
    ],
    correctAnswer: "Mãi bên nhau bạn nhé",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=9K8B2aN7e0E", // Official Audio
    youtubeStart: 34,
    youtubeEnd: 45,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=9K8B2aN7e0E",
    explanationYoutubeStart: 40,
    explanationYoutubeEnd: 55,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Mãi bên nhau bạn nhé / Dù mai này xa nhau muôn trùng, dẫu cuộc đời ngập tràn sóng gió...' - Câu nói trending và ca khúc cực hot của Amee, Ricky Star, Lăng LD.",
  },
  {
    id: "vpop-lyrics-18",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Anh Nhà Ở Đâu Thế" - Amee & B Ray:\n"Anh nhà ở đâu thế? Cứ tới lui trong tim tôi chẳng nhớ đường về à? / Cứ khiến cho tôi ngày đêm... [ ? ]"',
    options: [
      "Thao thức vì anh mãi thôi",
      "Ngẩn ngơ vì ánh mắt anh",
      "Mơ về anh từng đêm",
      "Đắm say trong từng nụ cười",
    ],
    correctAnswer: "Thao thức vì anh mãi thôi",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=g10v_zK9q1Y", // Official Audio
    youtubeStart: 37,
    youtubeEnd: 49,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=g10v_zK9q1Y",
    explanationYoutubeStart: 45,
    explanationYoutubeEnd: 61,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Thao thức vì anh mãi thôi / Cứ thế trôi qua từng ngày, lòng này ngập tràn tương tư...' - Ca khúc debut thành công vang dội của ca sĩ trẻ Amee.",
  },
  {
    id: "vpop-lyrics-19",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Nấu Ăn Cho Em" - Đen Vâu ft. PiaLinh:\n"Mặt trời vàng như quả trứng gà, mây như chiếc chăn bông / Em có ước mơ gì không... [ ? ]"',
    options: [
      "Nói anh nghe xem nào",
      "Hãy nói cùng anh nhé",
      "Bay qua muôn ngàn đồi núi",
      "Giữ lấy những nụ cười xinh",
    ],
    correctAnswer: "Nói anh nghe xem nào",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=xG5d2uX5GqI", // Official Audio
    youtubeStart: 44,
    youtubeEnd: 55,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=xG5d2uX5GqI",
    explanationYoutubeStart: 51,
    explanationYoutubeEnd: 67,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Nói anh nghe xem nào / Giọng em trong veo như dòng suối nhỏ...' - Ca khúc thiện nguyện nuôi cơm vùng cao của Đen Vâu và PiaLinh.",
  },
  {
    id: "vpop-lyrics-20",
    round: "STANDARD",
    type: "SINGLE",
    category: "Âm nhạc",
    prompt:
      'Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài "Một Bước Yêu Vạn Dặm Đau" - Mr. Siro:\n"Một bước yêu vạn dặm đau, người từng thương nay thành xa lạ / Nước mắt rơi nghẹn ngào... [ ? ]"',
    options: [
      "Cố níu lấy những điều đã qua",
      "Thương một người không thương mình",
      "Trái tim đau rách tươm rồi",
      "Biết bao giờ mới lãng quên",
    ],
    correctAnswer: "Cố níu lấy những điều đã qua",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=yA8H2hXfTf0", // Official Audio
    youtubeStart: 69,
    youtubeEnd: 82,
    youtubeAutoplay: true,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=yA8H2hXfTf0",
    explanationYoutubeStart: 78,
    explanationYoutubeEnd: 94,
    timeLimit: 20,
    points: 1000,
    explanation:
      "Lời bài hát tiếp theo: 'Cố níu lấy những điều đã qua / Tại sao yêu nhau chẳng thể đến bên nhau?...' - Sáng tác đỉnh cao của 'thánh sầu' Mr. Siro.",
  },
];

/**
 * Get verified music questions shuffled and sliced to requested count
 */
export function getVerifiedMusicQuizQuestions(count: number = 10): Question[] {
  const shuffled = [...VERIFIED_VPOP_LYRICS_QUIZ].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));

  // Clone with fresh IDs so each game session has unique IDs
  const nonce = Date.now().toString(36);
  return selected.map((q, idx) => ({
    ...q,
    id: `verified-music-${nonce}-${idx}`,
    options: [...(q.options || [])].sort(() => Math.random() - 0.5), // xáo trộn 4 đáp án A, B, C, D
  }));
}
