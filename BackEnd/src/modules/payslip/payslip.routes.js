const router = require("express").Router();
const auth = require('../../middlewares/auth.middleware')
const payslipController = require("./payslip.controller");

router.get("/preview", payslipController.getPreview);
router.post("/finalize", payslipController.finalizeMonth);

module.exports = router;