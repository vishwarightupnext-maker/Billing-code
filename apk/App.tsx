import React from "react";
import {
  StatusBar,
  Platform,
  SafeAreaView,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MainTabs from "./src/components/MainTabs";
import ScannerConnect from "./src/pages/ScannerConnect";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#000" }}>
      {/* StatusBar Setup */}
      <StatusBar
        translucent={false}
        barStyle="light-content"
        backgroundColor="#000"
      />

      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="Connect" component={ScannerConnect} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaView>
  );
}
