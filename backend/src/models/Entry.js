const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['news', 'security'], required: true },
    text: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    starred: { type: Boolean, default: false },
    starredAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

entrySchema.index({ type: 1, date: 1 });
entrySchema.index({ type: 1, starred: 1, starredAt: 1 });

module.exports = mongoose.model('Entry', entrySchema);
