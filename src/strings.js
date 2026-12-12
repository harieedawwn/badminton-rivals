// Every UI string (Vietnamese). Glossary locked in docs/spec/blueprint_vi.md §2. No literals in components.
export const TITLE = 'Badminton: Rivals';

export const S = {
  title: TITLE,
  menu: {
    online: 'Đấu Online', bot: 'Đấu Bot', practice: 'Tập luyện',
    upgrade: 'Nâng cấp', skills: 'Skills', locker: 'Tủ đồ', settings: 'Cài đặt',
  },
  match: { pause: 'Tạm dừng', replay: 'Chơi lại', lobby: 'Về sảnh', serve: 'Giao cầu' },
  online: {
    normal: 'Đấu thường', noSkill: 'Không sử dụng skill',
    createRoom: 'Tạo phòng', joinRoom: 'Vào phòng', matchmaking: 'Ghép trận',
    title: 'Đấu Online', code: 'Mã phòng', copy: 'Sao chép', copied: 'Đã chép', join: 'Vào',
    waiting: 'Đang chờ đối thủ vào phòng…', connecting: 'Đang kết nối…', hostMode: 'Chủ phòng chọn',
    notFound: 'Không tìm thấy phòng', full: 'Phòng đã đủ người', netError: 'Không kết nối được, thử lại nhé',
    left: 'Đối thủ đã thoát', reconnecting: 'Đối thủ mất kết nối, đang chờ…',
    version: 'Hai máy đang dùng bản khác nhau, hãy tải lại trang', earned: 'Nhận',
  },
  callout: {
    smash: 'Đập', jumpSmash: 'Nhảy đập', clear: 'Phông cầu', drop: 'Bỏ nhỏ', drive: 'Tạt ngang',
    save: 'Cứu cầu', out: 'Ra ngoài', net: 'Chạm lưới', switchServe: 'Đổi giao',
    setPoint: 'Điểm set', matchPoint: 'Điểm trận',
  },
  currency: 'Xu',
  settings: {
    batterySaver: 'Tiết kiệm pin', devMode: 'Dev Mode', fullscreen: 'Toàn màn hình', on: 'Bật', off: 'Tắt',
    graphics: 'Đồ họa', gfx: { L: 'Thấp', M: 'Trung bình', H: 'Cao' },
    network: 'Kết nối', net: { p2p: 'Chung mạng', relay: 'Khác mạng' },
    netHint: { p2p: 'Độ trễ thấp nhất, hai máy nên cùng Wi-Fi', relay: 'Qua máy chủ trung chuyển, chơi được khác mạng' },
    noRelay: 'Chưa cài máy chủ trung chuyển',
  },
  rotate: 'Xoay dọc để chơi',
  controls: { jump: 'Nhảy', move: 'Di chuyển', swing: 'Kéo rồi thả để đánh', skill: 'Skill', pause: 'Dừng' },
  layout: { entry: 'Tùy chỉnh nút', title: 'Tùy chỉnh nút', reset: 'Mặc định', save: 'Lưu', hint: 'Kéo từng nút tới chỗ ngón tay cậu thoải mái', swingShort: 'Đánh' },
  hud: { you: 'Bạn', bot: 'Bot', win: 'Thắng', lose: 'Thua' },
  bot: { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó', expert: 'Cao thủ' },
  stats: { power: 'Lực tay', speed: 'Tốc độ', stamina: 'Thể lực', wrist: 'Cổ tay' },
  practice: {
    bot: 'Bot', still: 'Đứng yên', chase: 'Di chuyển đỡ cầu', lob: 'Bắn cầu bổng tập đập',
    instantStamina: 'Hồi Thể lực tức thì', instantCooldown: 'Hồi chiêu tức thì', skill: 'Skill',
    panel: 'Tập luyện',
  },
  skillStarter: 'Tên lửa gió',
  enterName: 'Tên hiển thị',
};

export const T = {
  start: 'Bắt đầu', nameHint: 'Nhập 2–16 ký tự', back: 'Quay lại', close: 'Đóng',
  buy: 'Mua', owned: 'Đã mở', equipped: 'Đang dùng', equip: 'Dùng', max: 'Tối đa', level: 'Cấp',
  tiers: { normal: 'Normal', rare: 'Rare', master: 'Master', legendary: 'Legendary' },
  noSkillChoice: 'Không sử dụng skill',
  skillNames: {
    wind: 'Tên lửa gió', robot: 'Robot', flash: 'Flash', giant: 'Vợt khổng lồ', endless: 'Vô hạn thể lực',
    fire: 'Cầu lửa', mirage: 'Ảo ảnh', chant: 'Đầu xạ Chú pháp', void: 'Void Badminton',
  },
  looks: ['Ngoại hình 1', 'Ngoại hình 2', 'Ngoại hình 3', 'Ngoại hình 4', 'Ngoại hình 5', 'Ngoại hình 6'],
  settingsTitle: 'Cài đặt', volume: 'Âm lượng',
  animStyle: { title: 'Kiểu động tác', natural: 'Tự nhiên', dynamic: 'Năng động', gentle: 'Nhẹ nhàng' },
  botSetup: { title: 'Đấu Bot', level: 'Độ khó', points: 'Điểm thắng', play: 'Vào trận' },
  menuHint: 'Chào',
};
