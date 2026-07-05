const mongoose = require('mongoose');

const sosSchema = new mongoose.Schema({
  elderly: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Elderly', 
    required: true 
},
  triggeredBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', required: true 
}, // userId ของ elderly
  status: { 
    type: String, 
    enum: ['active', 'responded', 'resolved'], 
    default: 'active' 
},
  respondedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    default: null 
}, // nurse ที่รับเรื่อง
  respondedAt: { 
    type: Date, 
    default: null 
},
  resolvedAt: { 
    type: Date, 
    default: null 
},
  note: { 
    type: String, 
    default: '' 
},
}, { timestamps: true });

module.exports = mongoose.model('SOS', sosSchema);