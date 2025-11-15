import { useState, useEffect, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { 
  getAllHabits, 
  addHabit, 
  updateHabit, 
  updateHabitDoneToday, 
  deleteHabit 
} from '../db/database';
import { Habit } from '../types/Habit';

export const useHabits = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);

  // Load habits từ database
  const loadHabits = useCallback(async () => {
    try {
      const data = await getAllHabits();
      setHabits(data);
    } catch (error) {
      console.error('Lỗi khi lấy danh sách habits:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách thói quen');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load dữ liệu khi component mount
  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  // Refresh danh sách
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHabits();
    setRefreshing(false);
  }, [loadHabits]);

  // Filter habits theo search và active
  const filteredHabits = useMemo(() => {
    let result = habits;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(habit => 
        habit.title.toLowerCase().includes(query) ||
        (habit.description && habit.description.toLowerCase().includes(query))
      );
    }

    // Filter by active only
    if (showActiveOnly) {
      result = result.filter(habit => habit.active === 1);
    }

    return result;
  }, [habits, searchQuery, showActiveOnly]);

  // Thêm habit mới
  const createHabit = useCallback(async (title: string, description: string | null): Promise<boolean> => {
    try {
      await addHabit(title, description);
      await loadHabits();
      Alert.alert('Thành công', 'Đã thêm thói quen mới!');
      return true;
    } catch (error) {
      console.error('Lỗi khi thêm thói quen:', error);
      Alert.alert('Lỗi', 'Không thể thêm thói quen. Vui lòng thử lại!');
      return false;
    }
  }, [loadHabits]);

  // Cập nhật habit
  const editHabit = useCallback(async (id: number, title: string, description: string | null): Promise<boolean> => {
    try {
      await updateHabit(id, title, description);
      await loadHabits();
      Alert.alert('Thành công', 'Đã cập nhật thói quen!');
      return true;
    } catch (error) {
      console.error('Lỗi khi cập nhật thói quen:', error);
      Alert.alert('Lỗi', 'Không thể cập nhật thói quen. Vui lòng thử lại!');
      return false;
    }
  }, [loadHabits]);

  // Toggle done_today với optimistic update
  const toggleDone = useCallback(async (habit: Habit) => {
    try {
      const newStatus = habit.done_today === 1 ? 0 : 1;
      
      // Optimistic update
      setHabits(prevHabits => 
        prevHabits.map(h => 
          h.id === habit.id ? { ...h, done_today: newStatus } : h
        )
      );
      
      // Cập nhật database
      await updateHabitDoneToday(habit.id, newStatus);
    } catch (error) {
      console.error('Lỗi khi cập nhật trạng thái:', error);
      // Rollback nếu lỗi
      await loadHabits();
      Alert.alert('Lỗi', 'Không thể cập nhật trạng thái. Vui lòng thử lại!');
    }
  }, [loadHabits]);

  // Xóa habit
  const removeHabit = useCallback(async (habit: Habit): Promise<boolean> => {
    return new Promise((resolve) => {
      Alert.alert(
        'Xác nhận xóa',
        `Bạn có chắc chắn muốn xóa thói quen "${habit.title}"?`,
        [
          {
            text: 'Hủy',
            style: 'cancel',
            onPress: () => resolve(false)
          },
          {
            text: 'Xóa',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteHabit(habit.id);
                await loadHabits();
                Alert.alert('Thành công', 'Đã xóa thói quen!');
                resolve(true);
              } catch (error) {
                console.error('Lỗi khi xóa thói quen:', error);
                Alert.alert('Lỗi', 'Không thể xóa thói quen. Vui lòng thử lại!');
                resolve(false);
              }
            }
          }
        ]
      );
    });
  }, [loadHabits]);

  // Clear search
  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // Toggle active filter
  const toggleActiveFilter = useCallback(() => {
    setShowActiveOnly(prev => !prev);
  }, []);

  return {
    // State
    habits: filteredHabits,
    allHabits: habits,
    loading,
    refreshing,
    searchQuery,
    showActiveOnly,
    
    // Actions
    loadHabits,
    onRefresh,
    createHabit,
    editHabit,
    toggleDone,
    removeHabit,
    setSearchQuery,
    clearSearch,
    toggleActiveFilter,
  };
};
