import Checkin from "../models/checkin.model.js";

export const handleCheckIn = async (userId) => {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  const unfinishedRecord = await Checkin.findOne({ 
    userId, 
    status: "IN", 
    date: { $lt: todayStr } 
  });

  if (unfinishedRecord) {
    const endOfDay = new Date(unfinishedRecord.date);
    endOfDay.setHours(23, 59, 59, 999);
    
    unfinishedRecord.checkOutTime = endOfDay;
    unfinishedRecord.status = "OUT";
    unfinishedRecord.workHours = (endOfDay - unfinishedRecord.checkInTime) / (1000 * 60 * 60);
    await unfinishedRecord.save();
  }
  let record = await Checkin.findOne({ userId, date: todayStr });

  if (!record) {
    record = await Checkin.create({
      userId,
      date: todayStr,
      checkInTime: now,
      status: "IN",
    });
  } else if (record.status === "OUT") {
    record.status = "IN";
    await record.save();
  }

  return record;
};

export const handleCheckOut = async (userId) => {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  const record = await Checkin.findOne({ userId, date: todayStr, status: "IN" });

  if (record) {
    record.checkOutTime = now;
    record.status = "OUT";

    const diff = record.checkOutTime - record.checkInTime;
    record.workHours = diff / (1000 * 60 * 60);

    await record.save();
  }
  return record;
};