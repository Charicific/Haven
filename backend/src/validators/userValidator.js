const { z } = require('zod');

const registerSchema = z.object({
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  phone_number: z.string().optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
  blood_type: z.string().optional(),
});

const validateRegistration = (req, res, next) => {
  try {
    req.body = registerSchema.parse(req.body);
    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: err.errors }
      });
    }
    next(err);
  }
};

module.exports = { validateRegistration };
