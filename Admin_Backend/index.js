const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const multer = require('multer');

// Routes
const postRoutes = require('./routes/Post');
const getRoutes = require('./routes/Get');
const putRoutes = require('./routes/Put');
const deleteRoutes = require('./routes/Delete');
const authRoutes = require('./Login/Auth');
const resetPasswordRoute = require('./Login/Reset_Password');
const notificationRoutes = require('./Notification/Notificationroutes');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI ;
// Create HTTP server from Express app
const server = http.createServer(app);
// Create Socket.io server
const io = new Server(server, {
  cors: {
    origin: "*", // ตอนทดสอบเปิดกว้างไว้ก่อน
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(notificationRoutes);

// MongoDB Connection
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB successfully'); 
  })
  .catch((err) => console.error("MongoDB connection error:", err));
  
//import socket
const socketHandler = require('./Socket/Socket');
socketHandler(io);

app.use((req, res, next) => { req.io = io; next(); });

// ==================== ROUTES ====================
app.use(postRoutes);
app.use(getRoutes);
app.use(putRoutes);
app.use(deleteRoutes);
app.use(authRoutes);
app.use(resetPasswordRoute);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Test route
app.get('/', (req, res) => {
  res.send('hello world');
});


app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message.includes('Only image')) {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: 'Server error' });
});



// Start server
server.listen(PORT, () => {
  console.log(`Server + Socket.io running on port ${PORT}`);
});

module.exports = app;