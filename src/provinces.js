// The 77 provinces of Thailand. Coordinates are the provincial seat (city hall area).
// Regions follow the six-region geographic system used by the National Research Council.

/** @typedef {{ id: string, th: string, en: string, lat: number, lon: number, region: string }} Province */

/** @type {Province[]} */
export const PROVINCES = [
  // Central
  { id: 'bangkok', th: 'กรุงเทพมหานคร', en: 'Bangkok', lat: 13.7563, lon: 100.5018, region: 'central' },
  { id: 'samut-prakan', th: 'สมุทรปราการ', en: 'Samut Prakan', lat: 13.5991, lon: 100.5998, region: 'central' },
  { id: 'nonthaburi', th: 'นนทบุรี', en: 'Nonthaburi', lat: 13.8621, lon: 100.5144, region: 'central' },
  { id: 'pathum-thani', th: 'ปทุมธานี', en: 'Pathum Thani', lat: 14.0208, lon: 100.525, region: 'central' },
  { id: 'ayutthaya', th: 'พระนครศรีอยุธยา', en: 'Phra Nakhon Si Ayutthaya', lat: 14.3532, lon: 100.5689, region: 'central' },
  { id: 'ang-thong', th: 'อ่างทอง', en: 'Ang Thong', lat: 14.5896, lon: 100.455, region: 'central' },
  { id: 'lopburi', th: 'ลพบุรี', en: 'Lopburi', lat: 14.7995, lon: 100.6534, region: 'central' },
  { id: 'sing-buri', th: 'สิงห์บุรี', en: 'Sing Buri', lat: 14.8936, lon: 100.3967, region: 'central' },
  { id: 'chai-nat', th: 'ชัยนาท', en: 'Chai Nat', lat: 15.1852, lon: 100.1251, region: 'central' },
  { id: 'saraburi', th: 'สระบุรี', en: 'Saraburi', lat: 14.5289, lon: 100.9101, region: 'central' },
  { id: 'nakhon-nayok', th: 'นครนายก', en: 'Nakhon Nayok', lat: 14.2069, lon: 101.213, region: 'central' },
  { id: 'nakhon-pathom', th: 'นครปฐม', en: 'Nakhon Pathom', lat: 13.8199, lon: 100.0621, region: 'central' },
  { id: 'samut-sakhon', th: 'สมุทรสาคร', en: 'Samut Sakhon', lat: 13.5475, lon: 100.2744, region: 'central' },
  { id: 'samut-songkhram', th: 'สมุทรสงคราม', en: 'Samut Songkhram', lat: 13.4098, lon: 100.0023, region: 'central' },
  { id: 'suphan-buri', th: 'สุพรรณบุรี', en: 'Suphan Buri', lat: 14.4745, lon: 100.1177, region: 'central' },
  { id: 'nakhon-sawan', th: 'นครสวรรค์', en: 'Nakhon Sawan', lat: 15.7047, lon: 100.1372, region: 'central' },
  { id: 'uthai-thani', th: 'อุทัยธานี', en: 'Uthai Thani', lat: 15.3835, lon: 100.0246, region: 'central' },
  { id: 'kamphaeng-phet', th: 'กำแพงเพชร', en: 'Kamphaeng Phet', lat: 16.4828, lon: 99.5227, region: 'central' },
  { id: 'phichit', th: 'พิจิตร', en: 'Phichit', lat: 16.4429, lon: 100.3488, region: 'central' },
  { id: 'phitsanulok', th: 'พิษณุโลก', en: 'Phitsanulok', lat: 16.8211, lon: 100.2659, region: 'central' },
  { id: 'sukhothai', th: 'สุโขทัย', en: 'Sukhothai', lat: 17.0056, lon: 99.8264, region: 'central' },
  { id: 'phetchabun', th: 'เพชรบูรณ์', en: 'Phetchabun', lat: 16.419, lon: 101.1606, region: 'central' },

  // East
  { id: 'chonburi', th: 'ชลบุรี', en: 'Chonburi', lat: 13.3611, lon: 100.9847, region: 'east' },
  { id: 'rayong', th: 'ระยอง', en: 'Rayong', lat: 12.6814, lon: 101.2816, region: 'east' },
  { id: 'chanthaburi', th: 'จันทบุรี', en: 'Chanthaburi', lat: 12.6113, lon: 102.1039, region: 'east' },
  { id: 'trat', th: 'ตราด', en: 'Trat', lat: 12.2428, lon: 102.5175, region: 'east' },
  { id: 'chachoengsao', th: 'ฉะเชิงเทรา', en: 'Chachoengsao', lat: 13.6904, lon: 101.0779, region: 'east' },
  { id: 'prachinburi', th: 'ปราจีนบุรี', en: 'Prachinburi', lat: 14.0509, lon: 101.3717, region: 'east' },
  { id: 'sa-kaeo', th: 'สระแก้ว', en: 'Sa Kaeo', lat: 13.824, lon: 102.0646, region: 'east' },

  // West
  { id: 'kanchanaburi', th: 'กาญจนบุรี', en: 'Kanchanaburi', lat: 14.0228, lon: 99.5328, region: 'west' },
  { id: 'ratchaburi', th: 'ราชบุรี', en: 'Ratchaburi', lat: 13.5283, lon: 99.8134, region: 'west' },
  { id: 'phetchaburi', th: 'เพชรบุรี', en: 'Phetchaburi', lat: 13.1119, lon: 99.9398, region: 'west' },
  { id: 'prachuap-khiri-khan', th: 'ประจวบคีรีขันธ์', en: 'Prachuap Khiri Khan', lat: 11.8124, lon: 99.7973, region: 'west' },
  { id: 'tak', th: 'ตาก', en: 'Tak', lat: 16.884, lon: 99.1259, region: 'west' },

  // North
  { id: 'chiang-mai', th: 'เชียงใหม่', en: 'Chiang Mai', lat: 18.7883, lon: 98.9853, region: 'north' },
  { id: 'chiang-rai', th: 'เชียงราย', en: 'Chiang Rai', lat: 19.9105, lon: 99.8406, region: 'north' },
  { id: 'lamphun', th: 'ลำพูน', en: 'Lamphun', lat: 18.5745, lon: 99.0087, region: 'north' },
  { id: 'lampang', th: 'ลำปาง', en: 'Lampang', lat: 18.2888, lon: 99.4909, region: 'north' },
  { id: 'phrae', th: 'แพร่', en: 'Phrae', lat: 18.1445, lon: 100.1403, region: 'north' },
  { id: 'nan', th: 'น่าน', en: 'Nan', lat: 18.7756, lon: 100.773, region: 'north' },
  { id: 'phayao', th: 'พะเยา', en: 'Phayao', lat: 19.1665, lon: 99.9019, region: 'north' },
  { id: 'mae-hong-son', th: 'แม่ฮ่องสอน', en: 'Mae Hong Son', lat: 19.302, lon: 97.9654, region: 'north' },
  { id: 'uttaradit', th: 'อุตรดิตถ์', en: 'Uttaradit', lat: 17.62, lon: 100.0993, region: 'north' },

  // Northeast (Isan)
  { id: 'nakhon-ratchasima', th: 'นครราชสีมา', en: 'Nakhon Ratchasima', lat: 14.9799, lon: 102.0978, region: 'northeast' },
  { id: 'khon-kaen', th: 'ขอนแก่น', en: 'Khon Kaen', lat: 16.4322, lon: 102.8236, region: 'northeast' },
  { id: 'udon-thani', th: 'อุดรธานี', en: 'Udon Thani', lat: 17.4138, lon: 102.787, region: 'northeast' },
  { id: 'ubon-ratchathani', th: 'อุบลราชธานี', en: 'Ubon Ratchathani', lat: 15.2287, lon: 104.8564, region: 'northeast' },
  { id: 'buriram', th: 'บุรีรัมย์', en: 'Buriram', lat: 14.993, lon: 103.1029, region: 'northeast' },
  { id: 'surin', th: 'สุรินทร์', en: 'Surin', lat: 14.8818, lon: 103.4936, region: 'northeast' },
  { id: 'sisaket', th: 'ศรีสะเกษ', en: 'Sisaket', lat: 15.1186, lon: 104.322, region: 'northeast' },
  { id: 'chaiyaphum', th: 'ชัยภูมิ', en: 'Chaiyaphum', lat: 15.8068, lon: 102.0317, region: 'northeast' },
  { id: 'loei', th: 'เลย', en: 'Loei', lat: 17.486, lon: 101.7223, region: 'northeast' },
  { id: 'nong-khai', th: 'หนองคาย', en: 'Nong Khai', lat: 17.8783, lon: 102.7413, region: 'northeast' },
  { id: 'nong-bua-lamphu', th: 'หนองบัวลำภู', en: 'Nong Bua Lamphu', lat: 17.2042, lon: 102.426, region: 'northeast' },
  { id: 'bueng-kan', th: 'บึงกาฬ', en: 'Bueng Kan', lat: 18.3609, lon: 103.6466, region: 'northeast' },
  { id: 'sakon-nakhon', th: 'สกลนคร', en: 'Sakon Nakhon', lat: 17.1546, lon: 104.1348, region: 'northeast' },
  { id: 'nakhon-phanom', th: 'นครพนม', en: 'Nakhon Phanom', lat: 17.392, lon: 104.7695, region: 'northeast' },
  { id: 'mukdahan', th: 'มุกดาหาร', en: 'Mukdahan', lat: 16.542, lon: 104.7235, region: 'northeast' },
  { id: 'kalasin', th: 'กาฬสินธุ์', en: 'Kalasin', lat: 16.4314, lon: 103.5058, region: 'northeast' },
  { id: 'maha-sarakham', th: 'มหาสารคาม', en: 'Maha Sarakham', lat: 16.1851, lon: 103.3027, region: 'northeast' },
  { id: 'roi-et', th: 'ร้อยเอ็ด', en: 'Roi Et', lat: 16.0538, lon: 103.652, region: 'northeast' },
  { id: 'yasothon', th: 'ยโสธร', en: 'Yasothon', lat: 15.7926, lon: 104.1453, region: 'northeast' },
  { id: 'amnat-charoen', th: 'อำนาจเจริญ', en: 'Amnat Charoen', lat: 15.8657, lon: 104.6258, region: 'northeast' },

  // South
  { id: 'chumphon', th: 'ชุมพร', en: 'Chumphon', lat: 10.493, lon: 99.18, region: 'south' },
  { id: 'ranong', th: 'ระนอง', en: 'Ranong', lat: 9.9529, lon: 98.6085, region: 'south' },
  { id: 'surat-thani', th: 'สุราษฎร์ธานี', en: 'Surat Thani', lat: 9.1382, lon: 99.3217, region: 'south' },
  { id: 'phang-nga', th: 'พังงา', en: 'Phang Nga', lat: 8.4501, lon: 98.5255, region: 'south' },
  { id: 'phuket', th: 'ภูเก็ต', en: 'Phuket', lat: 7.8804, lon: 98.3923, region: 'south' },
  { id: 'krabi', th: 'กระบี่', en: 'Krabi', lat: 8.0863, lon: 98.9063, region: 'south' },
  { id: 'nakhon-si-thammarat', th: 'นครศรีธรรมราช', en: 'Nakhon Si Thammarat', lat: 8.4304, lon: 99.9631, region: 'south' },
  { id: 'trang', th: 'ตรัง', en: 'Trang', lat: 7.5645, lon: 99.6239, region: 'south' },
  { id: 'phatthalung', th: 'พัทลุง', en: 'Phatthalung', lat: 7.6167, lon: 100.074, region: 'south' },
  { id: 'satun', th: 'สตูล', en: 'Satun', lat: 6.6238, lon: 100.0674, region: 'south' },
  { id: 'songkhla', th: 'สงขลา', en: 'Songkhla', lat: 7.1898, lon: 100.5954, region: 'south' },
  { id: 'pattani', th: 'ปัตตานี', en: 'Pattani', lat: 6.8696, lon: 101.2502, region: 'south' },
  { id: 'yala', th: 'ยะลา', en: 'Yala', lat: 6.5411, lon: 101.2804, region: 'south' },
  { id: 'narathiwat', th: 'นราธิวาส', en: 'Narathiwat', lat: 6.4255, lon: 101.8253, region: 'south' },
];

export const REGIONS = ['north', 'northeast', 'central', 'east', 'west', 'south'];

/** @param {string} id */
export const provinceById = (id) => PROVINCES.find((p) => p.id === id) ?? null;

/**
 * Search by Thai or English name (case-insensitive, ignores spaces and dashes).
 * Prefix matches rank before substring matches.
 * @param {string} query
 */
export function searchProvinces(query) {
  const norm = (s) => s.toLowerCase().replace(/[\s\-.]/g, '');
  const q = norm(query);
  if (!q) return [...PROVINCES];
  const scored = [];
  for (const p of PROVINCES) {
    const names = [norm(p.en), norm(p.th), p.id.replace(/-/g, '')];
    const prefix = names.some((n) => n.startsWith(q));
    const sub = prefix || names.some((n) => n.includes(q));
    if (sub) scored.push({ p, score: prefix ? 0 : 1 });
  }
  return scored.sort((a, b) => a.score - b.score).map((s) => s.p);
}
