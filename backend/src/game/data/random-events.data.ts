import { WorldId } from '../game.types';

export interface RandomEventDef {
  id: string;
  description: string;
}

export const RANDOM_EVENTS: Record<WorldId, RandomEventDef[]> = {
  SCIFI: [
    {
      id: 'scifi_1',
      description: 'Mất điện toàn khu vực trong 60 giây, đèn khẩn cấp bật đỏ.',
    },
    {
      id: 'scifi_2',
      description:
        'Gặp một thương nhân chợ đen bán vật phẩm bí ẩn đổi lấy HP hoặc đồ cũ.',
    },
    {
      id: 'scifi_3',
      description: 'Drone trinh sát của Aegis bất ngờ quét qua khu vực.',
    },
    {
      id: 'scifi_4',
      description:
        'Một vết nứt không gian nhỏ xuất hiện, làm méo mó âm thanh và ký ức.',
    },
    {
      id: 'scifi_5',
      description:
        'Nhặt được một thẻ nhớ bị hỏng chứa đoạn ghi âm cầu cứu.',
    },
    {
      id: 'scifi_6',
      description:
        'Bị một nhóm cướp công nghệ chặn đường đòi "phí bảo kê".',
    },
    {
      id: 'scifi_7',
      description:
        'Hệ thống loa thành phố phát thông báo truy nã chính tên của bạn.',
    },
    {
      id: 'scifi_8',
      description: 'Một NPC đồng minh bất ngờ đề nghị trao đổi bí mật.',
    },
    {
      id: 'scifi_9',
      description: 'Mưa axit bất ngờ đổ xuống, buộc phải tìm chỗ trú ẩn ngay.',
    },
    {
      id: 'scifi_10',
      description:
        'Tìm thấy một máy bán hàng tự động bị lỗi, có thể hack để lấy đồ hồi máu.',
    },
  ],
  SCHOOL: [
    {
      id: 'school_1',
      description:
        'Tiếng chuông trường bất ngờ vang lên lúc nửa đêm dù không có ai kéo.',
    },
    {
      id: 'school_2',
      description: 'Tất cả đồng hồ trong phòng đồng loạt quay ngược 15 phút.',
    },
    {
      id: 'school_3',
      description:
        'Một bóng trắng lướt qua cuối hành lang, để lại một mẩu giấy viết tay.',
    },
    {
      id: 'school_4',
      description:
        'Đèn hành lang nhấp nháy rồi tắt ngấm, nhiệt độ giảm đột ngột.',
    },
    {
      id: 'school_5',
      description:
        'Một học sinh cùng lớp xuất hiện nhưng không hề nhớ mặt bạn.',
    },
    {
      id: 'school_6',
      description:
        'Tìm thấy một tủ đồ bị khóa lỏng chứa vật phẩm y tế hoặc nhật ký cũ.',
    },
    {
      id: 'school_7',
      description:
        'Tiếng bước chân nặng nề của Bóng ma Giám thị tiến lại gần.',
    },
    {
      id: 'school_8',
      description:
        'Cánh cửa phía sau lưng bất ngờ biến mất, chỉ còn lại bức tường gạch.',
    },
    {
      id: 'school_9',
      description:
        'Nghe thấy tiếng đàn piano vang lên từ phòng nhạc đã đóng cửa 10 năm.',
    },
    {
      id: 'school_10',
      description: 'Một con mèo đen dẫn đường tới một căn phòng bí mật.',
    },
  ],
};
