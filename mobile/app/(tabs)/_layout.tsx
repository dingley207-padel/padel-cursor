import { Tabs } from 'expo-router';
import { Colors } from '../../styles/design-system';
import { useAuth } from '../../contexts/AuthContext';

export default function TabsLayout() {
  const { isCommunityManager, isSuperAdmin } = useAuth();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.systemBlue,
        tabBarInactiveTintColor: Colors.systemGray,
        tabBarStyle: {
          backgroundColor: Colors.secondaryBackground,
          borderTopColor: Colors.separator,
        },
      }}
    >
      <Tabs.Screen
        name="sessions"
        options={{
          title: 'Sessions',
          tabBarIcon: ({ color }) => <TabIcon name="calendar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="communities"
        options={{
          title: 'Communities',
          tabBarIcon: ({ color }) => <TabIcon name="people" color={color} />,
        }}
      />
      {(isCommunityManager || isSuperAdmin) && (
        <Tabs.Screen
          name="manager"
          options={{
            title: 'Manager',
            tabBarIcon: ({ color }) => <TabIcon name="settings" color={color} />,
          }}
        />
      )}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <TabIcon name="person" color={color} />,
        }}
      />
    </Tabs>
  );
}

// Simple icon component (replace with actual icons later)
function TabIcon({ name, color }: { name: string; color: string }) {
  return null; // Placeholder - will use react-native-vector-icons or similar
}

