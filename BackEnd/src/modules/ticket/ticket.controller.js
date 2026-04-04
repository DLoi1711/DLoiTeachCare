const ticketService = require("./ticket.service");
const Customer = require('../customer/customer.model')
exports.createNewTicket = async (req, res) => {
    try {
        const imageUrl = req.file ? req.file.path : null;

        if (!imageUrl) {
            return res.status(400).json({ message: 'Vui lòng cung cấp ảnh tình trạng máy' });
        }

        let customerId = req.body.customerId;

        if (!customerId || customerId === 'null') {
            const customer = await Customer.create({
                fullName: req.body.customerName,
                phone: req.body.customerPhone,
                email: req.body.customerEmail,
                address: req.body.customerAddress
            });
            customerId = customer._id;
        }

        const ticketData = {
            customerId: customerId,
            deviceId: req.body.deviceId || req.body.device,
            img: imageUrl,
            description: req.body.description || req.body.issue,
            status: 'Pending'
        };

        const ticket = await ticketService.createNewTicket(ticketData);
        res.status(201).json(ticket);
    } catch (err) {
        res.status(400).json({ message: err.message || 'Không thể tạo phiếu sửa chữa' });
    }
};

exports.getAllPendingTicket = async (req, res) => {
    try {
        const tickets = await ticketService.getAllTickets(['Pending']);
        res.json(tickets);
    } catch (err) {
        res.json({ message: err.message || 'Không tìm thấy !' })
    }
}


exports.getTechnicianTicket = async (req, res) => {
    try {
        const userId = req.user.userId
        const tickets = await ticketService.getAllTicketsByUserId(['Diagnosing', 'Repairing'], userId);
        res.json(tickets);
    } catch (err) {
        res.json({ message: err.message || 'Không tìm thấy !' })
    }
}

exports.diagnosingTicket = async (req, res) => {
    try {
        const ticketId = req.params.id
        const userId = req.user.userId
        const ticket = await ticketService.diagnosingTicket(ticketId, userId)
        res.json(ticket)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })
    }
}

exports.diagnoseTicket = async (req, res) => {
    try {
        const imageUrl = req.file ? req.file.path : null;

        const price = req.body.price;
        req.body.price = Number(price);

        if (imageUrl) {
            req.body.img = imageUrl;
        }

        const ticketId = req.params.id;
        const ticket = await ticketService.diagnoseTicket(ticketId, req.body);
        res.json(ticket);
    } catch (err) {
        res.json({ message: err.message || "Khong thanh cong" });
    }
};

exports.getAllAwaitingQuoteTicket = async (req, res) => {
    try {
        const tickets = await ticketService.getAllTickets(['AwaitingQuote'])
        res.json(tickets)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })

    }
}

exports.denyTicket = async (req, res) => {
    try {
        const ticket = await ticketService.deleteTicket(req.params.id)
        res.json(ticket)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })
    }
}

exports.repairingTicket = async (req, res) => {
    try {
        const ticket = await ticketService.repairingTicket(req.params.id)
        res.json(ticket)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })
    }
}

exports.repairedTicket = async (req, res) => {
    try {
        const ticket = await ticketService.repairedTicket(req.params.id)
        res.json(ticket)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })
    }
}

exports.getReparedTicket = async (req, res) => {
    try {
        const tickets = await ticketService.getAllTickets(['Repaired'])
        res.json(tickets)
    } catch (err) {
        res.json({ message: err.message || 'that bai' })
    }
}

exports.completedTicket = async (req, res) => {
    try {
        const ticket = await ticketService.completedTicket(req.params.id)
        res.json(ticket)
    } catch (err) {
        res.json({ message: err.message || 'Khong thanh cong' })
    }
}