const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { deleteImage } = require('../Utils/imageHandler');
const User = require('../Model/User');
const Nurse = require('../Model/Nurse');
const Elderly = require('../Model/Elderly');
const Relative = require('../Model/Relative');
const Admin = require('../Model/Admin');
const { authMiddleware , roleMiddleware} = require('../Login/authMiddleware');
const Ingredient = require('../Ingredient/Ingredient');
const Activity = require('../Activity/Activity');
const Medication = require('../MED/Medication');
// ==================== DELETE ROUTES ====================

// 🗑️ ลบ licenseImage ตัวใดตัวหนึ่งของ Nurse
router.delete(
  '/api/users/nurses/:id/license-image/:index',
  authMiddleware,
  roleMiddleware(['admin']),
  async (req, res) => {
    try {
      const { id, index } = req.params;
      const imageIndex = Number(index);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid nurse id' });
      }

      const nurse = await Nurse.findById(id);
      if (!nurse) {
        return res.status(404).json({ message: 'Nurse not found' });
      }

      if (!nurse.licenseImage || !nurse.licenseImage[imageIndex]) {
        return res.status(400).json({ message: 'License image not found' });
      }

      // ✅ ลบจาก Cloudinary
      const imageUrl = nurse.licenseImage[imageIndex];
      await deleteImage(imageUrl);

      // ✅ ลบจาก Database (เอาออกจาก array)
      nurse.licenseImage = nurse.licenseImage.filter((_, i) => i !== imageIndex);
      await nurse.save();

      res.json({
        message: 'License image deleted successfully',
        nurse
      });

    } catch (error) {
      console.error('Delete License Image Error:', error);
      res.status(500).json({
        message: 'Error deleting license image',
        error: error.message
      });
    }
  }
);



// 🗑️ ลบ certificateImages ตัวใดตัวหนึ่งของ Nurse
router.delete('/api/users/nurses/:id/certificate-image/:index', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { id, index } = req.params;
    const imageIndex = Number(index);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid nurse id' });
    }

    const nurse = await Nurse.findById(id);
    if (!nurse) {
      return res.status(404).json({ message: 'Nurse not found' });
    }

    if (!nurse.certificateImages || !nurse.certificateImages[imageIndex]) {
      return res.status(400).json({ message: 'Certificate image not found' });
    }

    // ลบจาก Cloudinary
    const imageUrl = nurse.certificateImages[imageIndex];
    await deleteImage(imageUrl);

    // ลบจาก Database (เอาออกจาก array)
    nurse.certificateImages = nurse.certificateImages.filter((_, i) => i !== imageIndex);
    await nurse.save();

    res.json({
      message: 'Certificate image deleted successfully',
      nurse
    });

  } catch (error) {
    console.error('Delete Certificate Image Error:', error);
    res.status(500).json({
      message: 'Error deleting certificate image',
      error: error.message
    });
  }
});

// 🗑️ ลบ Nurse (ลบ user ไปด้วย)
router.delete('/api/users/nurses/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid nurse id' });
    }

    const nurse = await Nurse.findById(id);
    if (!nurse) {
      return res.status(404).json({ message: 'Nurse not found' });
    }

    // 🗑️ ลบ User ด้วย
    const userId = nurse.userId;
    await User.findByIdAndDelete(userId);
    await Nurse.findByIdAndDelete(id);

    res.json({
      message: 'Nurse and associated user deleted successfully'
    });

  } catch (error) {
    console.error('Delete Nurse Error:', error);
    res.status(500).json({
      message: 'Error deleting nurse',
      error: error.message
    });
  }
});

// 🗑️ ลบ Elderly (ลบ user ไปด้วย)
router.delete('/api/users/elderly/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid elderly id' });
    }

    const elderly = await Elderly.findById(id);
    if (!elderly) {
      return res.status(404).json({ message: 'Elderly not found' });
    }

    // 🗑️ ลบ User ด้วย
    const userId = elderly.userId;
    await User.findByIdAndDelete(userId);
    await Elderly.findByIdAndDelete(id);

    res.json({
      message: 'Elderly and associated user deleted successfully'
    });

  } catch (error) {
    console.error('Delete Elderly Error:', error);
    res.status(500).json({
      message: 'Error deleting elderly',
      error: error.message
    });
  }
});

// 🗑️ ลบ Relative (ลบ user ไปด้วย)
router.delete('/api/users/relatives/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid relative id' });
    }

    const relative = await Relative.findById(id);
    if (!relative) {
      return res.status(404).json({ message: 'Relative not found' });
    }

    // 🗑️ ลบ User ด้วย
    const userId = relative.userId;
    await User.findByIdAndDelete(userId);
    await Relative.findByIdAndDelete(id);

    res.json({
      message: 'Relative and associated user deleted successfully'
    });

  } catch (error) {
    console.error('Delete Relative Error:', error);
    res.status(500).json({
      message: 'Error deleting relative',
      error: error.message
    });
  }
});



// ===== Admin delete =====
router.delete('/api/admins/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid admin id' });

    const admin = await Admin.findById(id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    // delete profile image from cloudinary if exists
    if (admin.profileImage) {
      try { await deleteImage(admin.profileImage); } catch (e) { console.warn('Failed to delete admin profile image:', e.message); }
    }

    await Admin.findByIdAndDelete(id);
    res.json({ message: 'Admin deleted successfully' });
  } catch (err) {
    console.error('Delete Admin Error:', err);
    res.status(500).json({ message: 'Error deleting admin', error: err.message });
  }

// 🗑️ ลบ Ingredient
  router.delete('/api/ingredient/:id', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
  try {
    const deletedIngredient = await Ingredient.findByIdAndDelete(req.params.id);

    if (!deletedIngredient) {
      return res.status(404).json({ message: "Ingredient not found" });
    }

    res.status(200).json({
      message: "Ingredient deleted successfully",
      data: deletedIngredient
    });

  } catch (error) {
    console.error("Delete Ingredient Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});
});

// ลบ Activity (Task)
router.delete(
  '/api/activity/:id',
  authMiddleware,
  roleMiddleware(['nurse', 'admin']),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid activity id' });
      }

      const deleted = await Activity.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ message: 'Activity not found' });
      }

      res.status(200).json({ message: 'Activity deleted successfully' });
    } catch (error) {
      console.error('Delete Activity Error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

//ลบข้อมูลยา
router.delete('/api/medication/:id', authMiddleware, roleMiddleware(['admin', 'nurse']), async (req, res) => {
    try {
        const deleted = await Medication.findByIdAndDelete(req.params.id);

        if (!deleted) return res.status(404).json({ message: 'Medication not found' });

        res.json({ message: 'Medication deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
