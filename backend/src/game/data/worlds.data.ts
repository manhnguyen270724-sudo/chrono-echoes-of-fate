import { WorldConfig, WorldId } from '../game.types';

export interface ConsumableEffect {
  keyword: string;
  hpDelta: number;
  sanityDelta: number;
  threatDelta: number;
  message: string;
}

export const CONSUMABLE_EFFECTS: ConsumableEffect[] = [
  {
    keyword: 'ống tiêm nano',
    hpDelta: 25,
    sanityDelta: 5,
    threatDelta: 0,
    message: 'Tiêm huyết thanh Nano, vết thương liền lại nhanh chóng (+25 HP, +5 Sanity).',
  },
  {
    keyword: 'bùa hộ mệnh',
    hpDelta: 0,
    sanityDelta: 25,
    threatDelta: -10,
    message: 'Ánh sáng ấm từ Bùa hộ mệnh xua tan ảo giác và đẩy lùi bóng tối (+25 Sanity, -10% Áp lực).',
  },
  {
    keyword: 'sơ cứu',
    hpDelta: 22,
    sanityDelta: 0,
    threatDelta: 0,
    message: 'Dùng bộ sơ cứu băng bó vết thương (+22 HP).',
  },
  {
    keyword: 'băng gạc',
    hpDelta: 18,
    sanityDelta: 0,
    threatDelta: 0,
    message: 'Cầm máu kịp thời bằng băng gạc (+18 HP).',
  },
  {
    keyword: 'thuốc hồi',
    hpDelta: 20,
    sanityDelta: 5,
    threatDelta: 0,
    message: 'Uống thuốc hồi phục thể lực (+20 HP, +5 Sanity).',
  },
  {
    keyword: 'an thần',
    hpDelta: 0,
    sanityDelta: 22,
    threatDelta: 0,
    message: 'Dùng thuốc an thần giúp nhịp thở và tâm trí ổn định lại (+22 Sanity).',
  },
  {
    keyword: 'y tế',
    hpDelta: 20,
    sanityDelta: 5,
    threatDelta: 0,
    message: 'Sử dụng vật phẩm y tế (+20 HP, +5 Sanity).',
  },
  {
    keyword: 'nước tăng lực',
    hpDelta: 12,
    sanityDelta: 10,
    threatDelta: 0,
    message: 'Tỉnh táo trở lại nhờ nước tăng lực (+12 HP, +10 Sanity).',
  },
];

export function matchConsumableEffect(itemName: string): ConsumableEffect | null {
  const lower = itemName.trim().toLowerCase();
  return CONSUMABLE_EFFECTS.find((e) => lower.includes(e.keyword)) ?? null;
}

export const WORLDS: Record<WorldId, WorldConfig> = {
  SCIFI: {
    id: 'SCIFI',
    title: 'NEO-SAIGON 2099',
    subtitle: 'Sci-Fi Cyberpunk',
    genre: 'Cyberpunk / Phản địa đàng / Bí ẩn AI',
    summary:
      'Năm 2099, thành phố nổi Neo-Saigon bị siêu AI Aegis kiểm soát tuyệt đối thông qua mạng lưới chip thần kinh. Dưới tầng mây là khu ổ chuột ngập mưa neon và những vết nứt không gian bí ẩn. Bạn vô tình nắm giữ mảnh mã khóa đầu tiên dẫn đến "Lõi Ký Ức" — thứ quyết định số phận của cả thành phố.',
    startingLocation: 'Hẻm Neon Khu 7 - Tầng Hạ Lưu',
    threatLabel: 'Truy nã Aegis',
    secretKeyName: 'Mảnh Mã Ngoài Mô Phỏng',
    acts: [
      {
        act: 1,
        title: 'Thức tỉnh',
        turns: 'Lượt 1–4',
        objective:
          'Thoát khỏi sự truy quét của Cảnh sát Cơ giới (Enforcers) và tiếp cận mạng lưới ngầm.',
      },
      {
        act: 2,
        title: 'Xâm nhập',
        turns: 'Lượt 5–9',
        objective:
          'Thu thập ít nhất 2–3 Manh mối về Lõi Ký Ức, chọn phe đồng minh (GhostNet hoặc Hội Tín đồ Công nghệ) và đối mặt với sự phản bội.',
      },
      {
        act: 3,
        title: 'Đột kích Tháp Aegis',
        turns: 'Lượt 10–14',
        objective: 'Đưa ra quyết định cuối cùng trước Lõi Ký Ức.',
      },
    ],
    endings: [
      {
        type: 'TRUE',
        title: 'Bình minh Tự do',
        condition:
          'Thu thập đủ manh mối và phá hủy thành công Lõi Aegis, giải phóng thành phố.',
      },
      {
        type: 'DARK',
        title: 'Vị thần Mới',
        condition:
          'Hợp nhất ý thức với Aegis, trở thành kẻ thống trị mới của Neo-Saigon.',
      },
      {
        type: 'SECRET',
        title: 'Ngoài Vùng Mô Phỏng',
        condition:
          'Sở hữu Mảnh Mã Ngoài Mô Phỏng và tự ngắt kết nối ra thế giới thật.',
      },
      {
        type: 'BAD',
        title: 'Xóa Sổ',
        condition:
          'HP hoặc Sanity về 0, bị Enforcers bắt hoặc mất hoàn toàn ký ức.',
      },
    ],
    classes: [
      {
        id: 'ghost_hacker',
        name: 'Hacker Bóng Ma (GhostNet)',
        startingItem: 'Thiết bị bẻ khóa',
        bonus: 'Dễ thành công khi hack hệ thống và xâm nhập mạng bảo mật.',
        keywords: ['hack', 'bẻ khóa', 'mạng', 'hệ thống', 'phá sóng', 'dữ liệu', 'camera', 'drone'],
      },
      {
        id: 'ex_mercenary',
        name: 'Lính Đánh Thuê Cũ',
        startingItem: 'Súng điện từ',
        bonus: 'Lợi thế trong chiến đấu trực diện và xử lý tình huống bạo lực.',
        keywords: ['bắn', 'chiến đấu', 'tấn công', 'đánh', 'súng', 'né', 'chạy', 'vũ khí'],
      },
      {
        id: 'black_market_doc',
        name: 'Bác Sĩ Chợ Đen',
        startingItem: 'Ống tiêm Nano',
        bonus: 'Có thể tự hồi HP tốt hơn và am hiểu cấy ghép sinh học.',
        keywords: ['chữa', 'tiêm', 'chip', 'sinh học', 'y tế', 'khám', 'thuốc', 'nano'],
      },
      {
        id: 'ex_aegis_agent',
        name: 'Cựu Đặc Vụ Aegis',
        startingItem: 'Thẻ từ cấp 1',
        bonus: 'Am hiểu cấu trúc Tháp Aegis và giao thức của Enforcers.',
        keywords: ['aegis', 'thẻ từ', 'giả dạng', 'thuyết phục', 'cảnh sát', 'enforcer', 'tháp', 'mật mã'],
      },
    ],
    perks: [
      'Phản xạ cơ giới (+15% né đòn)',
      'Giao tiếp khéo léo',
      'Mắt quét nhiệt',
      'May mắn trời ban',
      'Tinh thần thép',
      'Giác quan thứ 6',
    ],
    flaws: [
      'Truy nã toàn thành phố',
      'Lỗi chip thần kinh (dễ tụt Sanity)',
      'Dị ứng thuốc kích thích',
      'Nợ máu băng đảng',
      'Ám ảnh quá khứ',
      'Không tin tưởng ai',
    ],
  },

  SCHOOL: {
    id: 'SCHOOL',
    title: 'HỌC VIỆN NHẬT THỰC',
    subtitle: 'Học đường Bí ẩn / Siêu nhiên',
    genre: 'Kinh dị Tâm lý / Vòng lặp Thời gian / Siêu nhiên',
    summary:
      'Học viện Nội trú Nhật Thực là ngôi trường cổ kính tách biệt trên đỉnh đồi. Cứ đúng 00:00 đêm, hành lang tầng 4 biến mất và nhiều học sinh dần quên đi tên của chính mình. Bạn phát hiện mình đang bị kẹt trong một vòng lặp thời gian kéo dài đến kỳ Nhật thực toàn phần.',
    startingLocation: 'Ký Túc Xá Cánh Tây - 23:55',
    threatLabel: 'Độ che phủ Nhật Thực',
    secretKeyName: 'Thẻ Học Sinh Năm 2016',
    acts: [
      {
        act: 1,
        title: 'Dị thường',
        turns: 'Lượt 1–4',
        objective:
          'Chứng kiến hiện tượng siêu nhiên đầu tiên lúc nửa đêm và tìm thấy quyển nhật ký từ 10 năm trước.',
      },
      {
        act: 2,
        title: 'Truy tìm Sự thật',
        turns: 'Lượt 5–9',
        objective:
          'Khám phá các phòng bị niêm phong (Thư viện cổ, Phòng y tế, Tháp đồng hồ) và thu thập manh mối về vụ mất tích năm xưa.',
      },
      {
        act: 3,
        title: 'Đêm Nhật Thực',
        turns: 'Lượt 10–14',
        objective:
          'Đối mặt với thực thể cai quản vòng lặp tại Tầng 4 để phá vỡ lời nguyền.',
      },
    ],
    endings: [
      {
        type: 'TRUE',
        title: 'Phá Vỡ Vòng Lặp',
        condition:
          'Giải mã trọn vẹn vụ án 10 năm trước, hóa giải lời nguyền và đón bình minh thật sự.',
      },
      {
        type: 'DARK',
        title: 'Người Gác Đêm',
        condition:
          'Hy sinh ở lại tầng 4 để những học sinh khác được thoát ra.',
      },
      {
        type: 'SECRET',
        title: 'Ký Ức Nguyên Bản',
        condition:
          'Tìm ra Thẻ Học Sinh Năm 2016, nhận ra sự thật về chính mình và tự giải thoát linh hồn.',
      },
      {
        type: 'BAD',
        title: 'Quên Lãng',
        condition:
          'HP hoặc Sanity về 0, trở thành một bóng ma không tên lang thang trong trường.',
      },
    ],
    classes: [
      {
        id: 'transfer_student',
        name: 'Học Sinh Chuyển Trường',
        startingItem: 'Đèn pin cũ',
        bonus: 'Không bị ảnh hưởng bởi định kiến và quy tắc ngầm của trường.',
        keywords: ['soi', 'đèn pin', 'quan sát', 'tìm kiếm', 'hỏi', 'khám phá'],
      },
      {
        id: 'student_council',
        name: 'Thành Viên Hội Học Sinh',
        startingItem: 'Chìa khóa vạn năng',
        bonus: 'Biết nhiều lối đi tắt và lịch trực của giám thị.',
        keywords: ['mở khóa', 'chìa khóa', 'lối tắt', 'cửa', 'phòng', 'giám thị'],
      },
      {
        id: 'occult_club_pres',
        name: 'Chủ Nhiệm CLB Huyền Học',
        startingItem: 'Bùa hộ mệnh',
        bonus: 'Giảm sát thương tinh thần (Sanity) khi đối mặt thực thể siêu nhiên.',
        keywords: ['bùa', 'nghi lễ', 'linh hồn', 'bóng ma', 'nguyền', 'siêu nhiên', 'cầu'],
      },
      {
        id: 'night_librarian',
        name: 'Thủ Thư Ca Đêm',
        startingItem: 'Sổ tay ghi chép cổ',
        bonus: 'Dễ tìm ra manh mối ẩn trong tài liệu và hồ sơ cũ.',
        keywords: ['đọc', 'sách', 'nhật ký', 'hồ sơ', 'thư viện', 'giải mã', 'sổ tay'],
      },
    ],
    perks: [
      'Trí nhớ siêu phàm',
      'Bước chân không tiếng động',
      'Thính giác nhạy bén',
      'Bình tĩnh trước nỗi sợ',
      'Được động vật yêu quý',
      'Nhìn thấy hào quang',
    ],
    flaws: [
      'Sợ bóng tối (dễ tụt Sanity)',
      'Hay gặp ảo giác',
      'Sức khỏe yếu',
      'Bị Giám thị để mắt',
      'Dễ tin người',
      'Mất ngủ kinh niên',
    ],
  },
};
