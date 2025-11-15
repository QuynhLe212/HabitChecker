import "../global.css";
import { Slot } from "expo-router";
import { useEffect, useState } from "react";
import { initDatabase } from "../db/database";
import { View, Text, ActivityIndicator } from "react-native";

export default function Layout() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const setupDatabase = async () => {
      try {
        await initDatabase();
        setIsReady(true);
      } catch (err) {
        console.error('Lỗi khởi tạo database:', err);
        setError(err instanceof Error ? err.message : 'Lỗi không xác định');
      }
    };

    setupDatabase();
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: 'red' }}>Lỗi: {error}</Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Đang khởi tạo...</Text>
      </View>
    );
  }

  return <Slot />;
}
