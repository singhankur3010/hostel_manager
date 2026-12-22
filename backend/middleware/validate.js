const { validationResult } = require('express-validator');

// Runs after a resource's validation chain. Collects every failed rule into a
// single, field-keyed error map so the frontend can show messages next to the
// right input instead of one generic banner.
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const fieldErrors = {};
  errors.array().forEach((err) => {
    if (!fieldErrors[err.path]) fieldErrors[err.path] = err.msg;
  });

  return res.status(422).json({
    success: false,
    message: 'Please fix the highlighted fields and try again.',
    errors: fieldErrors
  });
}

module.exports = { handleValidationErrors };
