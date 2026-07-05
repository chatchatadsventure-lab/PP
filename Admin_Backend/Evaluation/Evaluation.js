const mongoose = require('mongoose');

const EvaluationSchema = new mongoose.Schema({
  relative: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  elderly: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Elderly',
    required: true
  },
  nurse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Nurse',
    default: null
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  // ★ ประเมินแต่ละด้าน (optional — ถ้าไม่ส่งมาก็ไม่บังคับ)
  dimensions: {
  professionalism: { type: Number, min: 0, max: 5, default: null },
  empathy:         { type: Number, min: 0, max: 5, default: null },
  punctuality:     { type: Number, min: 0, max: 5, default: null },
  communication:   { type: Number, min: 0, max: 5, default: null },
  },
  comment: {
    type: String,
    default: ""
  },
  date: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('Evaluation', EvaluationSchema);