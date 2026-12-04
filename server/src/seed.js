// 演示数据初始化脚本
// 用法：在 server 目录执行 npm run seed
// 说明：脚本幂等，重复执行不会产生重复数据
//   阶段 0：管理员与演示用户账号（admin/admin123、demo/demo123）
//   阶段 2：12 条演示商品（相机 5 / 胶卷 4 / 配件 3）+ 检测项 + 商品图，
//           字段与前台 mock 数据一致，图片位于 /uploads/products/
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'jiuguangji',
  charset: 'utf8mb4',
});

// 演示账号：管理员 admin/admin123，普通用户 demo/demo123
async function seedAccounts() {
  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM `user`');
  if (rows[0].cnt > 0) {
    console.log('用户表已有数据，跳过账号初始化');
    return;
  }
  const adminHash = await bcrypt.hash('admin123', 10);
  const demoHash = await bcrypt.hash('demo123', 10);
  await pool.query(
    `INSERT INTO \`user\` (username, password_hash, role, email) VALUES
     ('admin', ?, 'admin', 'admin@jiuguangji.com'),
     ('demo', ?, 'user', 'demo@jiuguangji.com')`,
    [adminHash, demoHash]
  );
  console.log('✔ 演示账号已初始化：admin / admin123（管理员）、demo / demo123（普通用户）');
}

// 12 条演示商品：字段对齐 product 表，垂直属性非对应品类一律 null
// 库存留梯度值：商品 1 仅 1 件，供阶段 3 超卖测试
const products = [
  {
    product_id: 1, category_id: 1, product_type: 'camera',
    title: '尼康 FM2 机械胶片单反相机（99 新，快门仅 1.2 万次）',
    brand: '尼康', model: 'FM2', price: 2680, stock: 1,
    frame_format: '135', shutter_count: 12345, shutter_status: 'normal',
    condition_grade_code: '99new', source: 'merchant_checked',
    detect_summary: '全机经商家逐项验货：快门各档速度正常，测光精准，皮腔完好无漏光。附原包装与说明书，适合收藏与日常使用。',
    created_at: '2026-11-12 10:00:00', updated_at: '2026-11-18 09:30:00',
    images: ['/uploads/products/p1-1.jpg', '/uploads/products/p1-2.jpg', '/uploads/products/p1-3.jpg'],
    items: [
      ['快门', 'normal', '各档速度正常'],
      ['测光', 'normal', null],
      ['取景器', 'normal', '微尘，不影响取景'],
      ['对焦', 'normal', null],
      ['漏光', 'normal', '皮腔完好'],
      ['外观', 'normal', '近乎全新'],
    ],
  },
  {
    product_id: 2, category_id: 1, product_type: 'camera',
    title: '佳能 AE-1 胶片单反相机（95 新，配 FD 50mm 镜头）',
    brand: '佳能', model: 'AE-1', price: 1580, stock: 3,
    frame_format: '135', shutter_count: 28410, shutter_status: 'normal',
    condition_grade_code: '95new', source: 'personal',
    detect_summary: '个人自用机器，极轻微使用痕迹。快门测光正常，反光板干净，附机身盖与肩带。',
    created_at: '2026-11-14 15:20:00', updated_at: '2026-11-17 11:00:00',
    images: ['/uploads/products/p2-1.jpg', '/uploads/products/p2-2.jpg', '/uploads/products/p2-3.jpg'],
    items: [
      ['快门', 'normal', null],
      ['测光', 'normal', '需配 6V 电池'],
      ['取景器', 'normal', null],
      ['对焦', 'normal', null],
      ['漏光', 'normal', '后盖海绵已换新'],
      ['外观', 'normal', '极轻微使用痕迹'],
    ],
  },
  {
    product_id: 3, category_id: 1, product_type: 'camera',
    title: '宾得 67 中画幅单反相机（9 新，120 画幅）',
    brand: '宾得', model: '67', price: 4980, stock: 2,
    frame_format: '120', shutter_count: 15420, shutter_status: 'slow',
    condition_grade_code: '9new', source: 'merchant_checked',
    detect_summary: '机身整体成色良好，快门 1/30 以下低速档略偏慢，日常拍摄影响有限，介意慎拍。',
    created_at: '2026-11-10 09:00:00', updated_at: '2026-11-16 16:40:00',
    images: ['/uploads/products/p3-1.jpg', '/uploads/products/p3-2.jpg', '/uploads/products/p3-3.jpg'],
    items: [
      ['快门', 'abnormal', '低速档偏慢约 1/3 档'],
      ['测光', 'normal', null],
      ['取景器', 'normal', null],
      ['对焦', 'normal', null],
      ['漏光', 'normal', null],
      ['外观', 'normal', '正常使用痕迹，轻微划痕'],
    ],
  },
  {
    product_id: 4, category_id: 1, product_type: 'camera',
    title: '徕卡 M3 旁轴相机（85 新，经典双拨机身）',
    brand: '徕卡', model: 'M3', price: 12800, stock: 2,
    frame_format: '135', shutter_count: null, shutter_status: 'abnormal',
    condition_grade_code: '85new', source: 'personal',
    detect_summary: '收藏级机身，外观有明显岁月痕迹。快门核心档位可用，测光机构未测（以未检计），建议搭配外置测光表使用。',
    created_at: '2026-11-08 14:00:00', updated_at: '2026-11-15 10:10:00',
    images: ['/uploads/products/p4-1.jpg', '/uploads/products/p4-2.jpg', '/uploads/products/p4-3.jpg'],
    items: [
      ['快门', 'abnormal', '1/1000 档偏快'],
      ['测光', 'untested', '本机无内测光'],
      ['取景器', 'normal', '黄斑清晰'],
      ['对焦', 'normal', null],
      ['漏光', 'normal', null],
      ['外观', 'normal', '明显使用痕迹，局部磨损'],
    ],
  },
  {
    product_id: 5, category_id: 1, product_type: 'camera',
    title: '宝丽来 SX-70 拍立得相机（8 新，一代经典）',
    brand: '宝丽来', model: 'SX-70', price: 1280, stock: 4,
    frame_format: 'instant', shutter_count: null, shutter_status: 'normal',
    condition_grade_code: '8new', source: 'personal',
    detect_summary: '机身较多磨损与掉漆，出片正常。折叠机构顺畅，附原装皮盒。',
    created_at: '2026-11-06 11:30:00', updated_at: '2026-11-13 15:00:00',
    images: ['/uploads/products/p5-1.jpg', '/uploads/products/p5-2.jpg', '/uploads/products/p5-3.jpg'],
    items: [
      ['快门', 'normal', null],
      ['测光', 'normal', null],
      ['取景器', 'normal', null],
      ['对焦', 'normal', null],
      ['漏光', 'normal', '皮腔完好'],
      ['外观', 'normal', '较多磨损与掉漆'],
    ],
  },
  {
    product_id: 6, category_id: 2, product_type: 'film',
    title: '柯达 Portra 400 专业彩色负片（135，36 张）',
    brand: '柯达', model: null, price: 88, stock: 50,
    frame_format: '135', iso: 400, expiry_date: '2027-05-31',
    storage_note: '冷藏保存，拍摄前提前 1 小时回温',
    condition_grade_code: null, source: null, detect_summary: null,
    shutter_count: null, shutter_status: null,
    accessory_type: null, compatible_model: null, is_new: null,
    created_at: '2026-11-15 08:00:00', updated_at: '2026-11-18 08:00:00',
    images: ['/uploads/products/p6-1.jpg', '/uploads/products/p6-2.jpg'],
    items: [],
  },
  {
    product_id: 7, category_id: 2, product_type: 'film',
    title: '伊尔福 HP5 Plus 400 黑白负片（135，36 张）',
    brand: '伊尔福', model: null, price: 52, stock: 40,
    frame_format: '135', iso: 400, expiry_date: '2026-11-30',
    storage_note: '常温避光保存即可',
    condition_grade_code: null, source: null, detect_summary: null,
    shutter_count: null, shutter_status: null,
    accessory_type: null, compatible_model: null, is_new: null,
    created_at: '2026-11-13 13:40:00', updated_at: '2026-11-16 09:00:00',
    images: ['/uploads/products/p7-1.jpg', '/uploads/products/p7-2.jpg'],
    items: [],
  },
  {
    product_id: 8, category_id: 2, product_type: 'film',
    title: '柯达 Gold 200 彩色负片（135，36 张）',
    brand: '柯达', model: null, price: 62, stock: 60,
    frame_format: '135', iso: 200, expiry_date: '2027-03-31',
    storage_note: '常温避光保存，避免高温潮湿',
    condition_grade_code: null, source: null, detect_summary: null,
    shutter_count: null, shutter_status: null,
    accessory_type: null, compatible_model: null, is_new: null,
    created_at: '2026-11-16 10:20:00', updated_at: '2026-11-17 14:00:00',
    images: ['/uploads/products/p8-1.jpg', '/uploads/products/p8-2.jpg'],
    items: [],
  },
  {
    product_id: 9, category_id: 2, product_type: 'film',
    title: '富士 Velvia 100 反转片（120，6×7 十张）',
    brand: '富士', model: null, price: 95, stock: 12,
    frame_format: '120', iso: 100, expiry_date: '2026-08-31',
    storage_note: '冷藏保存，全程冷链运输',
    condition_grade_code: null, source: null, detect_summary: null,
    shutter_count: null, shutter_status: null,
    accessory_type: null, compatible_model: null, is_new: null,
    created_at: '2026-11-09 16:50:00', updated_at: '2026-11-14 10:30:00',
    // 实拍图待补：暂用复古 SVG 占位图，换图后仅需更新路径
    images: ['/uploads/products/p9-1.svg', '/uploads/products/p9-2.svg'],
    items: [],
  },
  {
    product_id: 10, category_id: 3, product_type: 'accessory',
    title: '佳能 FD 50mm f/1.4 定焦镜头（95 新）',
    brand: '佳能', model: null, price: 680, stock: 2,
    accessory_type: '镜头', compatible_model: '佳能 FD 卡口系列（AE-1 / FTb 等）',
    is_new: 0, condition_grade_code: '95new',
    frame_format: null, shutter_count: null, shutter_status: null,
    source: null, detect_summary: null,
    iso: null, expiry_date: null, storage_note: null,
    created_at: '2026-11-11 12:00:00', updated_at: '2026-11-16 15:20:00',
    images: ['/uploads/products/p10-1.jpg', '/uploads/products/p10-2.jpg', '/uploads/products/p10-3.jpg'],
    items: [],
  },
  {
    product_id: 11, category_id: 3, product_type: 'accessory',
    title: '美兹 Metz 45 CL-4 手柄闪光灯（9 新）',
    brand: '美兹', model: null, price: 420, stock: 3,
    accessory_type: '闪光灯', compatible_model: '通用热靴（各品牌胶片单反）',
    is_new: 0, condition_grade_code: '9new',
    frame_format: null, shutter_count: null, shutter_status: null,
    source: null, detect_summary: null,
    iso: null, expiry_date: null, storage_note: null,
    created_at: '2026-11-07 17:10:00', updated_at: '2026-11-15 11:40:00',
    images: ['/uploads/products/p11-1.jpg'],
    items: [],
  },
  {
    product_id: 12, category_id: 3, product_type: 'accessory',
    title: '手工植鞣革真皮相机肩带（全新，通用型）',
    brand: '旧光集定制', model: null, price: 128, stock: 30,
    accessory_type: '肩带', compatible_model: '通用（两侧耳扣）',
    is_new: 1, condition_grade_code: null,
    frame_format: null, shutter_count: null, shutter_status: null,
    source: null, detect_summary: null,
    iso: null, expiry_date: null, storage_note: null,
    created_at: '2026-11-17 09:10:00', updated_at: '2026-11-17 09:10:00',
    images: ['/uploads/products/p12-1.jpg'],
    items: [],
  },
];

const PRODUCT_COLS = [
  'product_id', 'category_id', 'product_type', 'title', 'brand', 'model',
  'main_image', 'price', 'stock', 'status',
  'frame_format', 'shutter_count', 'shutter_status', 'condition_grade_code',
  'source', 'detect_summary', 'iso', 'expiry_date', 'storage_note',
  'accessory_type', 'compatible_model', 'is_new', 'created_at', 'updated_at',
];

async function seedProducts() {
  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM product');
  if (rows[0].cnt > 0) {
    console.log('商品表已有数据，跳过商品初始化');
    return;
  }

  for (const p of products) {
    await pool.query(
      `INSERT INTO product (${PRODUCT_COLS.join(', ')}) VALUES (${PRODUCT_COLS.map(() => '?').join(', ')})`,
      PRODUCT_COLS.map((col) =>
        col === 'main_image' ? p.images[0]
        : col === 'status' ? 'on_sale'
        : p[col] !== undefined ? p[col] : null
      )
    );
    for (let i = 0; i < p.images.length; i++) {
      await pool.query(
        'INSERT INTO product_image (product_id, url, sort) VALUES (?, ?, ?)',
        [p.product_id, p.images[i], i + 1]
      );
    }
    for (const [item_name, result, note] of p.items) {
      await pool.query(
        'INSERT INTO inspection_item (product_id, item_name, result, note) VALUES (?, ?, ?, ?)',
        [p.product_id, item_name, result, note]
      );
    }
  }
  console.log(`✔ 演示商品已初始化：${products.length} 件（相机 5 / 胶卷 4 / 配件 3）+ 检测项 + 商品图`);
}

async function main() {
  await seedAccounts();
  await seedProducts();
  await pool.end();
}

main().catch((err) => {
  console.error('✘ 初始化失败：', err.message);
  process.exit(1);
});
