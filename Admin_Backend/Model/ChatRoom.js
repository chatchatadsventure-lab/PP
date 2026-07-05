const mongoose = require("mongoose");

const chatRoomSchema = new mongoose.Schema(
  {
    participants: [
    {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: "participants.userModel"
      },
      userModel: {
        type: String,
        required: true,
        enum: ["User", "Admin"]
      }
    }
  ],

  lastMessage: {
    type: String,
    default: ""
  }

},
{
  timestamps: true
}
);

module.exports = mongoose.model("ChatRoom", chatRoomSchema);