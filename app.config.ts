import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidMapsKey =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY ?? process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const iosMapsKey =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY ?? process.env.GOOGLE_MAPS_IOS_API_KEY;

  return {
    ...config,
    name: "ChaloBhaage",
    slug: "chalobhaage",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: ["chalobhaage", "com.chalobhaage.app"],
    userInterfaceStyle: "dark",
    backgroundColor: "#0B0E14",
    ios: {
      bundleIdentifier: "com.chalobhaage.app",
      icon: "./assets/expo.icon",
      supportsTablet: false,
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "ChaloBhaage uses your GPS location to track outdoor runs, walks, and live races.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "ChaloBhaage uses background location to keep tracking your run when the screen is off.",
        NSMotionUsageDescription:
          "ChaloBhaage uses motion activity to count steps during indoor treadmill workouts.",
      },
    },
    android: {
      package: "com.chalobhaage.app",
      adaptiveIcon: {
        backgroundColor: "#0B0E14",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION",
        "FOREGROUND_SERVICE",
        "FOREGROUND_SERVICE_LOCATION",
        "ACTIVITY_RECOGNITION",
      ],
      predictiveBackGestureEnabled: false,
    },
    web: {
      output: "static",
      favicon: "./assets/images/favicon.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          backgroundColor: "#0B0E14",
          image: "./assets/images/splash-icon.png",
          imageWidth: 76,
        },
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Allow ChaloBhaage to track your runs, walks, and live races even when the screen is off.",
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
        },
      ],
      "expo-status-bar",
      [
        "react-native-maps",
        {
          ...(androidMapsKey ? { androidGoogleMapsApiKey: androidMapsKey } : {}),
          ...(iosMapsKey ? { iosGoogleMapsApiKey: iosMapsKey } : {}),
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  };
};
