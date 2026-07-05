const jwt = require("jsonwebtoken");
const ChatRoom = require("../Model/ChatRoom");
const Message = require("../Model/Message");
const SOS = require("../SOS/SOS");
const User = require("../Model/User");
const { sendPushNotification } = require("../Utils/sendPushNotification");

module.exports = (io) => {

  // ================= AUTH SOCKET =================
  io.use((socket, next) => {

    const token = socket.handshake.auth.token;

    if (!token) return next(new Error("No token"));

    try {

      const user = jwt.verify(token, process.env.JWT_SECRET);

      socket.user = {
        userId: user.userId.toString(),
        role: user.role
      };

      next();

    } catch (err) {

      next(new Error("Invalid token"));

    }

  });

  // ================= CONNECTION =================
  io.on("connection", (socket) => {

    const userId = socket.user.userId;
    const role = socket.user.role;

    console.log("connected:", userId);

    // join rooms
    socket.join(`user:${userId}`);
    socket.join(`role:${role}`);

    // ================= JOIN ROOM =================
    socket.on("joinRoom", async ({ chatRoomId }) => {

      try {

        const chatRoom = await ChatRoom.findById(chatRoomId)
          .select("participants");

        if (!chatRoom) return;

        const isMember = chatRoom.participants.some(
          p => p.userId.toString() === userId
        );

        if (!isMember) {
          console.log("unauthorized join");
          return;
        }

        socket.join(chatRoomId);

        socket.emit("joinedRoom", chatRoomId);

      } catch (err) {

        console.error("joinRoom error:", err);

      }

    });

    // ================= SEND MESSAGE =================
    socket.on("sendMessage", async ({ chatRoomId, text }) => {

      try {

        if (!text) return;

        const messageText = text.trim();

        if (messageText === "") return;

        const chatRoom = await ChatRoom.findById(chatRoomId)
          .select("participants");

        if (!chatRoom) return;

        const isMember = chatRoom.participants.some(
          p => p.userId.toString() === userId
        );

        if (!isMember) return;

        const senderModel = role === "admin" ? "Admin" : "User";

        const msg = await Message.create({
          chatRoomId,
          senderId: userId,
          senderModel,
          text: messageText
        });

        // update chatroom
        chatRoom.lastMessage = messageText;
        chatRoom.updatedAt = new Date();
        await chatRoom.save();

        // realtime message
        io.to(chatRoomId).emit("newMessage", msg);

        // find receiver
        const receiver = chatRoom.participants.find(
          p => p.userId.toString() !== userId
        );

        if (receiver) {

          const user = await User.findById(receiver.userId);

          if (user?.expoPushToken) {

            console.log("Sending push to:", user._id);

            await sendPushNotification(
              user.expoPushToken,
              "New Message",
              messageText
            );

          }

        }

      } catch (err) {

        console.error("sendMessage error:", err);

      }

    });

    // ================= SOS =================
    socket.on("triggerSOS", async ({ elderlyId, sosId }) => {

      try {

        const payload = {
          sosId: sosId || null,
          elderlyId,
          status: "active"
        };

        const Relative = require("../Model/Relative");
        const Nurse = require("../Model/Nurse");
        const Notification = require("../Notification/Notification");
        const Elderly = require("../Model/Elderly");

        const elderly = await Elderly.findById(elderlyId)
          .select("assignedNurse");

        const nurse = elderly?.assignedNurse
          ? await Nurse.findById(elderly.assignedNurse).select("userId")
          : null;

        // notify nurse
        if (nurse) {

          await Notification.create({
            recipient: nurse.userId,
            elderly: elderlyId,
            type: "emergency",
            title: "SOS! ผู้สูงอายุต้องการความช่วยเหลือ",
            message: "ผู้สูงอายุกดปุ่ม SOS ต้องการความช่วยเหลือด่วน!",
            refId: sosId || null,
            refModel: "Emergency",
            date: new Date()
          });

          io.to(`user:${nurse.userId}`).emit("sosAlert", payload);

          const nurseUser = await User.findById(nurse.userId);

          if (nurseUser?.expoPushToken) {

            await sendPushNotification(
              nurseUser.expoPushToken,
              "SOS Alert",
              "ผู้สูงอายุต้องการความช่วยเหลือด่วน"
            );

          }

        }

        // notify relative
        const relative = await Relative.findOne({ elderlyId })
          .select("userId");

        if (relative) {

          await Notification.create({
            recipient: relative.userId,
            elderly: elderlyId,
            type: "emergency",
            title: "SOS! ผู้สูงอายุต้องการความช่วยเหลือ",
            message: "ผู้สูงอายุกดปุ่ม SOS ต้องการความช่วยเหลือด่วน!",
            refId: sosId || null,
            refModel: "Emergency",
            date: new Date()
          });

          io.to(`user:${relative.userId}`).emit("sosAlert", payload);

          const relativeUser = await User.findById(relative.userId);

          if (relativeUser?.expoPushToken) {

            await sendPushNotification(
              relativeUser.expoPushToken,
              "SOS Alert",
              "ผู้สูงอายุต้องการความช่วยเหลือด่วน"
            );

          }

        }

        // broadcast role
        io.to("role:nurse").emit("sosAlert", payload);
        io.to("role:admin").emit("sosAlert", payload);

        console.log("SOS triggered by elderly:", elderlyId);

      } catch (err) {

        console.error("triggerSOS error:", err);

      }

    });

    // ================= DISCONNECT =================
    socket.on("disconnect", () => {

      console.log("disconnect:", userId);

    });

  });

};