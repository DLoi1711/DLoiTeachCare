const Ticket = require("./ticket.model");

exports.createNewTicket = async (data) => {
  return await Ticket.create(data);
};

exports.getAllTickets = async (statuses = []) => {
  const filter = statuses.length > 0 ? { status: { $in: statuses } } : {};
  return await Ticket.find(filter)
    .populate(['customerId', 'deviceId', 'userId'])
};

exports.getAllTicketsByUserId = async (statuses = [], userId) => {
  return await Ticket.find({ userId, status: { $in: statuses } })
    .populate(['customerId', 'deviceId', 'userId']);
}

exports.diagnosingTicket = async (ticketId, userId) => {
  return await Ticket.findOneAndUpdate({ _id: ticketId }, { status: 'Diagnosing', userId });
}

exports.diagnoseTicket = async (ticketId, data) => {
  return await Ticket.findByIdAndUpdate(ticketId, data, { new: true });
}

exports.deleteTicket = async (ticketId) => {
  return await Ticket.findByIdAndDelete(ticketId);
}

exports.repairingTicket = async (ticketId) => {
  return await Ticket.findByIdAndUpdate(ticketId, { status: 'Repairing' }, { new: true });
}

exports.repairedTicket = async (ticketId) => {
  return await Ticket.findByIdAndUpdate(ticketId, { status: 'Repaired' }, { new: true });
}

exports.completedTicket = async (ticketId) => {
return await Ticket.findByIdAndUpdate(ticketId, { status: 'Completed' }, { new: true });
}  