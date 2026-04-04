const router = require("express").Router();
const ticketController = require('../ticket/ticket.controller')
const auth = require('../../middlewares/auth.middleware')
const upload = require('../../config/cloudinary')

router.post('/', auth, upload.single('img'), ticketController.createNewTicket)
router.get('/pending', auth, ticketController.getAllPendingTicket)
router.get('/technician', auth, ticketController.getTechnicianTicket)
router.put('/:id/diagnosing', auth, ticketController.diagnosingTicket)
router.put('/:id/diagnose', auth, upload.single('img'), ticketController.diagnoseTicket)
router.get('/awaitingQuote', auth, ticketController.getAllAwaitingQuoteTicket)
router.put('/:id/agree', auth, ticketController.repairingTicket)
router.put('/:id/repaired', auth, ticketController.repairedTicket)
router.delete('/:id', auth, ticketController.denyTicket)
router.get('/repaired', auth, ticketController.getReparedTicket)
router.put('/:id/completed', auth, ticketController.completedTicket)

module.exports = router;