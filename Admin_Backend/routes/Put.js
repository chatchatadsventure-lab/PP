const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { upload, deleteImage } = require('../Utils/imageHandler');
const User = require('../Model/User');
const Nurse = require('../Model/Nurse');
const Elderly = require('../Model/Elderly');
const Relative = require('../Model/Relative');
const Admin = require('../Model/Admin');
const Activity = require('../Activity/Activity');
const Medication = require('../MED/Medication');
const Notification = require('../Notification/Notification');
const { authMiddleware, roleMiddleware } = require('../Login/authMiddleware');
const Ingredient = require('../Ingredient/Ingredient');
const bcrypt = require('bcryptjs');
const SOS = require('../SOS/SOS');
const { sendPushNotification } = require('../Utils/sendPushNotification');
// ── helper: หา relative ที่ผูกกับ elderly แล้วสร้าง notification ──
async function notifyRelative(elderlyId, type, title, message, refId, refModel) {
  try {

    const relatives = await Relative.find({ elderlyId }).select('userId');

    if (!relatives.length) return;

    for (const relative of relatives) {

      await Notification.create({
        recipient: relative.userId,
        elderly: elderlyId,
        type,
        title,
        message,
        refId: refId || null,
        refModel: refModel || null,
        date: new Date()
      });

      const user = await User.findById(relative.userId);

      if (user?.expoPushToken) {
        await sendPushNotification(
          user.expoPushToken,
          title,
          message
        );
      }

    }

  } catch (err) {
    console.error('notifyRelative error:', err.message);
  }
}

const safeParse = (data, defaultValue) => {
  try {
    if (!data || data === "undefined") return defaultValue;
    return typeof data === 'string' ? JSON.parse(data) : data;
  } catch (e) {
    console.error("JSON Parse Error:", e);
    return defaultValue;
  }
};

// ==================== UPDATE ROUTES ====================

// ✏️ อัปเดท Nurse (สำหรับ settings)
router.put('/api/users/nurses/:id', authMiddleware, roleMiddleware(['admin']),
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'licenseImage', maxCount: 5 },
    { name: 'certificateImages', maxCount: 5 }
  ]),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid nurse id' });
      }

      const nurse = await Nurse.findById(id);
      if (!nurse) {
        return res.status(404).json({ message: 'Nurse not found' });
      }

      // ✏️ อัปเดท User fields (name, email, phone, address)
      // ⚠ ห้ามแก้ password ผ่าน route นี้
      const { name, email, phone, address, specialization, yearsOfExperience, password } = req.body;

      if (password !== undefined) {
        return res.status(403).json({ message: 'Password cannot be updated here. Please use change-password endpoint.' });
      }

      const user = await User.findById(nurse.userId);
      if (user) {
        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;
        if (phone !== undefined) user.phone = phone;
        if (address !== undefined) user.address = address;
        await user.save();
      }

      // ✏️ อัปเดท Nurse fields
      if (specialization !== undefined) nurse.specialization = specialization;
      if (yearsOfExperience !== undefined) nurse.yearsOfExperience = Number(yearsOfExperience);

      if (req.files?.profileImage) {
        const user = await User.findById(nurse.userId);
        if (user) {
          // ลบรูปเก่าจาก Cloudinary
          if (user.profileImage) {
            await deleteImage(user.profileImage);
          }
          user.profileImage = req.files.profileImage[0].path;
          await user.save();
        }
      }

      if (req.files?.licenseImage) {
        // เก็บรูปเก่า ไม่ลบอัตโนมัติ (ให้ user ลบเอง)
        const newImages = req.files.licenseImage.map(f => f.path);
        nurse.licenseImage.push(...newImages);
      }

      if (req.files?.certificateImages) {
        // เก็บรูปเก่า ไม่ลบอัตโนมัติ (ให้ user ลบเอง)
        const newImages = req.files.certificateImages.map(f => f.path);
        nurse.certificateImages.push(...newImages);
      }

      const updatedNurse = await nurse.save();

      res.json({
        message: 'Nurse updated successfully',
        nurse: updatedNurse
      });

    } catch (error) {
      console.error('Update Nurse Error:', error);
      res.status(500).json({
        message: 'Error updating nurse',
        error: error.message
      });
    }
  }
);

// ✏️ อัปเดท Elderly (สำหรับ settings)
router.put('/api/users/elderly/:id', authMiddleware, roleMiddleware(['admin']),
  upload.fields([{ name: 'profileImage', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid elderly id' });
      }

      const elderly = await Elderly.findById(id);
      if (!elderly) {
        return res.status(404).json({ message: 'Elderly not found' });
      }

      // ✏️ อัปเดท Elderly fields
      // ⚠ ห้ามแก้ password ผ่าน route นี้
      const { name, email, phone, address, dateOfBirth, age, gender, weight, height, allergies, medicalConditions, medications, password } = req.body;

      if (password !== undefined) {
        return res.status(403).json({ message: 'Password cannot be updated here. Please use change-password endpoint.' });
      }

      // Update User fields
      const user = await User.findById(elderly.userId);
      if (user) {
        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;
        if (phone !== undefined) user.phone = phone;
        if (address !== undefined) user.address = address;
        await user.save();
      }

      // Update Elderly fields
      if (dateOfBirth !== undefined) elderly.dateOfBirth = dateOfBirth;
      if (age !== undefined) elderly.age = Number(age);
      if (gender !== undefined) elderly.gender = gender;
      if (weight !== undefined) elderly.weight = Number(weight);
      if (height !== undefined) elderly.height = Number(height);
      

      const numAge = elderly.age || 0;
      const numWeight = elderly.weight || 0;
      const numHeight = elderly.height || 0;

      let BMR;

      if (elderly.gender === "female") {
        BMR = (10 * numWeight) + (6.25 * numHeight) - (5 * numAge) - 161;
      } else {
        BMR = (10 * numWeight) + (6.25 * numHeight) - (5 * numAge) + 5;
      }

      elderly.baseTDEE = Math.round(BMR);
      elderly.newTDEE = Math.round(BMR);
      
      if (allergies !== undefined) elderly.foodAllergies = safeParse(allergies, elderly.foodAllergies);
      if (medicalConditions !== undefined) elderly.medicalConditions = safeParse(medicalConditions, elderly.medicalConditions);
      if (medications !== undefined) elderly.medications = safeParse(medications, elderly.medications);

      if (req.files?.profileImage) {
        const user = await User.findById(elderly.userId);
        if (user) {
          // ลบรูปเก่าจาก Cloudinary
          if (user.profileImage) {
            await deleteImage(user.profileImage);
          }
          user.profileImage = req.files.profileImage[0].path;
          await user.save();
        }
      }

      const updatedElderly = await elderly.save();

      res.json({
        message: 'Elderly updated successfully',
        elderly: updatedElderly
      });

    } catch (error) {
      console.error('Update Elderly Error:', error);
      res.status(500).json({
        message: 'Error updating elderly',
        error: error.message
      });
    }
  }
);

// ✏️ อัปเดท Relative (สำหรับ settings)
router.put('/api/users/relatives/:id', authMiddleware, roleMiddleware(['admin']),
  upload.fields([{ name: 'profileImage', maxCount: 1 }]),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid relative id' });
      }

      const relative = await Relative.findById(id);
      if (!relative) {
        return res.status(404).json({ message: 'Relative not found' });
      }

      // ✏️ อัปเดท Relative fields
      // ⚠ ห้ามแก้ password ผ่าน route นี้
      const { name, email, phone, address, relationship, relationshipDetail, password } = req.body;

      if (password !== undefined) {
        return res.status(403).json({ message: 'Password cannot be updated here. Please use change-password endpoint.' });
      }

      // Update User fields
      const user = await User.findById(relative.userId);
      if (user) {
        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;
        if (phone !== undefined) user.phone = phone;
        if (address !== undefined) user.address = address;
        await user.save();
      }

      // Update Relative fields
      if (relationship !== undefined) relative.relationship = relationship;
      if (relationshipDetail !== undefined) relative.relationshipDetail = relationshipDetail;

      if (req.files?.profileImage) {
        const user = await User.findById(relative.userId);
        if (user) {
          // ลบรูปเก่าจาก Cloudinary
          if (user.profileImage) {
            await deleteImage(user.profileImage);
          }
          user.profileImage = req.files.profileImage[0].path;
          await user.save();
        }
      }

      const updatedRelative = await relative.save();

      res.json({
        message: 'Relative updated successfully',
        relative: updatedRelative
      });

    } catch (error) {
      console.error('Update Relative Error:', error);
      res.status(500).json({
        message: 'Error updating relative',
        error: error.message
      });
    }
  }
);

// ✏️ Assign Nurse ให้ Elderly
router.put('/api/elderly/assign-nurse', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { elderlyId, nurseId } = req.body;

    const elderly = await Elderly.findById(elderlyId);
    if (!elderly) return res.status(404).json({ message: 'Elderly not found' });

    const newNurse = await Nurse.findById(nurseId);
    if (!newNurse) return res.status(404).json({ message: 'Nurse not found' });

    // ถ้ามีพยาบาลอยู่แล้ว → เอาออกก่อน
    if (elderly.assignedNurse) {
      const oldNurse = await Nurse.findById(elderly.assignedNurse);

      if (oldNurse) {
        oldNurse.patientCount = Math.max(0, oldNurse.patientCount - 1);
        await oldNurse.save();
      }

      elderly.assignedNurse = null;
    }

    // เช็ค nurse ใหม่ว่าเต็มหรือยัง
    const MAX_PATIENTS = 3;
    if (newNurse.patientCount >= MAX_PATIENTS) {
      return res.status(400).json({ message: 'Nurse is full' });
    }

    // ✅ assign nurse ใหม่
    elderly.assignedNurse = nurseId;
    await elderly.save();

    newNurse.patientCount = (newNurse.patientCount || 0) + 1;
    await newNurse.save();

    res.status(200).json({
      message: 'Reassigned nurse successfully',
      elderly
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ✏️ Deselect Nurse ออกจาก Elderly
router.put('/api/elderly/deselect-nurse', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { elderlyId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(elderlyId)) {
      return res.status(400).json({ message: 'Invalid elderly id' });
    }

    const elderly = await Elderly.findById(elderlyId);
    if (!elderly) {
      return res.status(404).json({ message: 'Elderly not found' });
    }

    // ถ้าไม่มี nurse อยู่แล้ว
    if (!elderly.assignedNurse) {
      return res.status(400).json({ message: 'Elderly has no assigned nurse' });
    }

    const nurse = await Nurse.findById(elderly.assignedNurse);
    if (nurse) {
      nurse.patientCount = Math.max(0, (nurse.patientCount || 0) - 1);
      await nurse.save();
    }

    // set assignedNurse เป็น null
    elderly.assignedNurse = null;
    await elderly.save();

    res.status(200).json({
      message: 'Nurse deselected successfully',
      elderly
    });

  } catch (err) {
    console.error('Deselect Nurse Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== Admin update =====
router.put('/api/admins/:id', authMiddleware, roleMiddleware(['admin']), upload.single('profileImage'), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid admin id' });

    const admin = await Admin.findById(id).select('+password');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    const { username, email, password } = req.body;
    if (username !== undefined) admin.username = username;
    if (email !== undefined) admin.email = email;
    // ❗ ห้ามแก้ไข password ผ่าน route นี้ (ต้องใช้ change-password endpoint แทน)
    if (password !== undefined && password !== '') {
      return res.status(403).json({ message: 'Password cannot be updated here. Please use change-password endpoint.' });
    }

    if (req.file) {
      if (admin.profileImage) {
        try { await deleteImage(admin.profileImage); } catch (e) { console.warn('Failed to delete old admin image:', e.message); }
      }
      admin.profileImage = req.file.path;
    }

    const updated = await admin.save();
    const out = updated.toObject();
    delete out.password;
    res.json({ message: 'Admin updated successfully', admin: out });
  } catch (err) {
    console.error('Update Admin Error:', err);
    res.status(500).json({ message: 'Error updating admin', error: err.message });
  }
});


  router.put('/api/ingredient/:id', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
  try {
    const { name, category, caloriesPerGram, unit, description } = req.body;

    const validCategories = ['Protein', 'Carbohydrate', 'Fat', 'Vegetable', 'Fruit'];
    if (category && !validCategories.includes(category)) {
      return res.status(400).json({ message: `Invalid category. Must be one of: ${validCategories.join(', ')}` });
    }

    const updatedIngredient = await Ingredient.findByIdAndUpdate(
      req.params.id,
      {
        name,
        category,
        caloriesPerGram,
        unit,
        description
      },
      { new: true, runValidators: true }
    );

    if (!updatedIngredient) {
      return res.status(404).json({ message: "Ingredient not found" });
    }

    res.status(200).json({
      message: "Ingredient updated successfully",
      data: updatedIngredient
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Ingredient name already exists" });
    }
    console.error("Update Ingredient Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// ✏️ Admin ตั้งรหัสให้ User (relative / nurse / elderly)
router.put(
  '/api/users/:userId/change-password',
  authMiddleware,
  roleMiddleware(['admin']),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { newPassword } = req.body;

      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: 'Invalid user id' });
      }

      if (!newPassword) {
        return res.status(400).json({ message: 'New password is required' });
      }

      const user = await User.findById(userId).select('+password');
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // hash password ใหม่
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      user.password = hashedPassword;
      await user.save();

      res.status(200).json({
        message: 'Password updated successfully'
      });

    } catch (error) {
      console.error('Change Password Error:', error);
      res.status(500).json({
        message: 'Error changing password',
        error: error.message
      });
    }
  }
);

// ✏️ อัปเดทสถานะกิจกรรมเป็น Completed
router.put('/api/activities/complete/:id', async (req, res) => {
  try {
    const updatedActivity = await Activity.findByIdAndUpdate(
      req.params.id,
      {
        status: 'Completed',
        completedAt: Date.now()
      },
      { new: true }
    );

    if (!updatedActivity) return res.status(404).json({ message: 'Activity not found' });

    // ★ แจ้ง relative ว่ากิจกรรมเสร็จแล้ว
    await notifyRelative(
      updatedActivity.elderly,
      'activity',
      '🏃 กิจกรรมเสร็จแล้ว',
      `"${updatedActivity.topic}" เสร็จเรียบร้อยแล้ว (${updatedActivity.startTime} – ${updatedActivity.endTime})`,
      updatedActivity._id,
      'Activity'
    );

    res.json(updatedActivity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put(
  '/api/activity/:id',
  authMiddleware,
  roleMiddleware(['nurse', 'admin']),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid activity id' });
      }

      const updated = await Activity.findByIdAndUpdate(
        id,
        { ...req.body },
        { new: true }
      );

      if (!updated) {
        return res.status(404).json({ message: 'Activity not found' });
      }

      res.json({
        message: 'Activity updated successfully',
        data: updated
      });

    } catch (error) {
      console.error('Update Activity Error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Activity toggle กลับเป็น Pending
router.put('/api/activities/pending/:id',authMiddleware,roleMiddleware(['nurse', 'admin']),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid activity id' });
      }

      const updatedActivity = await Activity.findByIdAndUpdate(
        id,
        {
          status: 'Upcoming',
          completedAt: null
        },
        { new: true }
      );

      if (!updatedActivity)
        return res.status(404).json({ message: 'Activity not found' });

      res.json({
        message: 'Activity reverted to pending',
        data: updatedActivity
      });

    } catch (error) {
      console.error('Revert Activity Error:', error);
      res.status(500).json({ error: error.message });
    }
  }
);



// ✏️ อัปเดทสถานะยาเป็น Taken
router.put('/api/medication/taken/:id', async (req, res) => {
  try {
    const updatedMed = await Medication.findByIdAndUpdate(
      req.params.id,
      { status: 'Taken', takenAt: new Date() },
      { new: true }
    );

    if (!updatedMed) return res.status(404).json({ message: 'Medication not found' });

    // ★ แจ้ง relative ว่าให้ยาแล้ว
    await notifyRelative(
      updatedMed.elderly,
      'medication',
      '💊 ให้ยาแล้ว',
      `ให้ยา ${updatedMed.name} (${updatedMed.quantity} ${updatedMed.unit}) เวลา ${updatedMed.time} เรียบร้อยแล้ว`,
      updatedMed._id,
      'Medication'
    );

    res.json(updatedMed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✏️ อัปเดทสถานะยาเป็น Missed
router.put('/api/medication/missed/:id', async (req, res) => {
  try {
    const updatedMed = await Medication.findByIdAndUpdate(
      req.params.id,
      { status: 'Missed' },
      { new: true }
    );

    if (!updatedMed) return res.status(404).json({ message: 'Medication not found' });

    // ★ แจ้ง relative ว่ายาพลาด
    await notifyRelative(
      updatedMed.elderly,
      'medication',
      '⚠️ พลาดยา',
      `ยา ${updatedMed.name} (${updatedMed.quantity} ${updatedMed.unit}) เวลา ${updatedMed.time} ยังไม่ได้รับ`,
      updatedMed._id,
      'Medication'
    );

    res.json(updatedMed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.put('/api/medication/:id', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const { name, quantity, unit, time, date } = req.body;

        const updated = await Medication.findByIdAndUpdate(
            req.params.id,
            { name, quantity, unit, time, date },
            { new: true }
        );

        if (!updated) return res.status(404).json({ message: 'Medication not found' });

        res.json({ message: 'Medication updated successfully', data: updated });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});


// พยาบาลแก้ค่า baseTDEE ได้
router.put('/api/elderly/:id/tdee', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
  try {
    const { baseTDEE } = req.body;

    if (!baseTDEE || isNaN(baseTDEE)) {
      return res.status(400).json({ message: 'baseTDEE must be a valid number' });
    }

    const elderly = await Elderly.findByIdAndUpdate(
      req.params.id,
      { baseTDEE: Number(baseTDEE), newTDEE: Number(baseTDEE) },
      { new: true }
    );

    if (!elderly) return res.status(404).json({ message: 'Elderly not found' });

    res.json({ message: 'TDEE updated successfully', elderly });

  } catch (err) {
    console.error('Update TDEE Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

//------------------SOS------------------
router.put('/api/sos/:id/respond', authMiddleware, roleMiddleware(['nurse']), async (req, res) => {
  try {
    const sos = await SOS.findById(req.params.id);
    if (!sos) return res.status(404).json({ message: 'ไม่พบ SOS' });
    if (sos.status !== 'active') return res.status(400).json({ message: 'SOS นี้ถูกตอบสนองแล้ว' });

    sos.status = 'responded';
    sos.respondedBy = req.user.userId;
    sos.respondedAt = new Date();
    await sos.save();

    const payload = { sosId: sos._id, elderlyId: sos.elderly, status: 'responded' };
    
    const elderlyData = await Elderly.findById(sos.elderly).select('userId');
    if (elderlyData && elderlyData.userId) {
        req.io.to(`user:${elderlyData.userId}`).emit('sosResponded', payload);
    }

    const relative = await Relative.findOne({ elderlyId: sos.elderly }).select('userId');
    if (relative) {
      await Notification.create({
        recipient: relative.userId,
        elderly: sos.elderly,
        type: 'sos',
        title: '✅ พยาบาลรับเรื่องแล้ว',
        message: 'พยาบาลกำลังเดินทางไปช่วยเหลือ',
        refId: sos._id,
        refModel: 'SOS',
        date: new Date(),
      });
      req.io.to(`user:${relative.userId}`).emit('sosUpdated', payload);
    }

    req.io.to('role:admin').emit('sosUpdated', payload);
    res.json({ message: 'รับเรื่อง SOS แล้ว', sos });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Nurse/Admin ปิด SOS
router.put('/api/sos/:id/resolve', authMiddleware, roleMiddleware(['nurse', 'admin']), async (req, res) => {
  try {
    const { note } = req.body;
    const sos = await SOS.findById(req.params.id);
    if (!sos) return res.status(404).json({ message: 'ไม่พบ SOS' });
    if (sos.status === 'resolved') return res.status(400).json({ message: 'SOS นี้ถูกปิดแล้ว' });

    sos.status = 'resolved';
    sos.resolvedAt = new Date();
    if (note) sos.note = note;
    await sos.save();

    const payload = { sosId: sos._id, elderlyId: sos.elderly, status: 'resolved' };
    
    const elderlyData = await Elderly.findById(sos.elderly).select('userId');
    if (elderlyData && elderlyData.userId) {
        req.io.to(`user:${elderlyData.userId}`).emit('sosResolved', payload);
    }

    const relative = await Relative.findOne({ elderlyId: sos.elderly }).select('userId');
    if (relative) {
      req.io.to(`user:${relative.userId}`).emit('sosUpdated', payload);
    }
    req.io.to('role:admin').emit('sosUpdated', payload);

    res.json({ message: 'ปิด SOS เรียบร้อย', sos });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/api/users/update-push-token', authMiddleware, async (req, res) => {
  try {
    const { pushToken } = req.body;
    await User.findByIdAndUpdate(req.user.userId, { expoPushToken: pushToken });
    res.json({ message: 'Push Token updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark notification อ่านแล้ว (ทีละอัน)
router.put('/api/notifications/:id/read', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { userId } = req.user;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid notification id' });
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: id, recipient: userId }, // กัน user อื่น mark ของคนอื่น
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        res.json({ message: 'Marked as read', data: notification });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Mark ทั้งหมดเป็นอ่านแล้ว
router.put('/api/notifications/read-all', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.user;

        await Notification.updateMany(
            { recipient: userId, isRead: false },
            { isRead: true }
        );

        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;