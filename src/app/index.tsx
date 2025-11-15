import React, { useState, useCallback } from "react";
import { 
  Text, 
  View, 
  FlatList, 
  StyleSheet, 
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useHabits } from "../hooks/useHabits";
import { Habit } from "../types/Habit";

export default function Page() {
  // Custom hook để quản lý habits
  const {
    habits: filteredHabits,
    loading,
    refreshing,
    searchQuery,
    showActiveOnly,
    onRefresh,
    createHabit,
    editHabit,
    toggleDone,
    removeHabit,
    setSearchQuery,
    clearSearch,
    toggleActiveFilter,
  } = useHabits();
  
  // Modal state (Add)
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [saving, setSaving] = useState(false);
  
  // Modal state (Edit)
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [updating, setUpdating] = useState(false);

  // Mở modal thêm thói quen
  const openAddModal = useCallback(() => {
    setNewTitle('');
    setNewDescription('');
    setModalVisible(true);
  }, []);

  // Đóng modal
  const closeModal = useCallback(() => {
    setModalVisible(false);
    setNewTitle('');
    setNewDescription('');
  }, []);

  // Validate và lưu thói quen mới
  const handleSaveHabit = useCallback(async () => {
    // Validate title
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên thói quen!');
      return;
    }

    setSaving(true);
    try {
      const trimmedDescription = newDescription.trim() || null;
      const success = await createHabit(trimmedTitle, trimmedDescription);
      if (success) {
        closeModal();
      }
    } finally {
      setSaving(false);
    }
  }, [newTitle, newDescription, createHabit, closeModal]);

  // Mở modal sửa thói quen
  const openEditModal = useCallback((habit: Habit) => {
    setEditingHabit(habit);
    setEditTitle(habit.title);
    setEditDescription(habit.description || '');
    setEditModalVisible(true);
  }, []);

  // Đóng modal sửa
  const closeEditModal = useCallback(() => {
    setEditModalVisible(false);
    setEditingHabit(null);
    setEditTitle('');
    setEditDescription('');
  }, []);

  // Validate và cập nhật thói quen
  const handleUpdateHabit = useCallback(async () => {
    if (!editingHabit) return;
    
    // Validate title
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên thói quen!');
      return;
    }

    setUpdating(true);
    try {
      const trimmedDescription = editDescription.trim() || null;
      const success = await editHabit(editingHabit.id, trimmedTitle, trimmedDescription);
      if (success) {
        closeEditModal();
      }
    } finally {
      setUpdating(false);
    }
  }, [editingHabit, editTitle, editDescription, editHabit, closeEditModal]);

  // Xử lý long press để mở menu
  const handleLongPress = useCallback((habit: Habit) => {
    Alert.alert(
      habit.title,
      'Chọn hành động',
      [
        {
          text: 'Sửa',
          onPress: () => openEditModal(habit)
        },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => removeHabit(habit)
        },
        {
          text: 'Hủy',
          style: 'cancel'
        }
      ]
    );
  }, [openEditModal, removeHabit]);

  // Render mỗi item trong list
  const renderHabitItem = useCallback(({ item }: { item: Habit }) => {
    const isDone = item.done_today === 1;
    
    return (
      <TouchableOpacity 
        style={[
          styles.habitCard,
          isDone && styles.habitCardDone
        ]}
        onPress={() => toggleDone(item)}
        onLongPress={() => handleLongPress(item)}
        activeOpacity={0.7}
        delayLongPress={500}
        disabled={loading || refreshing}
      >
        <View style={styles.habitContent}>
          {/* Icon check ở bên trái */}
          <View style={[
            styles.checkCircle,
            isDone && styles.checkCircleActive
          ]}>
            {isDone && <Text style={styles.checkIcon}>✓</Text>}
          </View>

          {/* Nội dung thói quen */}
          <View style={styles.habitInfo}>
            <View style={styles.habitHeader}>
              <Text style={[
                styles.habitTitle,
                isDone && styles.habitTitleDone
              ]}>
                {item.title}
              </Text>
              <View style={[
                styles.statusBadge,
                isDone ? styles.statusBadgeDone : styles.statusBadgePending
              ]}>
                <Text style={[
                  styles.statusText,
                  isDone && styles.statusTextDone
                ]}>
                  {isDone ? 'Hoàn thành' : 'Chưa làm'}
                </Text>
              </View>
            </View>
            
            {item.description && (
              <Text style={[
                styles.habitDescription,
                isDone && styles.habitDescriptionDone
              ]}>
                {item.description}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }, [toggleDone, handleLongPress, loading, refreshing]);

  // Empty state
  const renderEmptyState = useCallback(() => {
    const isFiltered = searchQuery.trim() || showActiveOnly;
    
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>{isFiltered ? '🔍' : '📝'}</Text>
        <Text style={styles.emptyTitle}>
          {isFiltered ? 'Không tìm thấy kết quả' : 'Chưa có thói quen nào'}
        </Text>
        <Text style={styles.emptyText}>
          {isFiltered 
            ? 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc' 
            : 'Hãy thêm một thói quen mới!'}
        </Text>
      </View>
    );
  }, [searchQuery, showActiveOnly]);

  if (loading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.container}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={styles.loadingText}>Đang tải...</Text>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Thói Quen Của Tôi</Text>
            <Text style={styles.headerSubtitle}>
              {filteredHabits.length > 0 
                ? `${filteredHabits.length} thói quen` 
                : 'Không có thói quen'}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={openAddModal}
            activeOpacity={0.7}
            disabled={loading}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Search and Filter Section */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm thói quen..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#94a3b8"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity 
                onPress={clearSearch}
                style={styles.clearButton}
              >
                <Text style={styles.clearIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity 
            style={[
              styles.filterButton,
              showActiveOnly && styles.filterButtonActive
            ]}
            onPress={toggleActiveFilter}
            activeOpacity={0.7}
            disabled={loading}
          >
            <Text style={[
              styles.filterButtonText,
              showActiveOnly && styles.filterButtonTextActive
            ]}>
              {showActiveOnly ? '✓ Active' : 'Tất cả'}
            </Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={filteredHabits}
          renderItem={renderHabitItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[
            styles.listContainer,
            filteredHabits.length === 0 && styles.listContainerEmpty
          ]}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#6366f1']}
            />
          }
        />

        {/* Modal thêm thói quen */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={closeModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Thêm Thói Quen Mới</Text>
                <TouchableOpacity onPress={closeModal}>
                  <Text style={styles.modalCloseButton}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Tên thói quen <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="VD: Uống 2 lít nước"
                  value={newTitle}
                  onChangeText={setNewTitle}
                  autoFocus
                  maxLength={100}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Mô tả (tùy chọn)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="VD: Uống đủ 2 lít nước mỗi ngày để đảm bảo sức khỏe"
                  value={newDescription}
                  onChangeText={setNewDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  maxLength={500}
                />
              </View>

              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]}
                  onPress={closeModal}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>Hủy</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.button, styles.saveButton, saving && styles.saveButtonDisabled]}
                  onPress={handleSaveHabit}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.saveButtonText}>Lưu</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Modal sửa thói quen */}
        <Modal
          visible={editModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={closeEditModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sửa Thói Quen</Text>
                <TouchableOpacity onPress={closeEditModal}>
                  <Text style={styles.modalCloseButton}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Tên thói quen <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="VD: Uống 2 lít nước"
                  value={editTitle}
                  onChangeText={setEditTitle}
                  autoFocus
                  maxLength={100}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Mô tả (tùy chọn)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="VD: Uống đủ 2 lít nước mỗi ngày để đảm bảo sức khỏe"
                  value={editDescription}
                  onChangeText={setEditDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  maxLength={500}
                />
              </View>

              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]}
                  onPress={closeEditModal}
                  disabled={updating}
                >
                  <Text style={styles.cancelButtonText}>Hủy</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.button, styles.saveButton, updating && styles.saveButtonDisabled]}
                  onPress={handleUpdateHabit}
                  disabled={updating}
                >
                  {updating ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.saveButtonText}>Cập nhật</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  addButton: {
    backgroundColor: '#6366f1',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addButtonText: {
    fontSize: 32,
    color: '#ffffff',
    fontWeight: '300',
    marginTop: -2,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1e293b',
  },
  clearButton: {
    padding: 4,
  },
  clearIcon: {
    fontSize: 16,
    color: '#94a3b8',
    fontWeight: '300',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  filterButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  filterButtonTextActive: {
    color: '#ffffff',
  },
  listContainer: {
    padding: 16,
  },
  listContainerEmpty: {
    flex: 1,
  },
  habitCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  habitCardDone: {
    backgroundColor: '#f0fdf4',
    borderColor: '#22c55e',
  },
  habitContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: '#ffffff',
  },
  checkCircleActive: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  checkIcon: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  habitInfo: {
    flex: 1,
  },
  habitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  habitTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    marginRight: 12,
    lineHeight: 24,
  },
  habitTitleDone: {
    color: '#16a34a',
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
  },
  habitDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginTop: 4,
  },
  habitDescriptionDone: {
    color: '#4ade80',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeDone: {
    backgroundColor: '#dcfce7',
  },
  statusBadgePending: {
    backgroundColor: '#f1f5f9',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  statusTextDone: {
    color: '#16a34a',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  modalCloseButton: {
    fontSize: 28,
    color: '#64748b',
    fontWeight: '300',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  required: {
    color: '#ef4444',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1e293b',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  saveButton: {
    backgroundColor: '#6366f1',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
