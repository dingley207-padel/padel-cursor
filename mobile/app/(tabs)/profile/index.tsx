import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, Spacing, Typography, BorderRadius } from '../../../styles/design-system';
import { useAuth } from '../../../contexts/AuthContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace('/(auth)/welcome');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Profile</Text>
        {user && (
          <View style={styles.userInfo}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <Text style={styles.phone}>{user.phone}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  title: {
    ...Typography.title1,
    color: Colors.label,
    marginBottom: Spacing.xl,
  },
  userInfo: {
    marginBottom: Spacing.xl,
  },
  name: {
    ...Typography.title3,
    color: Colors.label,
    marginBottom: Spacing.xs,
  },
  email: {
    ...Typography.body,
    color: Colors.secondaryLabel,
    marginBottom: Spacing.xs,
  },
  phone: {
    ...Typography.body,
    color: Colors.secondaryLabel,
  },
  logoutButton: {
    backgroundColor: Colors.systemRed,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  logoutText: {
    ...Typography.headline,
    color: Colors.white,
  },
});

