const sendPushNotification = async (expoPushToken, title, body) => {

  if (!expoPushToken) return;

  const message = {
    to: expoPushToken,
    sound: "default",
    title: title,
    body: body,
    data: {
    type: type
    }
  };

  try {

    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });

    console.log("✅ Expo Notification Sent");

  } catch (error) {
    console.error("❌ Expo Notification Error:", error);
  }

};

module.exports = { sendPushNotification };