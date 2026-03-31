import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#f97316",
        tabBarInactiveTintColor: "#9ca3af",
        tabBarStyle: {
          borderTopColor: "#e5e7eb",
        },
      }}
    >
      <Tabs.Screen
        name='index'
        options={{
          title: t("nav.dashboard"),
          tabBarIcon: ({ color }) => <TabBarIcon emoji='📊' color={color} />,
        }}
      />
      <Tabs.Screen
        name='scan'
        options={{
          title: t("receipt.scan"),
          tabBarIcon: ({ color }) => <TabBarIcon emoji='📷' color={color} />,
        }}
      />
      <Tabs.Screen
        name='receipts'
        options={{
          title: t("nav.receipts"),
          tabBarIcon: ({ color }) => <TabBarIcon emoji='🧾' color={color} />,
        }}
      />
      <Tabs.Screen
        name='budgets'
        options={{
          title: t("nav.budgets"),
          tabBarIcon: ({ color }) => <TabBarIcon emoji='💰' color={color} />,
        }}
      />
      <Tabs.Screen
        name='settings'
        options={{
          title: t("nav.settings"),
          tabBarIcon: ({ color }) => <TabBarIcon emoji='⚙️' color={color} />,
        }}
      />
    </Tabs>
  );
}

function TabBarIcon({ emoji, color }: { emoji: string; color: string }) {
  return <span style={{ fontSize: 22, color }}>{emoji}</span>;
}
