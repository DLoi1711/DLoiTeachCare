const router = require("express").Router();
const auth = require("../../middlewares/auth.middleware");
const salaryConfigController = require("./salaryConfig.controller");

router.put("/:userId", salaryConfigController.updateConfig);

module.exports = router;