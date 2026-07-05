// CareReport/CareReport.js
const mongoose = require('mongoose');

const careReportSchema = new mongoose.Schema({
    elderly: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Elderly',
        required: true
    },
    nurse: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Nurse',
        required: true
    },
    mood: {
        type: String,
        enum: ['Excellent', 'Good', 'Neutral', 'Sad', 'Distressed'],
        required: true
    },
    note: {
        type: String,
        required: true
    },
    mealStatus: {
        type: String,
        enum: ['Good', 'Fair', 'Poor'],
        default: 'Good'
    },
    date: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('CareReport', careReportSchema);