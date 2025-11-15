import * as SQLite from 'expo-sqlite';
import { Habit } from '../types/Habit';

const DB_NAME = 'habits.db';

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Mở kết nối database
 */
export const openDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  
  db = await SQLite.openDatabaseAsync(DB_NAME);
  return db;
};

/**
 * Tạo bảng habits nếu chưa tồn tại
 */
export const createTable = async (): Promise<void> => {
  const database = await openDatabase();
  
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      active INTEGER DEFAULT 1,
      done_today INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);
  
  console.log('✅ Bảng habits đã được tạo hoặc đã tồn tại');
};

/**
 * Kiểm tra xem bảng có dữ liệu chưa
 */
export const isTableEmpty = async (): Promise<boolean> => {
  const database = await openDatabase();
  
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM habits'
  );
  
  return result ? result.count === 0 : true;
};

/**
 * Seed dữ liệu mẫu
 */
export const seedData = async (): Promise<void> => {
  const database = await openDatabase();
  
  const sampleHabits = [
    {
      title: 'Uống 2 lít nước',
      description: 'Uống đủ 2 lít nước mỗi ngày để đảm bảo sức khỏe',
      active: 1,
      done_today: 0,
      created_at: Date.now()
    },
    {
      title: 'Đi bộ 15 phút',
      description: 'Đi bộ ít nhất 15 phút mỗi ngày để cải thiện sức khỏe tim mạch',
      active: 1,
      done_today: 0,
      created_at: Date.now()
    },
    {
      title: 'Đọc sách 30 phút',
      description: 'Dành thời gian đọc sách để phát triển bản thân',
      active: 1,
      done_today: 0,
      created_at: Date.now()
    }
  ];
  
  for (const habit of sampleHabits) {
    await database.runAsync(
      `INSERT INTO habits (title, description, active, done_today, created_at) 
       VALUES (?, ?, ?, ?, ?)`,
      [habit.title, habit.description, habit.active, habit.done_today, habit.created_at]
    );
  }
  
  console.log('✅ Đã seed dữ liệu mẫu thành công');
};

/**
 * Khởi tạo database: tạo bảng và seed dữ liệu nếu cần
 */
export const initDatabase = async (): Promise<void> => {
  try {
    console.log('🔄 Đang khởi tạo database...');
    
    // Tạo bảng
    await createTable();
    
    // Kiểm tra và seed dữ liệu nếu bảng trống
    const isEmpty = await isTableEmpty();
    if (isEmpty) {
      console.log('📝 Bảng trống, đang seed dữ liệu mẫu...');
      await seedData();
    } else {
      console.log('ℹ️ Bảng đã có dữ liệu, bỏ qua seed');
    }
    
    console.log('✅ Khởi tạo database hoàn tất');
  } catch (error) {
    console.error('❌ Lỗi khi khởi tạo database:', error);
    throw error;
  }
};

/**
 * Lấy tất cả habits
 */
export const getAllHabits = async (): Promise<Habit[]> => {
  const database = await openDatabase();
  const habits = await database.getAllAsync<Habit>('SELECT * FROM habits ORDER BY created_at DESC');
  return habits;
};

/**
 * Thêm habit mới
 */
export const addHabit = async (title: string, description: string | null): Promise<void> => {
  const database = await openDatabase();
  await database.runAsync(
    `INSERT INTO habits (title, description, active, done_today, created_at) 
     VALUES (?, ?, 1, 0, ?)`,
    [title, description, Date.now()]
  );
};

/**
 * Cập nhật trạng thái done_today
 */
export const updateHabitDoneToday = async (id: number, doneToday: number): Promise<void> => {
  const database = await openDatabase();
  await database.runAsync(
    'UPDATE habits SET done_today = ? WHERE id = ?',
    [doneToday, id]
  );
};

/**
 * Cập nhật thông tin thói quen
 */
export const updateHabit = async (id: number, title: string, description: string | null): Promise<void> => {
  const database = await openDatabase();
  await database.runAsync(
    'UPDATE habits SET title = ?, description = ? WHERE id = ?',
    [title, description, id]
  );
};

/**
 * Xóa habit
 */
export const deleteHabit = async (id: number): Promise<void> => {
  const database = await openDatabase();
  await database.runAsync('DELETE FROM habits WHERE id = ?', [id]);
};

/**
 * Cập nhật trạng thái active
 */
export const updateHabitActive = async (id: number, active: number): Promise<void> => {
  const database = await openDatabase();
  await database.runAsync(
    'UPDATE habits SET active = ? WHERE id = ?',
    [active, id]
  );
};
