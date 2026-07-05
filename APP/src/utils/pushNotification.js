//src/utils/pushNotification.js
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.log('แจ้งเตือน: ผู้ใช้ไม่อนุญาตให้ส่งการแจ้งเตือน');
      return null;
    }
    
    try {
      token = (await Notifications.getDevicePushTokenAsync()).data;
    } catch (e) {
      console.error("ดึง Token ไม่สำเร็จ:", e);
    }
  } else {
    console.log('ข้อควรระวัง: ต้องใช้มือถือเครื่องจริงในการทดสอบ Push Notification');
  }

  return token;
}