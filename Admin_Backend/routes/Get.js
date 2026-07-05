const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { recommendNurses } = require('../test/recommender');
const Nurse = require('../Model/Nurse');
const Elderly = require('../Model/Elderly');
const Relative = require('../Model/Relative');
const Medication = require('../MED/Medication');
const Admin = require('../Model/Admin');
const Activity = require('../Activity/Activity');
const Meal = require('../Meal/Meal');
const Ingredient = require('../Ingredient/Ingredient');
const ActivityType = require('../Activity/ActivityType');
const { calculateDailyTDEE, calculateCaloriesConsumed, calculateCalorieBalance } = require('../tdee/tdeeCalculator'); // ★ TDEE Calculator
const { authMiddleware , roleMiddleware} = require('../Login/authMiddleware');
const ChatRoom = require("../Model/ChatRoom");
const Message = require("../Model/Message");
const User = require('../Model/User'); 
const SOS = require('../SOS/SOS');
const Evaluation = require('../Evaluation/Evaluation');
const CareReport = require('../CareReport/CareReport');
const Notification = require('../Notification/Notification');
// ==================== READ ROUTES ====================

// ------------------ new route -------------------------

// ============================================================
// 1. ADMIN ROUTES
// ============================================================

// ดึงรายชื่อ Admin ทั้งหมด
router.get('/api/admins', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
    try {
        const admins = await Admin.find().select('-password');
        res.status(200).json(admins);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ดึง Admin รายบุคคล
router.get('/api/admins/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid admin id' });
        const admin = await Admin.findById(id).select('-password');
        if (!admin) return res.status(404).json({ message: 'Admin not found' });
        res.status(200).json(admin);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============================================================
// 2. NURSE ROUTES
// ============================================================

// ดึงข้อมูลพยาบาลทั้งหมด
router.get('/api/users/nurses', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const nurses = await Nurse.find().populate('userId', 'name profileImage');
        if (!nurses.length) return res.status(404).json({ message: 'No nurses found' });
        res.status(200).json(nurses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ดึงรายชื่อพยาบาลที่แนะนำ (Recommendation System)
router.get('/api/recommend-nurses', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const nurses = await Nurse.find().populate('userId');
        const result = recommendNurses(nurses);
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// ค้นหา Nurse ด้วย userId (สำหรับแปลง profile)
router.get('/api/users/nurses/by-user/:userId', authMiddleware, roleMiddleware(['admin', 'nurse', 'relative', 'elderly']), async (req, res) => {
    try {
        const nurse = await Nurse.findOne({ userId: req.params.userId }).populate('userId', 'name profileImage');
        if (!nurse) return res.status(404).json({ message: 'Nurse not found' });
        res.status(200).json(nurse);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ดึงข้อมูลพยาบาลรายบุคคล id
router.get('/api/users/nurses/:id',authMiddleware,roleMiddleware(['admin','nurse','relative','elderly']),
  async (req, res) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid nurse id' });
      }
      const nurse = await Nurse.findById(id).populate('userId', 'name profileImage');
      if (!nurse) return res.status(404).json({ message: 'Nurse not found' });

    res.status(200).json(nurse);
  } catch (error) {
    console.error('GET /api/nurses/:id error:', error);
    res.status(500).json({ error: error.message });
  }
});


// ดึงรายชื่อผู้สูงอายุที่อยู่ในความดูแลของพยาบาล (My Patients)
router.get('/api/elderlies/assigned/:nurseId', authMiddleware, roleMiddleware(['nurse', 'admin']), async (req, res) => {
    try {
        const { nurseId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(nurseId)) return res.status(400).json({ message: 'Invalid nurse ID' });
        const assignedList = await Elderly.find({ assignedNurse: nurseId }).populate('userId', 'name profileImage');
        res.json(assignedList);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



// ============================================================
// 3. ELDERLY ROUTES
// ============================================================

// ดึงข้อมูล Elderly ทั้งหมด (แบบละเอียด)
router.get('/api/users/elderly', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const elderly = await Elderly.find().populate('userId', '-password').populate('assignedNurse');
        res.json(elderly);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ดึงข้อมูล Elderly ในรูปแบบ Card (สำหรับหน้าลิสต์รายการ)
router.get('/api/users/elderly-card', authMiddleware, roleMiddleware(['nurse', 'admin', 'relative']), async (req, res) => {
    try {
        const elderlyList = await Elderly.find().populate('userId', 'name profileImage').sort({ createdAt: -1 });
        const formattedData = elderlyList.map(item => ({
            id: item._id,
            name: item.userId?.name || item.name,
            image: item.userId?.profileImage || null,
            age: item.age,
            conditions: item.medicalConditions || [],
            allergies: item.diseaseAllergies || [],
            room: item.room || "-"
        }));
        res.status(200).json(formattedData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ค้นหา Elderly ด้วย userId
router.get('/api/users/elderly/by-user/:userId', authMiddleware, roleMiddleware(['admin', 'nurse', 'relative', 'elderly']), async (req, res) => {
    try {
        const elderly = await Elderly.findOne({ userId: req.params.userId })
            .populate('userId', '-password')
            .populate('assignedNurse');
        if (!elderly) return res.status(404).json({ message: 'Elderly not found' });
        res.json(elderly);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ดึงข้อมูล Elderly รายบุคคล (by _id)
router.get('/api/users/elderly/:id', authMiddleware, roleMiddleware(['admin', 'nurse', 'relative', 'elderly']), async (req, res) => {
    try {
        const elderly = await Elderly.findById(req.params.id).populate('userId', '-password').populate('assignedNurse');
        if (!elderly) return res.status(404).json({ message: 'Elderly not found' });
        res.json(elderly);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================
// 4. RELATIVE ROUTES
// ============================================================

// ดึงรายชื่อญาติทั้งหมด
router.get('/api/users/relatives', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const relatives = await Relative.find().populate('userId', '-password').populate('elderlyId');
        res.json(relatives);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// หน้า Home Summary สำหรับญาติ
router.get('/api/relative/home-summary/:id', authMiddleware, roleMiddleware(['relative']), async (req, res) => {
    try {
        const { id } = req.params;
        let elderly = await Elderly.findById(id).populate('userId', 'name profileImage');
        
        if (!elderly) {
            const relative = await Relative.findOne({ userId: id }).populate({ 
                path: 'elderlyId', 
                populate: { path: 'userId', select: 'name profileImage' } 
            });
            elderly = relative?.elderlyId;
        }

        if (!elderly) return res.status(404).json({ message: 'Elderly data not found' });

        const todayStart = new Date(); todayStart.setUTCHours(0, 0, 0, 0);
        const todayEnd   = new Date(); todayEnd.setUTCHours(23, 59, 59, 999);

        const meds = await Medication.find({
            elderly: elderly._id,
            date: { $gte: todayStart, $lte: todayEnd }
        }).sort({ time: 1 });

        res.json({
            profile: {
                name: elderly.userId?.name || 'Unknown',
                age: elderly.age || 0,
                profileImage: elderly.userId?.profileImage || null,
                elderlyId: elderly._id,
            },
            calories: elderly.newTDEE || elderly.baseTDEE || 0,
            temp: 36.5,
            meds,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Daily Report สำหรับญาติ (TDEE + Meal + Med)
router.get('/api/relative/daily-report/:userId', authMiddleware, roleMiddleware(['relative']), async (req, res) => {
    try {
        const { userId } = req.params;
        const { date } = req.query;
        let elderlyId = null;

        const relative = await Relative.findOne({ userId }).select('elderlyId');
        elderlyId = relative?.elderlyId || (await Elderly.findOne({ userId }).select('_id'))?._id;

        if (!elderlyId) return res.status(404).json({ message: "Elderly not found" });

        const elderlyData = await Elderly.findById(elderlyId).select('baseTDEE');
        const targetDate = date ? new Date(date) : new Date();
        const start = new Date(targetDate).setUTCHours(0, 0, 0, 0);
        const end = new Date(targetDate).setUTCHours(23, 59, 59, 999);

        const [activities, meds, meals, sosList] = await Promise.all([
        Activity.find({ elderly: elderlyId, date: { $gte: start, $lte: end } }),
        Medication.find({ elderly: elderlyId, date: { $gte: start, $lte: end } }),
        Meal.find({ elderly: elderlyId, date: { $gte: start, $lte: end } }),
        SOS.find({ elderly: elderlyId, createdAt: { $gte: start, $lte: end } }).sort({ createdAt: 1 }),
        ]);

        const allTasks = [...activities, ...meds];
        const toLower = (s) => (s ? s.toLowerCase() : '');

        // Calculate Summaries
        const tdeeResult = calculateDailyTDEE(elderlyData?.baseTDEE || 0, activities);
        const consumed = calculateCaloriesConsumed(meals);
        const balance = calculateCalorieBalance(tdeeResult.dailyTDEE, consumed);

        res.json({
            elderlyId: elderlyId,
            summary: {
                total: allTasks.length,
                completed: allTasks.filter(t => ['completed', 'taken'].includes(toLower(t.status))).length,
            },
            medSummary: { total: meds.length, taken: meds.filter(m => toLower(m.status) === 'taken').length },
            mealSummary: {
                mealsCompleted: meals.filter(m => m.status === 'completed').length,
                totalCalories: consumed,
                breakfast: meals.some(m => m.mealType === 'breakfast'), // ★
                lunch:     meals.some(m => m.mealType === 'lunch'),     // ★
                dinner:    meals.some(m => m.mealType === 'dinner'),    // ★
            },
            tdeeSummary: { ...tdeeResult, consumed, ...balance },
            tasks: allTasks,
            meals,
            sos: sosList,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ดึงกิจกรรมของผู้สูงอายุ (เข้าถึงผ่าน userId ของ Relative ได้)
router.get('/api/relative/activities/:id',authMiddleware,roleMiddleware(['relative']),
  async (req, res) => {
  try {
    const { id } = req.params;
    let elderlyId = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      const elder = await Elderly.findById(id).select('_id');
      if (elder) elderlyId = elder._id;
    }
    if (!elderlyId) {
      const relative = await Relative.findOne({ userId: id }).select('elderlyId');
      elderlyId = relative?.elderlyId || null;
    }
    if (!elderlyId) {
      return res.status(404).json({ message: 'ไม่พบผู้สูงอายุที่เกี่ยวข้อง' });
    }

    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const start = new Date(targetDate); start.setUTCHours(0, 0, 0, 0);
    const end   = new Date(targetDate); end.setUTCHours(23, 59, 59, 999);

    const items = await Activity.find({ elderly: elderlyId, date: { $gte: start, $lte: end } }).sort({ startTime: 1 });
    res.json(items);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback report ตาม id (ทั้ง elderlyId หรือ userId)
router.get(
  '/api/relative/reports/activities/:id',
  authMiddleware,
  roleMiddleware(['relative']),
  async (req, res) => {
  try {
    const { id } = req.params;
    let elderlyId = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      const elder = await Elderly.findById(id).select('_id');
      if (elder) {
        elderlyId = elder._id;
      } else {
        const relative = await Relative.findOne({ userId: id }).select('elderlyId');
        elderlyId = relative ? relative.elderlyId : null;
      }
    }
    if (!elderlyId) return res.status(404).json({ message: 'ไม่พบข้อมูลรายงานสำหรับผู้ใช้นี้' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [activities, meds] = await Promise.all([
      Activity.find({ elderly: elderlyId, date: { $gte: today } }),
      Medication.find({ elderly: elderlyId, date: { $gte: today } }),
    ]);

    const allTasks = [...activities, ...meds];
    const toLower = (s) => (typeof s === 'string' ? s.toLowerCase() : '');
    const summary = {
      total: allTasks.length,
      completed: allTasks.filter((t) => ['completed', 'taken'].includes(toLower(t.status))).length,
      inProgress: allTasks.filter((t) => toLower(t.status) === 'in progress').length,
      scheduled: allTasks.filter((t) => ['scheduled', 'upcoming'].includes(toLower(t.status))).length,
    };

    res.json({ summary, tasks: allTasks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ============================================================
// 5. ACTIVITY & MEDICATION SHARED ROUTES
// ============================================================

// ดึงข้อมูลกิจกรรม (รองรับ Filter elderlyId ผ่าน Query)
router.get('/api/activity', authMiddleware, roleMiddleware(['nurse', 'relative', 'admin', 'elderly']), async (req, res) => {
    try {
        const { elderlyId } = req.query;
        const today = new Date(); today.setHours(0,0,0,0);
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
        const filter = elderlyId 
          ? { elderly: elderlyId, date: { $gte: today, $lt: tomorrow } } 
          : { date: { $gte: today, $lt: tomorrow } };
        const activities = await Activity.find(filter).sort({ date: 1, startTime: 1 });

        res.status(200).json(activities);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

// ดึงข้อมูลยา (ต้องมี elderlyId)
router.get('/api/medication', authMiddleware, roleMiddleware(['nurse', 'relative', 'admin', 'elderly']), async (req, res) => {
    try {
        const { elderlyId } = req.query;
        if (!elderlyId) return res.status(400).json({ message: "Elderly ID is required" });
        const today = new Date(); today.setHours(0,0,0,0);
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
        const medications = await Medication.find({ 
          elderly: elderlyId,
          date: { $gte: today, $lt: tomorrow }
        }).sort({ time: 1 });

        res.status(200).json(medications);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ดึง Master Data: Activity Types & Ingredients
router.get('/api/activity-types', authMiddleware, async (req, res) => {
    try {
        const { category } = req.query;
        const filter = category ? { category } : {};
        const types = await ActivityType.find(filter).sort({ category: 1, name: 1 });
        res.json(types);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/api/ingredients', authMiddleware, async (req, res) => {
    try {
        const { category, search } = req.query;
        const filter = {};
        if (category) filter.category = category;
        if (search) filter.name = { $regex: search, $options: 'i' };
        const items = await Ingredient.find(filter).sort({ name: 1 });
        res.json(items);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ใช้สำหรับหน้า Home เพื่อคำนวณจำนวนงานค้างรวมของพยาบาล
router.get('/api/activity/all',authMiddleware,roleMiddleware(['admin','nurse','relative','elderly']),
  async (req, res) => {
  try {
    // ดึงงานทั้งหมดและเรียงตามวันที่และเวลา
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const activities = await Activity.find({ 
      date: { $gte: today, $lt: tomorrow } 
    }).sort({ date: 1, startTime: 1 });

    res.status(200).json(activities);
  } catch (error) {
    console.error("GET Activity Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// Placeholder routes
router.get('/api/notifications', authMiddleware, roleMiddleware(['relative', 'nurse', 'admin']), async (req, res) => {
    try {
        const userId = req.user?.userId || req.user?.id; // ✅ รองรับทั้งสองแบบ
        
        if (!userId) return res.status(400).json({ message: 'User ID not found in token' });
        
        const notifications = await Notification.find({ recipient: userId })
            .sort({ date: -1 })
            .limit(50);
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/api/meals', authMiddleware, roleMiddleware(['nurse', 'admin', 'relative', 'elderly']), async (req, res) => {
    try {
        const { elderlyId, date } = req.query;
        if (!elderlyId) return res.status(400).json({ message: "Elderly ID is required" });

        const today = new Date(); today.setHours(0,0,0,0);
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

        // ถ้าส่ง date มา ใช้วันนั้น / ถ้าไม่ส่งใช้วันนี้
        const targetDate = date ? new Date(date) : today;
        const start = new Date(targetDate); start.setHours(0,0,0,0);
        const end = new Date(targetDate); end.setHours(23,59,59,999);

        const meals = await Meal.find({
            elderly: elderlyId,
            date: { $gte: start, $lte: end }
        }).sort({ createdAt: 1 });

        res.status(200).json(meals);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get(
  '/api/reports',
  authMiddleware,
  roleMiddleware(['relative','nurse','admin']),
  async (req, res) => res.json([])
);

router.get(
  '/api/threads',
  authMiddleware,
  roleMiddleware(['relative','nurse','admin']),
  async (req, res) => res.json([])
);


// ============================================================
// 6. SYSTEM & DEBUG ROUTES
// ============================================================

router.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));

router.get('/api/debug/report-context/:userId', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;
        const relative = await Relative.findOne({ userId }).select('elderlyId').lean();
        const elder = await Elderly.findOne({ userId }).select('_id').lean();
        res.json({ userId, resolvedElderlyId: relative?.elderlyId || elder?._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/', (req, res) => res.send('Caregiver API Service is Running'));

router.get('/api/evaluations/:elderlyId', authMiddleware, roleMiddleware(['nurse', 'admin', 'relative']), async (req, res) => {
  try {
    const { elderlyId } = req.params;

    const evaluations = await Evaluation.find({ elderly: elderlyId })
    .populate({ path: 'relative', model: 'User', select: 'name profileImage' })
    .populate({ path: 'nurse', populate: { path: 'userId', select: 'name profileImage' } })
    .sort({ date: -1 });

    const avgRating = evaluations.length
      ? (evaluations.reduce((sum, e) => sum + e.rating, 0) / evaluations.length).toFixed(1)
      : 0;

    res.json({
      total: evaluations.length,
      avgRating: Number(avgRating),
      evaluations
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// 7. /chat/:chatRoomId/messages
// =======================
// ================= GET CHAT USERS =================
router.get("/api/chat/users", authMiddleware, async (req, res) => {
  try {

    const { userId, role } = req.user;
    let result = [];

    // ================= ADMIN =================
    if (role === "admin") {

      const users = await User.find({
        role: { $in: ["nurse", "relative"] }
      }).select("name role profileImage");

      result = users.map(u => ({
        id: u._id,
        name: u.name,
        role: u.role,
        profileImage: u.profileImage,
        userModel: "User"
      }));

    }

    // ================= NURSE =================
    else if (role === "nurse") {

      // หา nurse profile
      const nurse = await Nurse.findOne({ userId });

      if (!nurse) return res.json([]);

      // หา elderly ที่ nurse ดูแล
      const elderlies = await Elderly.find({
        assignedNurse: nurse._id
      });

      const elderlyIds = elderlies.map(e => e._id);

      // หา relatives ของ elderly
      const relatives = await Relative.find({
        elderlyId: { $in: elderlyIds }
      }).populate("userId", "name role profileImage");

      // หา admin
      const admins = await Admin.find().select("username profileImage");

      const relativeList = relatives
        .filter(r => r.userId)   // ← เพิ่มบรรทัดนี้
        .map(r => ({
        id: r.userId._id,
        name: r.userId.name,
        role: r.userId.role,
        profileImage: r.userId.profileImage,
        userModel: "User"
    }))

      const adminList = admins.map(a => ({
        id: a._id,
        name: a.username,
        role: "admin",
        profileImage: a.profileImage,
        userModel: "Admin"
      }));

      result = [...adminList, ...relativeList];

    }

    // ================= RELATIVE =================
    else if (role === "relative") {

      const relative = await Relative.findOne({ userId });

      if (!relative) return res.json([]);

      const elderly = await Elderly.findById(relative.elderlyId);

      if (!elderly) return res.json([]);

      const nurse = await Nurse.findById(elderly.assignedNurse);

      let nurseUser = null;

      if (nurse) {
        nurseUser = await User.findById(nurse.userId)
          .select("name role profileImage");
      }

      const admins = await Admin.find().select("username profileImage");

      const nurseList = nurseUser ? [{
        id: nurseUser._id,
        name: nurseUser.name,
        role: nurseUser.role,
        profileImage: nurseUser.profileImage,
        userModel: "User"
      }] : [];

      const adminList = admins.map(a => ({
        id: a._id,
        name: a.username,
        role: "admin",
        profileImage: a.profileImage,
        userModel: "Admin"
      }));

      result = [...adminList, ...nurseList];

    }

    // ================= JOIN CHATROOM =================
    const myId = req.user.userId;

    const rooms = await ChatRoom.find({
      "participants.userId": myId
    }).lean();


    result = result.map(contact => {

      const room = rooms.find(r =>
        r.participants.some(p =>
          String(p.userId) === String(contact.id)
        )
      );

      return {
        ...contact,
        lastMessage: room?.lastMessage || null,
        updatedAt: room?.updatedAt || null
      };

    });


    // ================= SORT ล่าสุดก่อน =================
    result.sort((a, b) => {

      if (!a.updatedAt) return 1;
      if (!b.updatedAt) return -1;

      return new Date(b.updatedAt) - new Date(a.updatedAt);

    });
    
    res.json(result);

  } catch (err) {

    console.error(err);
    res.status(500).json({ message: "Server error" });

  }
});

router.get("/api/chat/messages/:roomId", authMiddleware, async (req, res) => {
  try {

    const { roomId } = req.params;
    const userId = req.user.userId;

    const room = await ChatRoom.findById(roomId);

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    const isParticipant = room.participants.some(
      p => p.userId.toString() === userId
    );

    if (!isParticipant) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messages = await Message.find({
      chatRoomId: roomId
    })
    .sort({ createdAt: 1 })
    .lean();

    res.json(messages);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching messages" });
  }
});


router.get("/api/chat/rooms", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const rooms = await ChatRoom.find({
      "participants.userId": userId
    })
    .sort({ updatedAt: -1 })
    .lean();

    res.json(rooms);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching rooms" });
  }
});


//------------SOS-------------------
router.get('/api/sos/active', authMiddleware, roleMiddleware(['nurse', 'admin']), async (req, res) => {
  try {
    const sosList = await SOS.find({ status: { $in: ['active', 'responded'] } })
      .populate({ path: 'elderly', populate: { path: 'userId', select: 'name profileImage' } })
      .sort({ createdAt: -1 });
    res.json(sosList);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: เช็คสถานะ SOS ของ elderly (relative ดู)
router.get('/api/sos/elderly/:elderlyId', authMiddleware, roleMiddleware(['relative', 'nurse', 'admin']), async (req, res) => {
  try {
    const sos = await SOS.findOne({
      elderly: req.params.elderlyId,
      status: { $in: ['active', 'responded'] },
    });
    res.json({ hasSOS: !!sos, sos: sos || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/sos/history', authMiddleware, roleMiddleware(['nurse', 'admin']), async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { userId, role } = req.user;
    let elderlyIds = null;

    //ถ้าเป็น nurse → filter เฉพาะ elderly ที่ตัวเองดูแล
    if (role === 'nurse') {
      const nurse = await Nurse.findOne({ userId }).select('_id');
      if (nurse) {
        const elderlies = await Elderly.find({ assignedNurse: nurse._id }).select('_id');
        elderlyIds = elderlies.map(e => e._id);
      }
    }

    const filter = {
      status: 'resolved',
      createdAt: { $gte: thirtyDaysAgo },
      ...(elderlyIds && { elderly: { $in: elderlyIds } }) // ✅ admin ไม่ filter
    };

    const sosList = await SOS.find(filter)
      .populate({ path: 'elderly', populate: { path: 'userId', select: 'name profileImage' } })
      .sort({ createdAt: -1 });

    res.json(sosList);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/notifications/call-history', authMiddleware, roleMiddleware(['nurse', 'admin']), async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { userId, role } = req.user;
    let recipientFilter = {};

    // nurse → ดูเฉพาะของตัวเอง / admin → ดูทั้งหมด
    if (role === 'nurse') {
      recipientFilter = { recipient: userId };
    }

    const calls = await Notification.find({
      ...recipientFilter,
      type: 'call_caregiver',
      createdAt: { $gte: thirtyDaysAgo },
    })
      .populate({
        path: 'elderly',
        populate: { path: 'userId', select: 'name profileImage' },
      })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(calls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//------------Care Report-------------------
router.get('/api/care-reports/:elderlyId', authMiddleware, roleMiddleware(['admin', 'nurse', 'relative']), async (req, res) => {
    try {
        const { elderlyId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(elderlyId)) {
            return res.status(400).json({ message: 'Invalid elderly ID' });
        }

        const reports = await CareReport.find({ elderly: elderlyId })
            .populate({ path: 'nurse', populate: { path: 'userId', select: 'name profileImage' } })
            .sort({ date: -1 })
            .limit(20);

        res.json(reports);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;