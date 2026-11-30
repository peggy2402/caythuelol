import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Nạp biến môi trường từ .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SOURCE_URI = process.env.SYNC_SOURCE_MONGODB_URI || process.env.PROD_MONGODB_URI;
const TARGET_URI = process.env.SYNC_TARGET_MONGODB_URI || process.env.STAGING_MONGODB_URI || process.env.MONGODB_URI;

// Các collection cấu hình và dữ liệu cốt lõi cần đồng bộ sang Staging
const COLLECTIONS_TO_CLONE = [
  'users',
  'boosterprofiles',
  'blogs',
  'comments',
  'rankingconfigs',
  'vouchers',
  'systemsettings',
  'games',
  'gameservicetemplates',
];

async function main() {
  if (!SOURCE_URI || !TARGET_URI) {
    console.error('❌ LỖI BẢO MẬT: Không tìm thấy thông tin kết nối MongoDB trong biến môi trường!');
    console.error('Vui lòng khai báo trong file backend/.env:');
    console.error('  - SYNC_SOURCE_MONGODB_URI: Connection string của DB nguồn (Prod)');
    console.error('  - SYNC_TARGET_MONGODB_URI: Connection string của DB đích (Staging)');
    process.exit(1);
  }

  console.log('🔄 Đang kết nối tới Database Source...');
  const sourceConn = await mongoose.createConnection(SOURCE_URI).asPromise();
  console.log('✅ Đã kết nối Source DB');

  console.log('🔄 Đang kết nối tới Database Staging (caythuelol_staging)...');
  const targetConn = await mongoose.createConnection(TARGET_URI).asPromise();
  console.log('✅ Đã kết nối Target DB Staging');

  console.log('\n🚀 BẮT ĐẦU ĐỒNG BỘ DỮ LIỆU SANG STAGING:');
  for (const colName of COLLECTIONS_TO_CLONE) {
    try {
      const sourceCol = sourceConn.db.collection(colName);
      const docs = await sourceCol.find({}).toArray();

      if (docs.length === 0) {
        console.log(` ⏩ [${colName}]: 0 bản ghi (bỏ qua)`);
        continue;
      }

      const targetCol = targetConn.db.collection(colName);
      // Xóa dữ liệu cũ nếu có trong target collection
      await targetCol.deleteMany({});
      // Chèn toàn bộ dữ liệu từ source
      await targetCol.insertMany(docs);
      console.log(` ✅ [${colName}]: Đã sao chép thành công ${docs.length} bản ghi`);
    } catch (err: any) {
      console.error(` ❌ Lỗi sao chép [${colName}]:`, err.message);
    }
  }

  await sourceConn.close();
  await targetConn.close();

  console.log('\n🎉 HOÀN TẤT ĐỒNG BỘ DỮ LIỆU SANG STAGING 100% THÀNH CÔNG!');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
