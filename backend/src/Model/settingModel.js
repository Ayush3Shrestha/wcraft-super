const mongoose = require("mongoose");

// Small shop settings changed from the admin panel, one document per key
// (for example "whatsappAlertRecipients").
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Setting", settingSchema);
