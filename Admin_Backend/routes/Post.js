const express = require('express');
const router = express.Router();
const { upload } = require('../Utils/imageHandler');
const { authMiddleware , roleMiddleware} = require('../Login/authMiddleware');
const User = require('../Model/User');
const Admin = require('../Model/Admin');
const Nurse = require('../Model/Nurse');
const Relative = require('../Model/Relative');
const Elderly = require('../Model/Elderly');
const Activity = require('../Activity/Activity');
const Ingredient = require('../Ingredient/Ingredient');
const Medication = require('../MED/Medication');
const Evaluation = require('../Evaluation/Evaluation');
const Meal = require('../Meal/Meal');
const Notification = require('../Notification/Notification');
const ChatRoom = require("../Model/ChatRoom");
const Message = require("../Model/Message");
const mongoose = require("mongoose");
const SOS = require('../SOS/SOS');
const CareReport = require('../CareReport/CareReport');
const { sendPushNotification } = require('../Utils/sendPushNotification');
const evaluation = require('../Evaluation/Evaluation');
// const ResetPassword = require('../Login/Reset_Password'); // ⏳ COMMENTED: ระบบลืมรหัสชั่วคราว
const crypto = require('crypto');

const safeParse = (data, defaultValue) => {
  try {
    if (!data) return defaultValue;
    return JSON.parse(data);
  } catch (err) {
    return defaultValue;
  }
};

async function notifyRelative(elderlyId, type, title, message, refId, refModel) {
  try {
    const relatives = await Relative.find({ elderlyId }).select('userId'); // ← findOne → find
    if (!relatives.length) return;

    await Promise.all(relatives.map(relative =>
      Notification.create({
        recipient: relative.userId,
        elderly: elderlyId,
        type, title, message,
        refId: refId || null,
        refModel: refModel || null,
        date: new Date()
      })
    ));
  } catch (err) {
    console.error('notifyRelative error:', err.message);
  }
}
// ================= UPLOAD NURSE DOCUMENTS =================
router.post(
  '/api/upload/nurse-documents',authMiddleware, roleMiddleware(['admin', 'nurse']),
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'licenseImage', maxCount: 1 },
    { name: 'certificateImages', maxCount: 5 }
  ]),
  (req, res) => {
    try {
      const data = {};

      if (req.files.profileImage) {
        data.profileImage = req.files.profileImage[0].path;
      }
      
      if (req.files.licenseImage) {
        data.licenseImage = req.files.licenseImage[0].path;
      }

      if (req.files.certificateImages) {
        data.certificateImages = req.files.certificateImages.map(f => f.path);
      }

      res.json({
        message: 'Upload nurse documents success',
        data
      });

    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 1. สร้าง Nurse
router.post(
  '/api/users/nurse',authMiddleware, roleMiddleware(['admin']),
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'licenseImage', maxCount: 5 },
    { name: 'certificateImages', maxCount: 5 }
  ]),
  async (req, res) => {
    try {
      const { name, email, phone, password, specialization, yearsOfExperience } = req.body;

      

      const education = safeParse(req.body.education, {});
      const skills = safeParse(req.body.skills, []);
      const license = safeParse(req.body.license, {});

      const user = new User({
        name,
        email,
        phone,
        password, // ส่ง plain password
        role: 'nurse',
        profileImage: req.files?.profileImage?.[0]?.path || null
      });

      const savedUser = await user.save(); // pre('save') จะ hash ให้

      const nurse = new Nurse({
        userId: savedUser._id,
        education,
        specialization: specialization || "-",
        skills,
        license,
        yearsOfExperience: Number(yearsOfExperience) || 0,
        licenseImage: req.files?.licenseImage?
        req.files.licenseImage.map(f => f.path)
        : [],
        certificateImages: req.files?.certificateImages
          ? req.files.certificateImages.map(f => f.path)
          : []
      });

      const savedNurse = await nurse.save();

      const userObj = savedUser.toObject();
      delete userObj.password;

      res.status(201).json({
        message: 'Nurse created successfully',
        user: userObj,
        nurse: savedNurse
      });

    } catch (error) {
      console.error("Create Nurse Error:", error);
      res.status(500).json({
        message: 'Error creating nurse',
        error: error.message
      });
    }
  }
);


// 2. สร้าง Relative
router.post(
  '/api/users/relative',authMiddleware, roleMiddleware(['admin']),
  upload.fields([{ name: 'profileImage', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { name, email, phone, password, elderlyId, relationship, relationshipDetail, emergencyContact } = req.body;

      
      const user = new User({
        name,
        email,
        phone,
        password,
        role: 'relative',
        profileImage: req.files?.profileImage?.[0]?.path || null
      });

      const savedUser = await user.save();

      const relative = new Relative({
        userId: savedUser._id,
        elderlyId,
        relationship: relationship || "child",
        relationshipDetail: relationshipDetail || "",
        emergencyContact: emergencyContact === 'true' || emergencyContact === true
      });

      const savedRelative = await relative.save();

      const userObj = savedUser.toObject();
      delete userObj.password;

      res.status(201).json({
        message: 'Relative created successfully',
        user: userObj,
        relative: savedRelative
      });

    } catch (error) {
      res.status(500).json({
        message: 'Error creating relative',
        error: error.message
      });
    }
  }
);


// 3. สร้าง Elderly
router.post(
  '/api/users/elderly',authMiddleware, roleMiddleware(['admin']),
  upload.fields([{ name: 'profileImage', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { name, room, email, phone, password, dateOfBirth, age, gender, assignedNurse , weight , height} = req.body;

      

      const address = safeParse(req.body.address, {});
      const medicalConditions = safeParse(req.body.medicalConditions, []);
      const medications = safeParse(req.body.medications, []);
      const foodAllergies = safeParse(req.body.foodAllergies, []);
      const diseaseAllergies = safeParse(req.body.diseaseAllergies, []);

      const numAge = Number(age) || 0;
      const numWeight = Number(weight) || 0;
      const numHeight = Number(height) || 0;

      let BMR;

      if (gender === "female") {
        BMR = (10 * numWeight) + (6.25 * numHeight) - (5 * numAge) - 161;
      } else {
        BMR = (10 * numWeight) + (6.25 * numHeight) - (5 * numAge) + 5;
      }
      const baseTDEE = Math.round(BMR);

      const newTDEE = baseTDEE;

      const user = new User({
        name,
        email,
        phone,
        password,
        role: 'elderly',
        profileImage: req.files?.profileImage?.[0]?.path || null
      });

      const savedUser = await user.save();

      const elderly = new Elderly({
        userId: savedUser._id,
        room: room || null,
        dateOfBirth: dateOfBirth || new Date(),
        age: Number(age) || 0,
        gender: gender,
        weight: Number(weight) || 0,
        height: Number(height) || 0,
        address,
        medicalConditions,
        medications,
        foodAllergies,
        diseaseAllergies,
        assignedNurse: assignedNurse || null,
        baseTDEE: baseTDEE,
        newTDEE : newTDEE
      });

      const savedElderly = await elderly.save();

      const userObj = savedUser.toObject();
      delete userObj.password;

      res.status(201).json({
        message: 'Elderly created successfully',
        user: userObj,
        elderly: savedElderly
      });

    } catch (error) {
      res.status(500).json({
        message: 'Error creating elderly',
        error: error.message
      });
    }
  }
);

//สร้างActivity
router.post('/api/activity', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const { elderly, elderlyname, topic, description, startTime, endTime, date } = req.body;

        const elderlyId = elderly || elderlyname;
        if (!elderlyId || !topic || !startTime || !endTime) {
            return res.status(400).json({ message: "Elderly ID, Topic, StartTime, and EndTime are required" });
        }

        const newActivity = new Activity({
            elderly: elderlyId,
            topic,
            description,
            startTime,
            endTime,
            date: date ? new Date(date) : new Date(),
            status: 'Upcoming'
        });

        const savedActivity = await newActivity.save();

        res.status(201).json({
            message: "Activity created successfully",
            data: savedActivity
        });

    } catch (error) {
        console.error("Create Activity Error:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
});

//สร้างIngredient

router.post('/api/ingredient', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const { name, category, caloriesPerGram, unit, description } = req.body;

        if (!name || !category || !caloriesPerGram) {
            return res.status(400).json({ message: "Name, category, and caloriesPerGram are required" });
        }

        const validCategories = ['Protein', 'Carbohydrate', 'Fat', 'Vegetable', 'Fruit'];
        if (!validCategories.includes(category)) {
             return res.status(400).json({ message: `Invalid category. Must be one of: ${validCategories.join(', ')}` });
        }

        const newIngredient = new Ingredient({
            name,
            category,
            caloriesPerGram: Number(caloriesPerGram),
            unit: unit || 'g',
            description
        });

        const savedIngredient = await newIngredient.save();

        res.status(201).json({
            message: "Ingredient created successfully",
            data: savedIngredient
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Ingredient name already exists" });
        }
        console.error("Create Ingredient Error:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
});

//สร้าง Medication
router.post('/api/medication', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        //รับค่าจากหน้าบ้าน (Frontend)
        const { elderly, name, quantity, unit, time, date } = req.body;

        //้ช็คว่ามี ID ผู้สูงอายุไหม
        if (!elderly) {
            return res.status(400).json({ message: "Elderly ID is required" });
        }

        //เช็คข้อมูลยาครบไหม
        if (!name || !quantity || !unit || !time) {
            return res.status(400).json({ message: "Name, Quantity, Unit, and Time are required" });
        }

        const newMedication = new Medication({
            elderly,
            name,
            quantity: Number(quantity),
            unit,
            time,
            date: date ? new Date(date) : new Date(), // ถ้าไม่ส่งวันที่มา ใช้วันปัจจุบัน
            status: 'Upcoming'
        });

        const savedMedication = await newMedication.save();

        res.status(201).json({
            message: "Medication schedule created successfully",
            data: savedMedication
        });

    } catch (error) {
        console.error("Create Medication Error:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
});

// ===== Admin routes =====
// สร้าง Admin
router.post(
  '/api/admins',authMiddleware, roleMiddleware(['admin']),
  upload.fields([{ name: 'profileImage', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ message: 'username, email and password are required' });
      }

      const existing = await Admin.findOne({ $or: [{ username }, { email }] });
      if (existing) {
        return res.status(400).json({ message: 'Admin with given username or email already exists' });
      }

      const admin = new Admin({
        username,
        email,
        password,
        profileImage: req.files?.profileImage?.[0]?.path || null
      });

      const saved = await admin.save();
      const adminObj = saved.toObject();
      delete adminObj.password;

      res.status(201).json({
        message: 'Admin created successfully',
        admin: adminObj
      });

    } catch (error) {
      console.error('Create Admin Error:', error);
      res.status(500).json({ message: 'Error creating admin', error: error.message });
    }
  }
);

// ================= EVALUATION ส่งกรประเมินพยาบาลให้แอดมิน =================
router.post('/api/evaluations', authMiddleware, roleMiddleware(['relative']), async (req, res) => {
  try {
    const { elderly, rating, dimensions, comment } = req.body;

    if (!elderly || !rating) {
      return res.status(400).json({ message: 'elderly and rating are required' });
    }

    const relative = await Relative.findOne({ userId: req.user.userId });
    if (!relative) return res.status(404).json({ message: 'Relative not found' });

    const elderlyDoc = await Elderly.findById(elderly);
    const nurse = elderlyDoc?.assignedNurse || null;

    const evaluation = new Evaluation({
    relative: relative.userId,
    elderly,
    nurse,
    rating,
    dimensions: {
    professionalism: dimensions?.professionalism > 0 ? dimensions.professionalism : null,
    empathy:         dimensions?.empathy > 0 ? dimensions.empathy : null,
    punctuality:     dimensions?.punctuality > 0 ? dimensions.punctuality : null,
    communication:   dimensions?.communication > 0 ? dimensions.communication : null,
  },
  comment: comment || '',
});

    await evaluation.save();
    res.status(201).json(evaluation);
  } catch (err) {
    console.error('POST /api/evaluations error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ================= ★ MEAL SECTION สร้างอาหาร 3 มื้อ จากพยาบาล แล้วสามารถคํานวณแคลจากวัตถุดิบ เพื่อสร้างมื้ออาหาร 1 มื้อใันกี่แคล =================

/**
 * @route   POST /api/meals
 * @desc    บันทึกมื้ออาหาร — ดึงแคลอรี่จาก Ingredient อัตโนมัติ
 * @body    { elderly, mealType, items: [{ ingredient: "id", quantity: 200 }], date, note }
 */
router.post('/api/meals', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
  try {
    const { elderly, mealType, items, date, note, status } = req.body;

    if (!elderly || !mealType || !items || items.length === 0) {
      return res.status(400).json({
        message: "กรุณาระบุ ID ผู้สูงอายุ, มื้ออาหาร, และรายการอาหารอย่างน้อย 1 รายการ"
      });
    }

    // ★ Lookup Ingredient ทั้งหมด
    const ingredientIds = items.map(i => i.ingredient);
    const ingredients = await Ingredient.find({ _id: { $in: ingredientIds } });

    const ingredientMap = {};
    ingredients.forEach(ing => {
      ingredientMap[ing._id.toString()] = ing;
    });

    // ★ คำนวณแคลอรี่แต่ละ item
    const processedItems = items.map(item => {
      const ing = ingredientMap[item.ingredient];
      if (!ing) throw new Error(`ไม่พบวัตถุดิบ ID: ${item.ingredient}`);

      const quantity = Number(item.quantity) || 0;
      const caloriesPerGram = ing.caloriesPerGram || 0;
      const calories = Math.round(quantity * caloriesPerGram);

      return {
        ingredient: ing._id,
        name: ing.name,
        quantity,
        unit: item.unit || ing.unit || 'g',
        caloriesPerGram,
        calories
      };
    });

    // ★ คำนวณ totalCalories ก่อน save
    const totalCalories = processedItems.reduce((sum, item) => sum + (item.calories || 0), 0);

    const newMeal = new Meal({
      elderly, mealType,
      items: processedItems,
      totalCalories,
      status: status || 'completed',
      date: date ? new Date(date) : new Date(),
      recordedBy: req.user?.id || null,
      note: note || ''
    });
    const savedMeal = await newMeal.save();

    // ★ แจ้ง relative ว่าพยาบาลบันทึกมื้ออาหารแล้ว
    const mealNames = { breakfast: 'เช้า', lunch: 'กลางวัน', dinner: 'เย็น', snack: 'ว่าง' };
    await notifyRelative(
      elderly,
      'meal',
      `🍽️ บันทึกมื้อ${mealNames[mealType] || mealType}แล้ว`,
      `บันทึกมื้อ${mealNames[mealType] || mealType}เรียบร้อย (${savedMeal.totalCalories} Kcal)`,
      savedMeal._id,
      'Meal'
    );

    res.status(201).json({
      message: `บันทึกมื้อ${mealNames[mealType] || mealType}เรียบร้อย (${savedMeal.totalCalories} Kcal)`,
      data: savedMeal
    });

  } catch (error) {
    console.error("Create Meal Error:", error);
    res.status(500).json({ message: "เกิดข้อผิดพลาดในการบันทึกมื้ออาหาร", error: error.message });
  }
});

// ================= CREATE OR GET CHAT ROOM =================
router.post("/api/chat/room", authMiddleware, async (req, res) => {
  try {

    const { targetUserId, targetModel } = req.body;

    const myId = req.user.userId;
    const myModel = req.user.role === "admin" ? "Admin" : "User";

    if (!targetUserId || !targetModel) {
      return res.status(400).json({
        message: "targetUserId and targetModel are required"
      });
    }

    // ===== หา room ที่มี participant สองคนนี้ =====
    let room = await ChatRoom.findOne({
      participants: {
        $all: [
          { $elemMatch: { userId: myId, userModel: myModel } },
          { $elemMatch: { userId: targetUserId, userModel: targetModel } }
        ]
      }
    });

    // ===== ถ้าไม่มีให้สร้าง =====
    if (!room) {

      room = new ChatRoom({
        participants: [
          { userId: myId, userModel: myModel },
          { userId: targetUserId, userModel: targetModel }
        ]
      });

      await room.save();
    }

    res.json(room);

  } catch (err) {

    console.error(err);
    res.status(500).json({
      message: "Error creating chat room"
    });

  }
});


// ================= SEND MESSAGE =================
router.post("/api/chat/message", authMiddleware, async (req, res) => {

  try {

    const { chatRoomId, text } = req.body;

    const senderId = req.user.userId;
    const senderRole = req.user.role;

    if (!chatRoomId || !text?.trim()) {
      return res.status(400).json({
        message: "chatRoomId and text are required"
      });
    }

    const chatRoom = await ChatRoom.findById(chatRoomId);

    if (!chatRoom) {
      return res.status(404).json({
        message: "Chat room not found"
      });
    }

    const isParticipant = chatRoom.participants.some(
      p => p.userId.toString() === senderId.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        message: "You are not in this chat room"
      });
    }

    const senderModel = senderRole === "admin" ? "Admin" : "User";

    const message = await Message.create({
      chatRoomId,
      senderId,
      senderModel,
      text
    });

    chatRoom.lastMessage = text;
    chatRoom.updatedAt = new Date();
    await chatRoom.save();

    // 🔔 หา receiver
    const receiver = chatRoom.participants.find(
      p => p.userId.toString() !== senderId.toString()
    );

    if (receiver) {

      const user = await User.findById(receiver.userId);

      if (user?.expoPushToken) {

      await sendPushNotification(
        user.expoPushToken,
        "New Message",
        text
      );

      }

    }
    res.status(201).json(message);

  } catch (err) {

    console.error(err);
    res.status(500).json({
      message: "Error sending message"
    });

  }

});

// ================= NOTIFICATION (รับแจ้งเตือนเรียกผู้ดูแล / SOS) =================
router.post('/api/notifications/call-caregiver', authMiddleware, roleMiddleware(['elderly', 'admin', 'relative', 'nurse']), async (req, res) => {
  try {
    const { elderlyId, type, title, message } = req.body;

    if (!elderlyId) {
      return res.status(400).json({ message: "Elderly ID is required" });
    }

    // ค้นหา elderly จาก _id ก่อน ถ้าไม่เจอค่อย fallback ด้วย userId
    let elderlyData = await Elderly.findById(elderlyId).populate('assignedNurse');
    if (!elderlyData) {
      elderlyData = await Elderly.findOne({ userId: elderlyId }).populate('assignedNurse');
    }

    if (!elderlyData) {
      return res.status(404).json({ message: "Elderly not found" });
    }

    const assignedNurse = elderlyData.assignedNurse;
    if (!assignedNurse) {
      return res.status(400).json({ message: "Elderly has no assigned nurse" });
    }

    // recipientUserId คือ userId ของพยาบาล (ไม่ใช่ nurseId)
    const recipientUserId = assignedNurse.userId;

    const savedNotification = await Notification.create({
      recipient: recipientUserId,
      elderly: elderlyData._id,
      type: type || 'call_caregiver',
      title: title || 'เรียกพยาบาล',
      message: message || 'ผู้สูงอายุต้องการความช่วยเหลือ',
      isRead: false,
      date: new Date()
    });

    // emit real-time ให้ Nurse รับทันที (เหมือน SOS แต่ใช้ event 'newNotification')
    req.io.to(`user:${recipientUserId}`).emit('newNotification', savedNotification);

    res.status(201).json({
      message: "ส่งการแจ้งเตือนเรียบร้อยแล้ว",
      data: savedNotification
    });

  } catch (error) {
    console.error("Create Notification Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

//---------SOS-------------------

router.post('/api/sos', authMiddleware, roleMiddleware(['elderly']), async (req, res) => {
  try {

    const userId = req.user.userId;

    const elderly = await Elderly.findOne({ userId }).select('_id assignedNurse');

    if (!elderly) {
      return res.status(404).json({ message: 'ไม่พบข้อมูลผู้สูงอายุ' });
    }

    // ป้องกันกด SOS ซ้ำ
    const existing = await SOS.findOne({
      elderly: elderly._id,
      status: 'active'
    });

    if (existing) {
      return res.status(400).json({
        message: 'มี SOS ที่ยังไม่ได้รับการตอบสนองอยู่แล้ว',
        sos: existing
      });
    }

    // สร้าง SOS
    const sos = await SOS.create({
      elderly: elderly._id,
      triggeredBy: userId
    });

    const sosPayload = {
      sosId: sos._id,
      elderlyId: elderly._id,
      status: 'active',
      createdAt: sos.createdAt
    };

    // ================= RELATIVE =================
    const relative = await Relative.findOne({ elderlyId: elderly._id }).select('userId');

    if (relative) {

      await Notification.create({
        recipient: relative.userId,
        elderly: elderly._id,
        type: 'sos',
        title: '🆘 ขอความช่วยเหลือ!',
        message: 'ผู้สูงอายุกดปุ่ม SOS กรุณาตรวจสอบทันที',
        refId: sos._id,
        refModel: 'SOS',
        date: new Date()
      });

      req.io.to(`user:${relative.userId}`).emit('sosAlert', sosPayload);

      // Push Notification
      const relativeUser = await User.findById(relative.userId);

      if (relativeUser?.expoPushToken) {
        await sendPushNotification(
          relativeUser.expoPushToken,
          '🆘 SOS Alert',
          'ผู้สูงอายุกดปุ่มขอความช่วยเหลือ'
        );
      }

    }

    // ================= NURSE =================
    let nurse = null;

    if (elderly.assignedNurse) {
      nurse = await Nurse.findById(elderly.assignedNurse).select('userId');
    }

    if (nurse) {

      await Notification.create({
        recipient: nurse.userId,
        elderly: elderly._id,
        type: 'sos',
        title: '🚨 SOS Alert!',
        message: 'ผู้สูงอายุในความดูแลต้องการความช่วยเหลือด่วน!',
        refId: sos._id,
        refModel: 'SOS',
        date: new Date()
      });

      req.io.to(`user:${nurse.userId}`).emit('sosAlert', sosPayload);

      // Push Notification
      const nurseUser = await User.findById(nurse.userId);

      if (nurseUser?.expoPushToken) {
        await sendPushNotification(
          nurseUser.expoPushToken,
          '🚨 SOS Alert!',
          'ผู้สูงอายุในความดูแลต้องการความช่วยเหลือด่วน!'
        );
      }

    }

    res.status(201).json({
      message: 'ส่ง SOS เรียบร้อยแล้ว',
      sos
    });

  } catch (err) {

    console.error('SOS Error:', err);

    res.status(500).json({
      error: err.message
    });

  }
});

//-------------------CareReport-------------------
router.post('/api/care-reports', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const { elderly, mood, note, mealStatus } = req.body;

        if (!elderly || !mood || !note?.trim()) {
            return res.status(400).json({ message: 'กรุณาระบุ elderly, mood, และ note' });
        }

        const validMoods = ['Excellent', 'Good', 'Neutral', 'Sad', 'Distressed'];
        if (!validMoods.includes(mood)) {
            return res.status(400).json({ message: `mood ต้องเป็นหนึ่งใน: ${validMoods.join(', ')}` });
        }

        const nurse = await Nurse.findOne({ userId: req.user.userId }).select('_id');
        if (!nurse) return res.status(404).json({ message: 'ไม่พบข้อมูลพยาบาล' });

        const saved = await CareReport.create({
            elderly,
            nurse: nurse._id,
            mood,
            note: note.trim(),
            mealStatus: mealStatus || 'Good',
        });

        // แจ้ง relative อัตโนมัติ
        const emoji = { Excellent: '😊', Good: '🙂', Neutral: '😐', Sad: '😢', Distressed: '😰' };
        const mealLabel = { Good: 'ทานได้ดี', Fair: 'ทานได้พอสมควร', Poor: 'ทานได้น้อย' };
        await notifyRelative(
            elderly,
            'care_report',
            `${emoji[mood] || '📋'} รายงานการดูแลใหม่`,
            `อารมณ์: ${mood} | มื้ออาหาร: ${mealLabel[mealStatus] || '-'} — ${note.trim().substring(0, 60)}${note.length > 60 ? '...' : ''}`,
            saved._id,
            'CareReport'
        );

        res.status(201).json({ message: 'บันทึกรายงานการดูแลเรียบร้อยแล้ว', data: saved });

    } catch (err) {
        console.error('Create CareReport Error:', err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการบันทึกรายงาน', error: err.message });
    }
});
//-------------------บันทึก Expo Push Token สำหรับการแจ้งเตือนแบบพุช -------------------
router.post('/api/users/expo-token', async (req, res) => {
  try {

    const { userId, token } = req.body;

    await User.findByIdAndUpdate(userId, {
      expoPushToken: token
    });

    res.json({ message: "Token saved" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});




module.exports = router;