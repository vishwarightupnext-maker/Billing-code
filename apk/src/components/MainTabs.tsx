import React from "react";
import { View, StyleSheet, Image } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from "react-native-responsive-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Scanner from "../pages/Scanner";
import ScannerConnect from "../pages/ScannerConnect";

import scanIcon from "../../assets/barcode-scan.png";
import logoutIcon from "../../assets/switch.png";

const Tab = createBottomTabNavigator();
const EmptyScreen = () => null;

const TabBarIcon = ({ focused, icon }) => (
  <View style={[styles.tabItem, focused && styles.tabItemActive]}>
    <Image
      source={icon}
      style={{
        width: wp("6%"),
        height: wp("6%"),
        tintColor: focused ? "#0ea5e9" : "#64748b",
      }}
      resizeMode="contain"
    />
  </View>
);

export default function MainTabs({ onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      {/* Scanner Tab */}
      <Tab.Screen
        name="Scanner"
        component={Scanner}
        options={{
          tabBarLabel: "Scanner",
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused} icon={scanIcon} />
          ),
        }}
      />

      {/* Logout Tab */}
      <Tab.Screen
        name="Connect"
        component={ScannerConnect}
        options={{
          tabBarLabel: "Connect",
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused} icon={logoutIcon} />
          ),
        }}
      />

    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: hp("9%"),
    paddingBottom: hp("1%"),
    paddingTop: hp("1%"),
    backgroundColor: "#fff",
    elevation: 5,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: hp("0.5%"),
    paddingHorizontal: wp("3%"),
    borderRadius: wp("3%"),
  },
  tabItemActive: {
    backgroundColor: "#e0f2fe",
  },
});
